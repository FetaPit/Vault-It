// ── GOOGLE PLAY BUY (the Android app; owner decisions, 11 Dec 2026) ──
// In Android mode (viBillingSurface() === 'play') the plan cards sell through Google Play Billing, never Stripe. Web mode never runs any of this.
//   Prices: Google's own, from the Digital Goods API (getDetails on the Play product ids), never our price list. If getDetails fails or returns
//     nothing there is no price, the buttons are disabled and the wall says a neutral line (VI_PLAY_UNAVAILABLE). Never a web price or link.
//   Products (owner, 12 Dec 2026; supabase/functions/README.md "Google Play Billing"): eight, each with one base plan and one offer:
//     vaulter_month, vaulter_year, pioneer_month, pioneer_year, and for an account that has never had a trial the _trial twins
//     (vaulter_month_trial, vaulter_year_trial, pioneer_month_trial, pioneer_year_trial), which carry the free-trial offer only.
//     The trial products are asked for only when the server's vi_trial_eligible() says true (an unanswered call counts as not eligible; the
//     server refuses an ineligible trial anyway). The trial length is Google's freeTrialPeriod, never typed here. VI_PLAY_TRIAL_OFFER (the
//     approved terms sentence, shell/legal.js) is set true only when a trial product Google returned has a free-trial period.
//   Base plans: CONFIRMED from android-browser-helper's source (playbilling, main, read 12 Dec 2026: ItemDetails.create and
//     PlayBillingWrapper.launchPaymentFlow) that a Trusted Web Activity sees and buys only the FIRST base plan Google lists for a product
//     (offerDetails.get(0)); the web page cannot choose month or year, so each period is its own product. A card is still sold only when
//     Google's billing period for its item matches the card (P1M monthly, P1Y yearly; owner, 12 Dec 2026: keep the check); otherwise that card
//     has no price and no button. VI_PLAY_ITEMS is the one place the ids live.
//   Purchase: the Payment Request API with method 'https://play.google.com/billing' (CONFIRMED, developer.chrome.com "Receive payments via
//     Google Play Billing", updated 15 Oct 2026) and data { sku, obfuscatedAccountId }. obfuscatedAccountId = the lowercase hex SHA-256 of the
//     lower-case Supabase user id, the same as accountTag in supabase/functions/_shared/play-core.ts. CONFIRMED in android-browser-helper's
//     source (MethodData.obfuscatedAccountId, forwarded to BillingFlowParams.setObfuscatedAccountId; PR 622, with obfuscatedProfileId PR 656
//     merged 10 Dec 2026). UNVERIFIED: which published release of com.google.androidbrowserhelper:billing carries it (main still says 1.2.0);
//     the Android wrapper must be built with a version that does (android/README.md): play-verify refuses an untagged purchase (403
//     no_account_tag, nothing written, not acknowledged; owner, 12 Dec 2026), and another account's tag.
//   After the purchase the token goes to play-verify with the user's sign-in. Access is never granted here: on 200 the wall asks the server
//     again (viPlanCheck, which in Android mode also reads vi_access) and opens on that answer only. 202, 403, 409 and 422 each say a plain line
//     and grant nothing. No answer (401, 5xx, offline): the token is kept for this tab (sessionStorage, never localStorage: a TWA shares Chrome's
//     storage) and "Check again" sends it again. An unacknowledged purchase is refunded by Google after three days (play-core.ts, CONFIRMED).
// Tested in tests/test_play_buy.js.
var VI_PLAY_METHOD = 'https://play.google.com/billing';
var VI_PLAY_ITEMS = {   // our plan key -> the Play product id, and its free-trial twin
  vaulter_month: { id: 'vaulter_month', trial: 'vaulter_month_trial' }, vaulter_year: { id: 'vaulter_year', trial: 'vaulter_year_trial' },
  pioneer_month: { id: 'pioneer_month', trial: 'pioneer_month_trial' }, pioneer_year: { id: 'pioneer_year', trial: 'pioneer_year_trial' }
};
var VI_PLAY_UNAVAILABLE = 'Plans cannot be shown right now. Please try again later.';
var _viPlay = { state: 'idle', eligible: false, items: {}, busy: false, seq: 0 };

function _viPlayOn() { try { return viBillingSurface() === 'play'; } catch (e) { return false; } }
function _viPlayKey(plan) { var P = VI_PLANS[plan]; return P && P.tierId && P.billing ? P.tierId + '_' + P.billing : ''; }
// the Google item a card sells, or null: the product exists, has a price, and its billing period is the card's
function viPlayItem(plan) {
  if (_viPlay.state !== 'ready') return null;
  var key = _viPlayKey(plan), map = VI_PLAY_ITEMS[key]; if (!map) return null;
  var id = _viPlay.eligible ? map.trial : map.id, d = _viPlay.items[id];
  if (!d || !d.price || !d.price.currency || !isFinite(Number(d.price.value))) return null;
  if (String(d.subscriptionPeriod || '') !== (VI_PLANS[plan].billing === 'year' ? 'P1Y' : 'P1M')) return null;
  return { id: id, d: d };
}
// an ISO 8601 period from Google (P30D, P1W, P1M) in words, or '' when it is not a plain one
function _viPlayPeriod(iso) {
  var m = /^P(\d+)([DWMY])$/.exec(String(iso || '')); if (!m) return '';
  var n = +m[1], u = { D: 'day', W: 'week', M: 'month', Y: 'year' }[m[2]];
  return n > 0 ? n + ' ' + u + (n === 1 ? '' : 's') : '';
}
function viPlayTrialText(plan) { var it = viPlayItem(plan); return it && _viPlay.eligible ? _viPlayPeriod(it.d.freeTrialPeriod) : ''; }
function _viPlayEsc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function viPlayPriceHtml(plan) {
  var it = viPlayItem(plan); if (!it) return '';
  var txt; try { txt = new Intl.NumberFormat('en-GB', { style: 'currency', currency: it.d.price.currency }).format(Number(it.d.price.value)); } catch (e) { return ''; }
  return _viPlayEsc(txt) + '<span class="vi-unit">' + _viPlayEsc(VI_PLANS[plan].short) + '</span>';
}
// the one line under the price: Google's trial length when there is one (approved by the owner, 12 Dec 2026)
function viPlayLine(plan) {
  if (!viPlayItem(plan)) return '';
  var t = viPlayTrialText(plan);
  return t ? 'Free for ' + t + '. Cancel any time in Google Play.' : 'Billed by Google Play. Cancel any time.';
}
// the wall's lead line in Android mode (approved by the owner, 12 Dec 2026)
function viPlayLead() {
  if (_viPlay.state === 'idle' || _viPlay.state === 'loading') return 'Loading plans from Google Play.';
  if (_viPlay.state !== 'ready' || !['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].some(function (k) { return !!viPlayItem(k); })) return VI_PLAY_UNAVAILABLE;
  return VI_PLAY_TRIAL_OFFER ? 'Every plan opens the whole app. Google Play shows the free days and the price before you confirm.' : 'Every plan opens the whole app. Google Play shows the price before you confirm.';
}
function _viPlayRepaint() { try { if (typeof viWallPaint === 'function') viWallPaint(); else viPricePaint(); } catch (e) {} }

// eligibility, then Google's details for the products this account may buy. Safe to call again (Check again, after a refused trial).
async function viPlayReload(eligibleOverride) {
  if (!_viPlayOn()) return;
  var seq = ++_viPlay.seq; _viPlay.state = 'loading'; _viPlayRepaint();
  var elig = false;
  if (typeof eligibleOverride === 'boolean') elig = eligibleOverride;
  else { try { var r = await _rpc('vi_trial_eligible', {}); elig = !!(r && !r.error && r.data === true); } catch (e) { elig = false; } }
  var items = {}, ok = false;
  try {
    if (typeof window.getDigitalGoodsService !== 'function') throw new Error('no Digital Goods API');
    var svc = await window.getDigitalGoodsService(VI_PLAY_METHOD);
    var ids = []; Object.keys(VI_PLAY_ITEMS).forEach(function (k) { var id = elig ? VI_PLAY_ITEMS[k].trial : VI_PLAY_ITEMS[k].id; if (ids.indexOf(id) < 0) ids.push(id); });
    var list = await svc.getDetails(ids);
    (Array.isArray(list) ? list : []).forEach(function (d) { if (d && typeof d.itemId === 'string' && ids.indexOf(d.itemId) >= 0) items[d.itemId] = d; });
    ok = Object.keys(items).length > 0;
  } catch (e) { ok = false; }
  if (seq !== _viPlay.seq) return;   // a newer reload won
  _viPlay.eligible = elig; _viPlay.items = items; _viPlay.state = ok ? 'ready' : 'failed';
  VI_PLAY_TRIAL_OFFER = !!(ok && elig && Object.keys(VI_PLAY_ITEMS).some(function (k) { var id = VI_PLAY_ITEMS[k].trial; return items[id] && _viPlayPeriod(items[id].freeTrialPeriod); }));
  _viPlayRepaint();
}
function viPlayEnsure() { if (_viPlayOn() && _viPlay.state === 'idle') viPlayReload(); }

// the purchase account tag: lowercase hex SHA-256 of the lower-case user id (accountTag, play-core.ts)
async function viPlayAccountTag(uid) {
  var d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(uid).toLowerCase()));
  return [].map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
}

// vi_access for this account, as a profile-shaped row for the mirror (viPaidApply), or null. Only a Play plan is taken from here: Stripe,
// the free-access list and QR trials keep their own reads.
async function viPlayAccessRead() {
  var r = null; try { r = await _rpc('vi_access', {}); } catch (e) { return null; }
  var a = r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) : null;
  if (!a || a.has_access !== true || a.source !== 'play' || (a.tier !== 'vaulter' && a.tier !== 'pioneer')) return null;
  return { is_pioneer: true, is_founder: false, tier: a.tier, billing: a.billing === 'month' ? 'month' : 'year', plan: a.billing === 'month' ? 'monthly' : 'yearly', pro_kept: false };
}

function _viPlaySay(msg, ms) { try { _viWallSay(msg); } catch (e) {} try { showToast(msg, ms || 7000); } catch (e) {} }
// the plain line for each play-verify answer (approved by the owner, 12 Dec 2026)
var VI_PLAY_MSG = {
  pending: 'Your payment is pending with Google Play. Your vault opens once it goes through.',
  trial_used: 'This account has already had a free trial, so this one cannot be used and Google Play will cancel it within three days. You can choose a plan without a trial.',
  other_account: 'This purchase was made for a different Vault-It account. Sign in with that account to use it.',
  linked: 'This Google Play purchase is already linked to another Vault-It account. Sign in with that account, or email ' + VI_CANCEL_EMAIL + '.',
  unusable: 'This purchase cannot be used in Vault-It. If you were charged, Google Play will refund it within three days. Questions: ' + VI_CANCEL_EMAIL + '.',
  later: 'Your purchase is with Google Play, but we could not confirm it just now. Tap Check again in a moment.',
  confirming: 'Thank you. Your purchase reached us and your vault opens as soon as it is confirmed. Tap Check again in a moment.',
  failed: 'The purchase did not finish. Please try again.'
};

// send a purchase token to play-verify; the answer decides the message, never access
async function _viPlayVerify(token) {
  var res = null, j = null;
  try {
    var tok = await _freshAccessToken();
    res = await fetch(_SUPA_URL + '/functions/v1/play-verify', { method: 'POST',
      headers: { 'content-type': 'application/json', apikey: _SUPA_KEY, authorization: 'Bearer ' + (tok || '') },
      body: JSON.stringify({ purchaseToken: token }) });
    try { j = await res.json(); } catch (e) {}
  } catch (e) { res = null; }
  var st = res ? res.status : 0, err = j && j.error;
  if (st === 200) return 'ok';
  if (st === 202) return 'pending';
  if (st === 403 && err === 'trial_used') return 'trial_used';
  if (st === 403 && err === 'no_account_tag') return 'unusable';   // never acknowledged, so Google refunds it
  if (st === 403) return 'other_account';
  if (st === 409) return 'linked';
  if (st === 422 || st === 400) return 'unusable';
  return 'later';   // 401, 5xx, offline: Google holds the purchase; try again
}
function _viPlayKeep(token) { try { if (token) sessionStorage.setItem('vi_play_token', token); else sessionStorage.removeItem('vi_play_token'); } catch (e) {} }
function _viPlayKept() { try { return sessionStorage.getItem('vi_play_token') || ''; } catch (e) { return ''; } }
// what to do with play-verify's answer; resolves to the sheet's completion ('success' | 'fail' | 'unknown')
async function _viPlayAfter(token, v) {
  if (v === 'ok') {
    _viPlayKeep('');
    try { await viPlanCheck(); } catch (e) {}   // vi_access, read by the server's own rules: the only key to the wall
    if (_viPlanState !== 'on') _viPlaySay(VI_PLAY_MSG.confirming);
    return 'success';
  }
  if (v === 'later') { _viPlayKeep(token); _viPlaySay(VI_PLAY_MSG.later); return 'unknown'; }
  _viPlayKeep(v === 'pending' ? token : '');
  _viPlaySay(VI_PLAY_MSG[v] || VI_PLAY_MSG.failed, 9000);
  if (v === 'trial_used') viPlayReload(false);   // the trial products go: the plain ones are shown
  return v === 'pending' ? 'unknown' : 'fail';
}
// "Check again" in Android mode: a purchase kept from an unanswered verify is sent again first
async function viPlayRecheck() {
  var t = _viPlayKept(); if (!t) return false;
  await _viPlayAfter(t, await _viPlayVerify(t));
  return true;
}

async function viPlayBuy(plan) {
  if (_viPlay.busy) return;
  var uid = null; try { uid = _viPlanUid(); } catch (e) {}
  if (!uid) { showToast('Sign in or create your account first: a plan belongs to an account.', 6000); return; }
  var serverNo = false; try { serverNo = _viPlanState === 'off'; } catch (e) {}
  if (viPaid() && !serverNo) { showToast('This account is already on a plan.', 6000); return; }
  var it = viPlayItem(plan);
  if (!it) { _viPlaySay(VI_PLAY_UNAVAILABLE); return; }
  _viPlay.busy = true;
  try {
    var tag; try { tag = await viPlayAccountTag(uid); } catch (e) { tag = ''; }
    if (!/^[0-9a-f]{64}$/.test(tag)) { _viPlaySay(VI_PLAY_MSG.failed); return; }   // never buy without the account tag
    var resp;
    try {
      var req = new PaymentRequest([{ supportedMethods: VI_PLAY_METHOD, data: { sku: it.id, obfuscatedAccountId: tag } }],
        { total: { label: 'Total', amount: { currency: 'GBP', value: '0' } } });   // required by the Payment Request API, ignored by Google Play
      resp = await req.show();
    } catch (e) {
      if (!(e && e.name === 'AbortError')) _viPlaySay(VI_PLAY_MSG.failed);   // AbortError: the person closed the sheet
      return;
    }
    var token = resp && resp.details && resp.details.purchaseToken;
    if (!token) { try { await resp.complete('fail'); } catch (e) {} _viPlaySay(VI_PLAY_MSG.failed); return; }
    _viWallSay('Confirming your purchase with Google Play.');
    var done = await _viPlayAfter(token, await _viPlayVerify(token));
    try { await resp.complete(done); } catch (e) {}
  } finally { _viPlay.busy = false; }
}
