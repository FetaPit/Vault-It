// Vault-It: Google Play Billing, the pure mapper (queue line "Google Play: both ways to subscribe"; owner, 11 Dec 2026).
// Turns a Play Developer API purchases.subscriptionsv2.get answer (SubscriptionPurchaseV2) into the facts migration 022's play_apply stores:
// state ('trial' | 'active' | 'grace' | 'on_hold' | 'cancelled' | 'refunded'), period_end, grace_until, tier, billing.
// No network, no database, no clock: tested in tests/test_play_state.js. Used by the Play notification function (step 3, not built yet).
//
// UNVERIFIED: Google's documentation host could not be reached from the session that wrote this, so every Google field name and enum value
// below is as remembered from the subscriptionsv2 reference and the Real-time developer notifications reference. Check each line marked
// UNVERIFIED against https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.subscriptionsv2 before step 3 goes live.
//
// Fails closed: anything we do not recognise (a state, a product, a base plan, an unreadable date) is refused with a reason, never guessed.

export type PlayState = 'trial' | 'active' | 'grace' | 'on_hold' | 'cancelled' | 'refunded';
export type PlayMapped =
  | { ok: true; state: PlayState; periodEnd: string | null; graceUntil: string | null; tier: 'vaulter' | 'pioneer'; billing: 'month' | 'year';
      productId: string; basePlanId: string; trial: boolean; autoRenew: boolean | null; linkedPurchaseToken: string | null;
      testPurchase: boolean; acknowledged: boolean; accountId: string | null }
  | { ok: false; reason: 'bad_input' | 'pending' | 'unknown_state' | 'unknown_product' };

// Our own product and base plan ids (not Google's): they must be created in Play Console exactly like this (package co.vaultit.app).
// Prices are the web prices (owner, 11 Dec). No Founding Member on Play (owner, 11 Dec): there is deliberately no founder product.
export const PLAY_PLANS: Record<string, Record<string, 'month' | 'year'>> = {
  vaulter: { month: 'month', year: 'year' },
  pioneer: { month: 'month', year: 'year' },
};

// Real-time developer notification types (subscriptionNotification.notificationType). UNVERIFIED numbers.
export const RTDN = {
  SUBSCRIPTION_RECOVERED: 1, SUBSCRIPTION_RENEWED: 2, SUBSCRIPTION_CANCELED: 3, SUBSCRIPTION_PURCHASED: 4, SUBSCRIPTION_ON_HOLD: 5,
  SUBSCRIPTION_IN_GRACE_PERIOD: 6, SUBSCRIPTION_RESTARTED: 7, SUBSCRIPTION_DEFERRED: 9, SUBSCRIPTION_PAUSED: 10,
  SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED: 11, SUBSCRIPTION_REVOKED: 12, SUBSCRIPTION_EXPIRED: 13, SUBSCRIPTION_PENDING_PURCHASE_CANCELED: 20,
} as const;

// subscriptionState -> our state. UNVERIFIED enum names. PENDING (payment not through yet) writes nothing.
const STATES: Record<string, PlayState | 'pending'> = {
  SUBSCRIPTION_STATE_ACTIVE: 'active',
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'grace',               // payment failed, Google retrying, the user keeps access
  SUBSCRIPTION_STATE_ON_HOLD: 'on_hold',                     // grace ran out: no access
  SUBSCRIPTION_STATE_PAUSED: 'on_hold',                      // the user paused: no access (we have no separate paused state)
  SUBSCRIPTION_STATE_CANCELED: 'cancelled',                  // will not renew; access until expiryTime (vi_access checks period_end > now)
  SUBSCRIPTION_STATE_EXPIRED: 'cancelled',                   // past expiryTime: period_end is in the past, so no access
  SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: 'cancelled', // a pending purchase that never went through
  SUBSCRIPTION_STATE_PENDING: 'pending',
};

const iso = (v: unknown): string | null | undefined => {   // undefined = absent, null = unreadable
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') return null;
  const t = Date.parse(v);
  return isFinite(t) ? new Date(t).toISOString() : null;
};

export function mapPlaySubscription(sub: any, opts: { notificationType?: number } = {}): PlayMapped {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) return { ok: false, reason: 'bad_input' };
  const items = sub.lineItems;                                                   // UNVERIFIED: lineItems[]
  if (!Array.isArray(items) || !items.length) return { ok: false, reason: 'bad_input' };

  // Several line items (a deferred or replacement item): read the one that runs latest.
  let li: any = null, liEnd: string | null = null;
  for (const it of items) {
    if (!it || typeof it !== 'object') return { ok: false, reason: 'bad_input' };
    const e = iso(it.expiryTime);                                                // UNVERIFIED: lineItems[].expiryTime (RFC 3339)
    if (e === null) return { ok: false, reason: 'bad_input' };
    if (!li || (e && (!liEnd || e > liEnd))) { li = it; liEnd = e ?? null; }
  }

  const raw = STATES[String(sub.subscriptionState)];                             // UNVERIFIED: subscriptionState
  if (!raw) return { ok: false, reason: 'unknown_state' };
  if (raw === 'pending') return { ok: false, reason: 'pending' };

  const productId = typeof li.productId === 'string' ? li.productId : '';       // UNVERIFIED: lineItems[].productId
  const basePlanId = li.offerDetails && typeof li.offerDetails.basePlanId === 'string' ? li.offerDetails.basePlanId : '';   // UNVERIFIED: offerDetails.basePlanId
  const plan = Object.prototype.hasOwnProperty.call(PLAY_PLANS, productId) ? PLAY_PLANS[productId] : null;
  const billing = plan && Object.prototype.hasOwnProperty.call(plan, basePlanId) ? plan[basePlanId] : null;
  if (!billing) return { ok: false, reason: 'unknown_product' };

  // A free-trial phase. UNVERIFIED: lineItems[].offerPhase.freeTrial (a newer field). An offer id or tag alone is never read as a trial.
  const trial = !!(li.offerPhase && typeof li.offerPhase === 'object' && li.offerPhase.freeTrial);

  let state: PlayState = raw;
  if (state === 'active' && trial) state = 'trial';
  // A refund or revoke arrives as a notification; the purchase itself then reads EXPIRED. UNVERIFIED: notificationType 12 = REVOKED.
  if (opts.notificationType === RTDN.SUBSCRIPTION_REVOKED) state = 'refunded';

  // In grace the line item expiry is read as the end of grace. UNVERIFIED: that expiryTime is extended to the grace end during grace.
  const graceUntil = state === 'grace' ? liEnd : null;
  const autoRenew = li.autoRenewingPlan && typeof li.autoRenewingPlan.autoRenewEnabled === 'boolean' ? li.autoRenewingPlan.autoRenewEnabled : null;   // UNVERIFIED

  return {
    ok: true, state, periodEnd: liEnd, graceUntil, tier: productId as 'vaulter' | 'pioneer', billing, productId, basePlanId, trial, autoRenew,
    linkedPurchaseToken: typeof sub.linkedPurchaseToken === 'string' ? sub.linkedPurchaseToken : null,                 // UNVERIFIED (upgrade or resubscribe)
    testPurchase: !!sub.testPurchase,                                                                                  // UNVERIFIED: present only for licence testers
    acknowledged: sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',                                   // UNVERIFIED
    accountId: sub.externalAccountIdentifiers && typeof sub.externalAccountIdentifiers.obfuscatedExternalAccountId === 'string'
      ? sub.externalAccountIdentifiers.obfuscatedExternalAccountId : null,                                             // UNVERIFIED; the app sets it to the user id
  };
}
