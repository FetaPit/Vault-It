// Vault-It: Google Play Billing, the pure mapper (queue line "Google Play: both ways to subscribe"; owner, 11 Dec 2026).
// Turns a Play Developer API purchases.subscriptionsv2.get answer (SubscriptionPurchaseV2) into the facts migration 022's play_apply stores:
// state ('trial' | 'active' | 'grace' | 'on_hold' | 'cancelled' | 'refunded'), period_end, grace_until, tier, billing.
// No network, no database, no clock: tested in tests/test_play_state.js. Used by the Play notification function (step 3, not built yet).
//
// CONFIRMED = checked on 11 Dec 2026 against developer.android.com (Real-time developer notifications reference, subscription lifecycle guide)
// and the Google Play Developer API reference (developers.google.com/android-publisher/api-ref/rest/v3/purchases.subscriptionsv2, page dated
// 26 Nov 2026). Every Google field this file reads is now confirmed.
// purchases.subscriptionsv2.get is Google's source of truth (purchases.subscriptions.get is deprecated); a token stays readable until 60 days
// after expiry (CONFIRMED).
//
// Fails closed: anything we do not recognise (a state, a product, a base plan, an unreadable date) is refused with a reason, never guessed.

export type PlayState = 'trial' | 'active' | 'grace' | 'on_hold' | 'cancelled' | 'refunded';
export type PlayMapped =
  | { ok: true; state: PlayState; periodEnd: string | null; graceUntil: string | null; tier: 'vaulter' | 'pioneer'; billing: 'month' | 'year';
      productId: string; basePlanId: string; trial: boolean; trialProduct: boolean; autoRenew: boolean | null; linkedPurchaseToken: string | null;
      testPurchase: boolean; acknowledged: boolean; accountId: string | null }
  | { ok: false; reason: 'bad_input' | 'pending' | 'unknown_state' | 'unknown_product' };

// Our own product ids (not Google's): they must be created in Play Console exactly like this (package co.vaultit.app).
// Owner, 12 Dec 2026: eight products with one base plan each; the product id alone decides the tier and the billing period (the Digital Goods
// API buys by product id only), so the base plan id is recorded but decides nothing. Prices are the web prices (owner, 11 Dec). No Founding
// Member on Play (owner, 11 Dec): there is deliberately no founder product.
// Trial products (owner, 11 Dec 2026): the four _trial ids carry the 30-day free-trial offer (P30D, set in Play Console, never hard-coded) and
// are offered only to accounts that have never had a trial; play_apply (migration 022) refuses a free-trial phase for the rest. The four plain
// ids have no offer.
export const PLAY_PLANS: Record<string, { tier: 'vaulter' | 'pioneer'; billing: 'month' | 'year' }> = {
  vaulter_month:       { tier: 'vaulter', billing: 'month' },
  vaulter_year:        { tier: 'vaulter', billing: 'year' },
  pioneer_month:       { tier: 'pioneer', billing: 'month' },
  pioneer_year:        { tier: 'pioneer', billing: 'year' },
  vaulter_month_trial: { tier: 'vaulter', billing: 'month' },
  vaulter_year_trial:  { tier: 'vaulter', billing: 'year' },
  pioneer_month_trial: { tier: 'pioneer', billing: 'month' },
  pioneer_year_trial:  { tier: 'pioneer', billing: 'year' },
};

// Real-time developer notification types (subscriptionNotification.notificationType). CONFIRMED 11 Dec 2026. 8 PRICE_CHANGE_CONFIRMED is deprecated.
export const RTDN = {
  SUBSCRIPTION_RECOVERED: 1, SUBSCRIPTION_RENEWED: 2, SUBSCRIPTION_CANCELED: 3, SUBSCRIPTION_PURCHASED: 4, SUBSCRIPTION_ON_HOLD: 5,
  SUBSCRIPTION_IN_GRACE_PERIOD: 6, SUBSCRIPTION_RESTARTED: 7, SUBSCRIPTION_DEFERRED: 9, SUBSCRIPTION_PAUSED: 10,
  SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED: 11, SUBSCRIPTION_REVOKED: 12, SUBSCRIPTION_EXPIRED: 13, SUBSCRIPTION_ITEMS_CHANGED: 17,
  SUBSCRIPTION_CANCELLATION_SCHEDULED: 18, SUBSCRIPTION_PRICE_CHANGE_UPDATED: 19, SUBSCRIPTION_PENDING_PURCHASE_CANCELED: 20,
  SUBSCRIPTION_PLAN_TRANSITION_UPDATED: 21, SUBSCRIPTION_PRICE_STEP_UP_CONSENT_UPDATED: 22,
} as const;

// subscriptionState -> our state. All nine values CONFIRMED (UNSPECIFIED, PENDING, ACTIVE, PAUSED, IN_GRACE_PERIOD, ON_HOLD, CANCELED,
// EXPIRED, PENDING_PURCHASE_CANCELED). UNSPECIFIED and anything new are refused (unknown_state). PENDING (payment not through yet) writes nothing.
const STATES: Record<string, PlayState | 'pending'> = {
  SUBSCRIPTION_STATE_ACTIVE: 'active',
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'grace',               // payment failed, Google retrying, the user keeps access
  SUBSCRIPTION_STATE_ON_HOLD: 'on_hold',                     // grace ran out: no access (expiryTime is then in the past, CONFIRMED)
  SUBSCRIPTION_STATE_PAUSED: 'on_hold',                      // the user paused: no access (we have no separate paused state)
  SUBSCRIPTION_STATE_CANCELED: 'cancelled',                  // will not renew; access until expiryTime (vi_access checks period_end > now)
  SUBSCRIPTION_STATE_EXPIRED: 'cancelled',                   // past expiryTime: period_end is in the past, so no access. A revoked purchase also reads EXPIRED (CONFIRMED)
  SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: 'cancelled', // a pending purchase that never went through
  SUBSCRIPTION_STATE_PENDING: 'pending',
};

const iso = (v: unknown): string | null | undefined => {   // undefined = absent, null = unreadable
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') return null;
  const t = Date.parse(v);
  return isFinite(t) ? new Date(t).toISOString() : null;
};

// opts.notificationType: the RTDN type that prompted the read (12 REVOKED -> refunded). opts.voided: a voidedPurchaseNotification for a subscription
// (productType 1) -> refunded.
export function mapPlaySubscription(sub: any, opts: { notificationType?: number; voided?: boolean } = {}): PlayMapped {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) return { ok: false, reason: 'bad_input' };
  const items = sub.lineItems;                                                   // CONFIRMED: lineItems[]
  if (!Array.isArray(items) || !items.length) return { ok: false, reason: 'bad_input' };

  // Several line items (a deferred or replacement item): read the one that runs latest.
  let li: any = null, liEnd: string | null = null;
  for (const it of items) {
    if (!it || typeof it !== 'object') return { ok: false, reason: 'bad_input' };
    const e = iso(it.expiryTime);                                                // CONFIRMED: lineItems[].expiryTime (RFC 3339)
    if (e === null) return { ok: false, reason: 'bad_input' };
    if (!li || (e && (!liEnd || e > liEnd))) { li = it; liEnd = e ?? null; }
  }

  const raw = Object.prototype.hasOwnProperty.call(STATES, String(sub.subscriptionState)) ? STATES[String(sub.subscriptionState)] : undefined;
  if (!raw) return { ok: false, reason: 'unknown_state' };
  if (raw === 'pending') return { ok: false, reason: 'pending' };

  const productId = typeof li.productId === 'string' ? li.productId : '';       // CONFIRMED: lineItems[].productId
  const basePlanId = li.offerDetails && typeof li.offerDetails.basePlanId === 'string' ? li.offerDetails.basePlanId : '';   // CONFIRMED: offerDetails.basePlanId (present for all base plans and offers)
  const plan = Object.prototype.hasOwnProperty.call(PLAY_PLANS, productId) ? PLAY_PLANS[productId] : null;
  if (!plan) return { ok: false, reason: 'unknown_product' };
  const billing = plan.billing;

  // A free-trial phase. CONFIRMED: lineItems[].offerPhase.freeTrial is an EMPTY object {} (a renewal shows offerPhase.basePrice {}), so the key
  // being present is the test. An offer id or tag alone is never read as a trial.
  const trial = !!(li.offerPhase && typeof li.offerPhase === 'object' && Object.prototype.hasOwnProperty.call(li.offerPhase, 'freeTrial'));

  let state: PlayState = raw;
  if (state === 'active' && trial) state = 'trial';
  // A refund or revoke arrives as a notification; the purchase itself then reads EXPIRED (CONFIRMED). A voided subscription is treated as refunded.
  if (opts.notificationType === RTDN.SUBSCRIPTION_REVOKED || opts.voided === true) state = 'refunded';

  // In grace the line item expiry is read as the end of grace. CONFIRMED: Google extends expiryTime to the grace end during grace.
  const graceUntil = state === 'grace' ? liEnd : null;
  const autoRenew = li.autoRenewingPlan && typeof li.autoRenewingPlan.autoRenewEnabled === 'boolean' ? li.autoRenewingPlan.autoRenewEnabled : null;   // CONFIRMED

  return {
    ok: true, state, periodEnd: liEnd, graceUntil, tier: plan.tier, billing, productId, basePlanId, trial, trialProduct: /_trial$/.test(productId), autoRenew,
    linkedPurchaseToken: typeof sub.linkedPurchaseToken === 'string' ? sub.linkedPurchaseToken : null,                 // CONFIRMED (top level; an out-of-app repurchase has none)
    testPurchase: !!sub.testPurchase,                                                                                  // CONFIRMED: TestPurchase, an empty object present only for a test purchase (null otherwise)
    acknowledged: sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',                                   // CONFIRMED (else ACKNOWLEDGEMENT_STATE_PENDING)
    accountId: sub.externalAccountIdentifiers && typeof sub.externalAccountIdentifiers.obfuscatedExternalAccountId === 'string'
      ? sub.externalAccountIdentifiers.obfuscatedExternalAccountId : null,                                             // CONFIRMED path; set by the app with setObfuscatedAccountId: SHA-256 hex of the user id (play-core accountTag)
  };
}
