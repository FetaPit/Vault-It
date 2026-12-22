// Google Play Billing, step 1: the pure mapper from a Play Developer API purchases.subscriptionsv2 answer (SubscriptionPurchaseV2) to the
// entitlement facts migration 022 stores (owner, 11 Dec 2026: "building both ... it will lower the friction for people who want to subscribe";
// queue line "Google Play: both ways to subscribe"). supabase/functions/_shared/play-state.ts, no network, no database.
// Owner decisions this checks: Play prices same as web; no Founding Member on Play (a founder product is refused); no Google free trial at
// launch (a trial phase is still read, so the one-trial-per-account ledger stays right if one is ever switched on).
// Fixtures: in the shape of Google's documented SubscriptionPurchaseV2 (the subscriptionsv2.get sample response and the resource reference,
// read 11 Dec 2026). Every Google field the mapper reads is marked CONFIRMED in play-state.ts.
//   1  ACTIVE monthly Vaulter: state active, period_end = lineItems[].expiryTime, tier vaulter, billing month, no grace
//   2  ACTIVE yearly Pioneer with autoRenewEnabled false (cancel at period end, not yet CANCELED): still active
//   3  IN_GRACE_PERIOD: state grace, grace_until = expiryTime
//   4  ON_HOLD and PAUSED: on_hold (no access)
//   5  CANCELED (user cancelled, time left): cancelled with period_end in the future; EXPIRED: cancelled with period_end in the past
//   6  REVOKED notification (refund) or a voided purchase: refunded, whatever the state says
//   7  a free-trial phase: state trial
//   8  PENDING is ignored (not paid yet); PENDING_PURCHASE_CANCELED is cancelled with no period
//   9  refused: unknown state, unknown product, a founder product, a base plan we do not sell, junk input, no line items
//  11  trial products (owner, 11 Dec 2026): the _trial products map to the same tiers, flagged trialProduct
//  Products (owner, 12 Dec 2026): eight Play products with one base plan each; the product id decides tier and billing: vaulter_month,
//  vaulter_year, pioneer_month, pioneer_year and the same four with _trial. The earlier ids are refused.
//  10  several line items: the one with the latest expiry is read; linkedPurchaseToken, testPurchase, acknowledgement and the account id
//      (obfuscatedExternalAccountId, which the app sets to the Supabase user id) are passed through
// Run: node tests/test_play_state.js
const fs = require('fs'); const path = require('path'); const esbuild = require('esbuild');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = require('./lib/vi').ROOT;
const file = path.join(ROOT, 'supabase/functions/_shared/play-state.ts');
if (!fs.existsSync(file)) { console.log('FAIL: supabase/functions/_shared/play-state.ts does not exist'); console.log('FAILURES 1'); process.exit(1); }
const js = esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'ts', format: 'cjs' }).code;
const m = { exports: {} }; new Function('require', 'module', 'exports', js)(require, m, m.exports);
const { mapPlaySubscription, PLAY_PLANS, RTDN } = m.exports;
ok(typeof mapPlaySubscription === 'function', '0 mapPlaySubscription is exported');

const UID = '11111111-1111-4111-8111-111111111111';
const sub = (o = {}, li = {}) => ({
  kind: 'androidpublisher#subscriptionPurchaseV2', regionCode: 'GB', startTime: '2027-01-01T10:00:00.000Z',
  subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', latestOrderId: 'GPA.0000-0000-0000-00000',
  acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
  externalAccountIdentifiers: { obfuscatedExternalAccountId: UID },
  lineItems: [Object.assign({ productId: 'vaulter_month', expiryTime: '2027-02-01T10:00:00.000Z', autoRenewingPlan: { autoRenewEnabled: true },
    offerDetails: { basePlanId: 'monthly', offerTags: [] } }, li)],
  ...o,
});
const P = (s, opt) => mapPlaySubscription(s, opt);

// 1
let r = P(sub());
ok(r.ok && r.state === 'active' && r.periodEnd === '2027-02-01T10:00:00.000Z' && r.graceUntil === null && r.tier === 'vaulter' && r.billing === 'month'
  && r.productId === 'vaulter_month' && r.basePlanId === 'monthly' && r.trial === false, '1 active monthly Vaulter (' + JSON.stringify(r) + ')');
// 2
r = P(sub({}, { productId: 'pioneer_year', expiryTime: '2028-01-01T10:00:00.000Z', autoRenewingPlan: { autoRenewEnabled: false }, offerDetails: { basePlanId: 'yearly' } }));
ok(r.ok && r.state === 'active' && r.tier === 'pioneer' && r.billing === 'year' && r.periodEnd === '2028-01-01T10:00:00.000Z' && r.autoRenew === false, '2 yearly Pioneer, renewal off, still active');
// 3
r = P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' }, { expiryTime: '2027-02-08T10:00:00.000Z' }));
ok(r.ok && r.state === 'grace' && r.graceUntil === '2027-02-08T10:00:00.000Z', '3 grace period: grace_until is the line item expiry');
// 4
ok(P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' })).state === 'on_hold', '4 on hold');
ok(P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_PAUSED' })).state === 'on_hold', '4 paused reads as on_hold (no access)');
// 5
r = P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', canceledStateContext: { userInitiatedCancellation: { cancelTime: '2027-01-15T10:00:00.000Z' } } }));
ok(r.ok && r.state === 'cancelled' && r.periodEnd === '2027-02-01T10:00:00.000Z', '5 cancelled keeps its period end (access until then)');
r = P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }, { expiryTime: '2027-02-01T10:00:00.000Z' }));
ok(r.ok && r.state === 'cancelled' && r.periodEnd === '2027-02-01T10:00:00.000Z', '5 expired reads as cancelled with its (past) period end');
// 6
ok(P(sub(), { notificationType: RTDN.SUBSCRIPTION_REVOKED }).state === 'refunded', '6 a revoked notification is refunded even while the answer says ACTIVE');
ok(P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }), { notificationType: 12 }).state === 'refunded', '6 revoked = notification type 12');
ok(P(sub(), { voided: true }).state === 'refunded', '6 a voided subscription purchase is refunded');
ok(RTDN.SUBSCRIPTION_ITEMS_CHANGED === 17 && RTDN.SUBSCRIPTION_CANCELLATION_SCHEDULED === 18 && RTDN.SUBSCRIPTION_PRICE_CHANGE_UPDATED === 19
  && RTDN.SUBSCRIPTION_PLAN_TRANSITION_UPDATED === 21 && RTDN.SUBSCRIPTION_PRICE_STEP_UP_CONSENT_UPDATED === 22 && RTDN.SUBSCRIPTION_REVOKED === 12, '6 the RTDN types confirmed 11 Dec are listed');
// 7
r = P(sub({}, { offerPhase: { freeTrial: {} }, offerDetails: { basePlanId: 'month', offerId: 'free-trial' } }));
ok(r.ok && r.state === 'trial' && r.trial === true, '7 a free-trial phase is trial');
ok(P(sub({}, { offerDetails: { basePlanId: 'month', offerId: 'free-trial' } })).state === 'active', '7 an offer id alone never makes a trial (only offerPhase.freeTrial)');
ok(P(sub({}, { offerPhase: { basePrice: {} } })).state === 'active' && P(sub({}, { offerPhase: { basePrice: {} } })).trial === false, '7 a renewal (offerPhase.basePrice {}) is active, not trial');
ok(P(sub({}, { offerPhase: { freeTrial: {} } })).trial === true, '7 freeTrial is an empty object: the key being present is the trial (confirmed 11 Dec)');
// 8
r = P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING' }));
ok(!r.ok && r.reason === 'pending', '8 pending: nothing to write');
r = P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED' }, { expiryTime: undefined }));
ok(r.ok && r.state === 'cancelled' && r.periodEnd === null, '8 pending purchase cancelled: cancelled, no period');
// 9
ok(P(sub({ subscriptionState: 'SUBSCRIPTION_STATE_UNSPECIFIED' })).reason === 'unknown_state', '9 unspecified state refused');
ok(P(sub({ subscriptionState: 'SOMETHING_NEW' })).reason === 'unknown_state', '9 a state we do not know is refused, not guessed');
ok(P(sub({}, { productId: 'mystery' })).reason === 'unknown_product', '9 unknown product refused');
ok(P(sub({}, { productId: 'founder', offerDetails: { basePlanId: 'once' } })).reason === 'unknown_product' && P(sub({}, { productId: 'founder_once' })).reason === 'unknown_product', '9 no Founding Member on Play (owner, 11 Dec)');
ok(P(sub({}, { productId: 'vaulter_week' })).reason === 'unknown_product', '9 a billing period we do not sell is refused');
for (const old of ['vaulter', 'pioneer', 'vaulter_trial', 'pioneer_trial']) ok(P(sub({}, { productId: old })).reason === 'unknown_product', '9 the earlier product id ' + old + ' is refused (owner, 12 Dec: eight products, one base plan each)');
ok(P(sub({}, { offerDetails: { basePlanId: 'anything' } })).billing === 'month', '9 the base plan id no longer decides the billing: the product id does');
ok(P(null).reason === 'bad_input' && P('x').reason === 'bad_input' && P({}).reason === 'bad_input', '9 junk input refused');
ok(P(sub({ lineItems: [] })).reason === 'bad_input', '9 no line items refused');
ok(P(sub({}, { expiryTime: 'not a date' })).reason === 'bad_input', '9 an unreadable expiry is refused');
ok(!Object.keys(PLAY_PLANS).includes('founder'), '9 the plan table has no founder product');
ok(JSON.stringify(Object.keys(PLAY_PLANS).sort()) === JSON.stringify(['pioneer_month', 'pioneer_month_trial', 'pioneer_year', 'pioneer_year_trial', 'vaulter_month', 'vaulter_month_trial', 'vaulter_year', 'vaulter_year_trial']), '9 exactly the eight products (owner, 12 Dec 2026)');
for (const [id, t, b] of [['vaulter_month', 'vaulter', 'month'], ['vaulter_year', 'vaulter', 'year'], ['pioneer_month', 'pioneer', 'month'], ['pioneer_year', 'pioneer', 'year'],
  ['vaulter_month_trial', 'vaulter', 'month'], ['vaulter_year_trial', 'vaulter', 'year'], ['pioneer_month_trial', 'pioneer', 'month'], ['pioneer_year_trial', 'pioneer', 'year']]) {
  const x = P(sub({}, { productId: id })); ok(x.ok && x.tier === t && x.billing === b && x.trialProduct === /_trial$/.test(id), `9 ${id} -> ${t}, ${b}${/_trial$/.test(id) ? ', trial product' : ''}`);
}
// 11 trial products (owner, 11 Dec 2026): vaulter_trial and pioneer_trial carry the free-trial offer; same tiers and base plans as the plain ones
r = P(sub({}, { productId: 'vaulter_year_trial', offerPhase: { freeTrial: {} }, offerDetails: { basePlanId: 'yearly' } }));
ok(r.ok && r.tier === 'vaulter' && r.billing === 'year' && r.productId === 'vaulter_year_trial' && r.trialProduct === true && r.state === 'trial', '11 vaulter_year_trial maps to Vaulter, yearly, in trial (' + JSON.stringify(r) + ')');
r = P(sub({}, { productId: 'pioneer_month_trial', offerPhase: { basePrice: {} }, offerDetails: { basePlanId: 'monthly' } }));
ok(r.ok && r.tier === 'pioneer' && r.billing === 'month' && r.trialProduct === true && r.state === 'active', '11 pioneer_month_trial after the trial: Pioneer, monthly, active');
ok(P(sub()).trialProduct === false, '11 a plain product is not a trial product');
ok(P(sub({}, { productId: 'founder_once_trial' })).reason === 'unknown_product' && P(sub({}, { productId: 'vaulter_week_trial' })).reason === 'unknown_product', '11 no founder trial, no unknown base plan on a trial product');
// 10
r = P(sub({ linkedPurchaseToken: 'old-token', testPurchase: {}, acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
  lineItems: [{ productId: 'vaulter_month', expiryTime: '2027-02-01T10:00:00.000Z', offerDetails: { basePlanId: 'monthly' } },
              { productId: 'pioneer_month', expiryTime: '2027-03-01T10:00:00.000Z', offerDetails: { basePlanId: 'monthly' } }] }));
ok(r.ok && r.tier === 'pioneer' && r.periodEnd === '2027-03-01T10:00:00.000Z', '10 the latest-expiring line item is read');
ok(r.linkedPurchaseToken === 'old-token' && r.testPurchase === true && r.acknowledged === false && r.accountId === UID, '10 linked token, test purchase, acknowledgement and account id passed through');
ok(P(sub()).testPurchase === false && P(sub()).acknowledged === true && P(sub({ externalAccountIdentifiers: undefined })).accountId === null, '10 defaults when absent');
console.log(fails ? 'FAILURES ' + fails : 'all passed');
process.exit(fails ? 1 : 0);
