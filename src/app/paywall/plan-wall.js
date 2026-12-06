// ── PLAN WALL (owner, 12 Nov 2026: "Card required", "Card wall for everyone", "After the questions"; docs/briefs/CARD_WALL.md) ──
// Nobody uses the app on an account without a plan. The app opens only when the SERVER says the account is on a plan: the
// profile row, whose paid columns only the stripe-webhook can write (migration 011 keeps the browser's hands off them), read
// through _syncPioneerFromProfile. A trial counts: Stripe takes the card at checkout and the webhook marks the account then.
// Nothing held on the device opens it (vi_pioneer, vi_founder, vi_plan, vi_user.pro): they are a mirror of the server, not a
// key. The answer lives in memory for this page only, so every visit asks again.
//   'unknown'      not asked yet, or no answer yet     → the wall says "Checking your plan"
//   'on'           the server says: on a plan          → the app
//   'free'         the server says: free debt help access (a partner code, migration 022) → Overview, Budget and Debt tracker;
//                  every other tab stays in the nav with a lock and shows "Vaulter unlocks this" (owner, 3 Dec 2026). A paid plan wins.
//   'off'          the server says: not on a plan      → the wall shows the plans
//   'unreachable'  the server could not be asked       → the wall says so (never the plans: nobody is asked to pay twice)
//   'signin'       the sign-in on this device ran out  → the wall asks to sign in again
// Back from Stripe (?upgraded=1 / ?founded=1) the address proves nothing: anyone can type it. The return is only remembered
// (vi_pay_pending), the wall says "Checking your payment" and asks the server every few seconds; after a minute with no record
// it says so plainly, with the support address, and keeps asking. Only the server's record opens the app.
// The sample (vault-it.co/demo-a, or an empty browser on the sample) has no account and no wall.
var _viPlanState = 'unknown', _viPlanAt = 0, _viPlanBusy = null, _viPlanTimer = null, _viPlanQueue = [];
var VI_PLAN_PATIENCE_MS = 15000, VI_PLAN_RECHECK_MS = 10 * 60 * 1000;
var VI_PAY_WAIT_MS = 60000, VI_PAY_POLL_MS = 3000, VI_PAY_KEEP_MS = 30 * 60 * 1000, _viPayTimer = null, _viPayTicks = 0;

// Tests have no server. On a loopback or file address only (a developer's own machine, never a deployed address) a test may
// stand in for the server's answer: window.__viPlanStub = 'on' | 'free' | 'off' | 'unreachable' (tests/lib/vi.js sets 'on';
// 'free' takes the partner's name from window.__viPlanStubVia).
function _viPlanStub() {
  try {
    var h = location.hostname;
    if (location.protocol !== 'file:' && h !== 'localhost' && h !== '127.0.0.1' && h !== '[::1]') return null;
    var s = window.__viPlanStub; if (s === 'free') _viFreeVia = window.__viPlanStubVia || 'StepChange';
    return (s === 'on' || s === 'free' || s === 'off' || s === 'unreachable') ? s : null;
  } catch (e) { return null; }
}
// the server's row says on a plan: only stripe_apply (a completed checkout, a live or trialing subscription) or the owner sets these
function viRowOnPlan(row) { return !!row && (row.is_pioneer === true || row.is_founder === true); }
function viOnPlan() { return _viPlanState === 'on'; }
// free debt help access (migration 022): the partner's name on the profile, and the one list of tabs it opens (owner, 3 Dec 2026:
// "just the dashboard, budgeting and debt tabs")
var _viFreeVia = null, VI_FREE_TABS = ['overview', 'budget', 'debt'];
function viRowFree(row) { return !!row && typeof row.free_access === 'string' && row.free_access.trim() !== ''; }
function viFreeOnly() { return _viPlanState === 'free'; }
function viFreeVia() { return viFreeOnly() ? (_viFreeVia || 'a debt charity') : null; }
function viTabLocked(id) { return viFreeOnly() && VI_FREE_TABS.indexOf(id) < 0 && id !== 'connections'; }   // connections opens Settings

function _viStoredSession() {   // the sign-in supabase-js keeps on this device (for when the library itself is not answering)
  try { var k = _localSessionKey(); return k ? JSON.parse(localStorage.getItem(k) || 'null') : null; } catch (e) { return null; }
}
function _viPlanUid() {
  if (typeof _supaUser !== 'undefined' && _supaUser && _supaUser.id) return _supaUser.id;
  try {
    var s = _viStoredSession(), v = JSON.parse(localStorage.getItem('vi_session') || 'null');
    if (s && s.user && s.user.id && v && v.email && String(s.user.email || '').toLowerCase() === String(v.email).toLowerCase()) return s.user.id;
  } catch (e) {}
  return null;
}
// The sample and nothing else: the sample's own session and profile (demo@vault-it.app), and no trace of an account on this
// device (no sign-in kept by supabase-js, no last e-mail, no profile with another address). vi_demo_mode alone is not enough:
// set by hand, or by the old ?bypass=websummit link, on a device that holds an account's figures it must not open them.
var VI_DEMO_EMAIL = 'demo@vault-it.app';
function _viOnSample() {
  try {
    if (localStorage.getItem('vi_demo_mode') !== 'true') return false;
    if ((typeof _supaUser !== 'undefined' && _supaUser) || _localSessionKey()) return false;
    var mine = function (e) { return !!e && String(e).toLowerCase() !== VI_DEMO_EMAIL; };   // an address that is not the sample's
    var s = JSON.parse(localStorage.getItem('vi_session') || 'null'), u = JSON.parse(localStorage.getItem('vi_user') || 'null');
    return !!(s && s.email) && !mine(s.email) && !mine(u && u.email) && !mine(localStorage.getItem('vi_last_email'));
  } catch (e) { return false; }
}
// the wall is for an account: signed in on this device, and not the sample
function viWallApplies() {
  try {
    if (!hasValidSession()) return false;   // signed out: the sign-in screen is up
    return !_viOnSample();                  // vault-it.co/demo-a: no account, no wall
  } catch (e) { return true; }
}
// the wall is up: an account, no "on a plan" from the server yet, and neither sign-in nor the questions in front (viBlockEdit follows this)
function _viPlanOpen() { return _viPlanState === 'on' || _viPlanState === 'free'; }
function viWallUp() { var st = _viPlanStub(); if (st === 'on' || st === 'free') return false; return viWallApplies() && !_viPlanOpen() && !_viWallBlocked(); }
function _viWallBlocked() {   // sign-in or the questions are on screen: they come first ("After the questions")
  return ['login-overlay', 'welcome-overlay'].some(function (id) { var el = document.getElementById(id); return !!(el && getComputedStyle(el).display !== 'none'); });
}

// what the profile read came back with (see _viProfileRead in auth/sync.js)
function viPlanAnswer(uid, res) {
  if (_viPlanStub()) return;
  var cur = _viPlanUid(); if (cur && uid && cur !== uid) return;                             // an answer about another account
  if (res && res.row) { _viFreeVia = viRowFree(res.row) ? res.row.free_access.trim() : null; _viPlanState = viRowOnPlan(res.row) ? 'on' : _viFreeVia ? 'free' : 'off'; }   // a paid plan wins
  else if (res && res.none) _viPlanState = 'off';                                            // signed in, and the server holds no plan for this account
  else if (res && res.auth) { if (!_viPlanOpen()) _viPlanState = 'signin'; }
  else if (!_viPlanOpen()) _viPlanState = 'unreachable';                                     // no answer: only a "no" from the server closes an open app
  _viPlanAt = Date.now();
  viPlanGate();
}
function viPlanReset() { if (_viPlanStub()) return; _viPlanState = 'unknown'; _viPlanAt = 0; viPlanGate(); }   // another person signed in on this page
function viPlanNoSession() {   // the app looked for a sign-in and supabase-js has none (or is not answering)
  if (_viPlanStub() || _viPlanOpen()) return;
  if (_viPlanUid()) { viPlanCheck(); return; }
  _viPlanState = 'signin'; _viPlanAt = Date.now(); viPlanGate();
}
// ask the server. One question at a time; resolves to the state.
function viPlanCheck() {
  var stub = _viPlanStub();
  if (stub) { _viPlanState = stub; _viPlanAt = Date.now(); viPlanGate(); return Promise.resolve(_viPlanState); }
  if (_viPlanBusy) return _viPlanBusy;
  var uid = _viPlanUid();
  if (!uid) return Promise.resolve(_viPlanState);                                            // the sign-in is still being looked up (viPlanNoSession follows if there is none)
  _viPlanBusy = Promise.resolve().then(function () { return _syncPioneerFromProfile(uid); }).then(function () {}, function () { viPlanAnswer(uid, null); })
    .then(function () { _viPlanBusy = null; return _viPlanState; });
  return _viPlanBusy;
}
// run fn once the app itself is on screen (straight away when there is no wall)
function viWhenOpen(fn) { if (!viWallApplies() || _viPlanOpen()) { try { fn(); } catch (e) {} } else _viPlanQueue.push(fn); }

// show or hide the wall for the state. Safe to call at any time, from anywhere.
function viPlanGate() {
  var wall = document.getElementById('plan-wall'), root = document.documentElement; if (!wall) return;
  var st = _viPlanStub(); if (st === 'on' || st === 'free') _viPlanState = st;
  viFreeTabs();
  var need = viWallApplies() && !_viPlanOpen(), show = need && !_viWallBlocked();
  if (root.classList.contains('vi-walled') !== show) {
    root.classList.toggle('vi-walled', show);
    if (show) { try { if (document.activeElement && !wall.contains(document.activeElement)) wall.focus({ preventScroll: true }); } catch (e) {} }
  }
  if (!need) {
    clearTimeout(_viPlanTimer); _viPlanTimer = null;
    var q = _viPlanQueue; _viPlanQueue = []; q.forEach(function (fn) { try { fn(); } catch (e) {} });
    return;
  }
  if (_viPlanState === 'unknown') viPlanCheck();                                             // also while the questions are up, so the answer is ready when they end
  if (!show) return;
  var view = _viPlanState === 'off' ? 'plans' : _viPlanState === 'unreachable' ? 'offline' : _viPlanState === 'signin' ? 'signin' : 'checking';
  var pend = (_viPlanState === 'off' || _viPlanState === 'unknown') ? _viPayPending() : null;   // just back from Stripe
  if (pend) { view = Date.now() - pend.t < VI_PAY_WAIT_MS ? 'paying' : 'late'; _viPayWatch(); }
  if (wall.getAttribute('data-state') !== view) { wall.setAttribute('data-state', view); wall.scrollTop = 0; _viWallSay(''); }
  viWallPaint();
  if (_viPlanState === 'unknown' && !_viPlanTimer) _viPlanTimer = setTimeout(function () {    // no answer in good time: say so instead of spinning
    _viPlanTimer = null; if (_viPlanState !== 'unknown') return;
    _viPlanState = _viPlanUid() ? 'unreachable' : 'signin'; viPlanGate();
  }, VI_PLAN_PATIENCE_MS);
}
function _viWallSay(msg) { var st = document.getElementById('wall-status'); if (st) st.textContent = msg || ''; }
// names, prices, terms and buttons from the one source (VI_PLANS); who is signed in
// The cards (owner, 13 Nov 2026): Vaulter and Pioneer each in yearly or monthly (a toggle, yearly first), the Lifetime licence, and Household as coming soon with no button.
// A yearly price leads with the yearly total, then the monthly figure it works out at; "Save X%" only where it is true (viPlanSave); a beta price carries the date the beta
// closes beside it and the price after it (never struck through).
var _viWallBill = 'year';
function viWallBilling(b) { _viWallBill = b === 'month' ? 'month' : 'year'; viWallPaint(); }
function _viWallCard(card) {
  var tier = card.getAttribute('data-tier-card'), key = tier === 'founder' ? 'founder' : tier + '_' + _viWallBill, P = VI_PLANS[key]; if (!P) return;
  var q = function (sel) { return card.querySelector(sel); };
  var beta = viPlanTester(key), sub = q('[data-wall-sub]'), html = [];
  if (tier !== 'founder') {
    var nm = q('[data-plan-name]'), tm = q('[data-plan-terms]'), btn = q('[data-plan]'), when = q('[data-wall-when]'), pr = q('[data-wall-price]');
    if (nm) nm.setAttribute('data-plan-name', key); if (tm) tm.setAttribute('data-plan-terms', key); if (btn) btn.setAttribute('data-plan', key);
    if (when) when.textContent = P.billing === 'year' ? 'Yearly' : 'Monthly';
    if (pr) pr.innerHTML = viPlanPrice(key) + '<span>' + P.per + (P.billing === 'year' ? ', billed once' : '') + '</span>';
    if (P.billing === 'year') { var save = viPlanSave(key); html.push('Works out at <b>' + viPlanPerMonth(key) + ' a month</b>' + (save ? ' <span class="wall-save">Save ' + save + '%</span>' : '')); }
  }
  // the Lifetime card already says "£199 after the beta" under its price (viPricePaint), so it only adds the date
  if (beta) html.push('Beta price until ' + VI_BETA_ENDS_ON + (P.billing === 'once' ? '.' : ', then ' + viMoney(P.price) + P.per + '.'));
  if (sub) { sub.innerHTML = html.join('<br>'); sub.style.display = html.length ? '' : 'none'; }
}
function viWallPaint() {
  try { [].forEach.call(document.querySelectorAll('#plan-wall .wall-plan[data-tier-card]'), _viWallCard); } catch (e) {}
  try { [].forEach.call(document.querySelectorAll('.wall-bill-btn'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-bill') === _viWallBill ? 'true' : 'false'); }); } catch (e) {}
  try { viPricePaint(); } catch (e) {}   // names, prices, terms and buttons, all from VI_PLANS
  try {
    var lead = document.getElementById('wall-lead'), M = VI_PLANS.vaulter_month;
    if (lead) { var trial = (viPlanTrial('vaulter_month') && viPlanTrial('vaulter_year') && viPlanTrial('pioneer_month') && viPlanTrial('pioneer_year'));
      if (trial) lead.innerHTML = '<span class="wall-lead-title">Vaulter and Pioneer are <span class="vi-trial">free for ' + M.trialDays + ' days</span>.</span> Nothing is charged today. Cancel any time before day ' + (M.trialDays + 1) + ' and you pay nothing.';
      else lead.textContent = 'Every plan opens the whole app. You pay at checkout.'; }
    var keep = document.getElementById('wall-keep');
    if (keep) { keep.textContent = VI_BETA_OPEN ? 'You keep your discounted first movers’ price forever while you stay subscribed. Beta prices are open until ' + VI_BETA_ENDS_ON + '.' : ''; keep.style.display = VI_BETA_OPEN ? '' : 'none'; }
    var who = document.getElementById('wall-who'), s = JSON.parse(localStorage.getItem('vi_session') || 'null');
    if (who) who.textContent = s && s.email ? 'Signed in as ' + s.email : '';
  } catch (e) {}
}
function viWallChoose(plan) {
  showUpgrade(plan);
  _viWallSay('The checkout has opened in a new tab. When you have paid, come back here: your vault opens once the payment reaches us.');
}
async function viWallCheck(btn) {
  var label = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
  _viWallSay('');
  try { await viPlanCheck(); } catch (e) {}
  if (btn) { btn.disabled = false; btn.textContent = label; }
  if (_viPlanState === 'off') _viWallSay('There is no plan on this account yet. If you have just paid, give it a minute and check again. Questions: ' + VI_CANCEL_EMAIL);
  else if (_viPlanState === 'unreachable') _viWallSay('Still no answer from the server. Check your connection and try again.');
}
async function viWallExport(btn) {
  var label = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing your data…';
  var b = null; try { b = await exportMyData(true); } catch (e) {}
  btn.disabled = false; btn.textContent = label;
  _viWallSay(!b ? 'Could not prepare your data. Try again.' : b.problems.length ? 'Downloaded, with a note inside the file: ' + b.problems.join(' · ') : 'Downloaded. Check your Downloads folder.');
}
// ── Back from Stripe ──
function _viPayPending() {   // the remembered return: { plan, t }, for half an hour
  try {
    var raw = localStorage.getItem('vi_pay_pending'); if (!raw) return null;
    var p = JSON.parse(raw), age = p && typeof p.t === 'number' ? Date.now() - p.t : NaN, cur = _viPlanUid();
    if (age >= -60000 && age < VI_PAY_KEEP_MS && !(p.u && cur && p.u !== cur)) {            // in time, and not another account's
      if (!p.u && cur) { p.u = cur; localStorage.setItem('vi_pay_pending', JSON.stringify(p)); }   // the page came back before the sign-in was found: it is this account's
      return p;
    }
    localStorage.removeItem('vi_pay_pending');
  } catch (e) { try { localStorage.removeItem('vi_pay_pending'); } catch (e2) {} }
  return null;
}
function viPaymentReturn(plan) {   // called for ?upgraded=1 / ?founded=1 (handleOAuthCallback): remember it (for the signed-in account), show it, ask the server
  try { localStorage.setItem('vi_pay_pending', JSON.stringify({ plan: plan, t: Date.now(), u: _viPlanUid() })); } catch (e) {}
  if (!hasValidSession()) { try { showToast('Sign in to finish. Your plan is linked to your account, so it appears once you are signed in. Questions: ' + VI_CANCEL_EMAIL, 9000); } catch (e) {} }
  viPlanGate(); _viPayWatch();
}
function _viPayWatch() {   // ask every few seconds for the first minute, then every fourth tick, until the record arrives or the return is forgotten
  if (_viPayTimer) return;
  _viPayTicks = 0;
  _viPayTimer = setInterval(function () {
    var pend = _viPayPending();
    if (!pend || _viPlanState === 'on') { clearInterval(_viPayTimer); _viPayTimer = null; viPlanGate(); return; }
    _viPayTicks++;
    var late = Date.now() - pend.t >= VI_PAY_WAIT_MS;
    if (document.visibilityState !== 'hidden' && viWallApplies() && (!late || _viPayTicks % 4 === 0)) viPlanCheck();
    viPlanGate();   // the minute may have just passed
  }, VI_PAY_POLL_MS);
}
function viWallForgetPay() { try { localStorage.removeItem('vi_pay_pending'); } catch (e) {} viPlanGate(); }   // "Back to the plans": for someone who did not finish the checkout

function viWallHelp() { try { viHelpOpen('faq'); } catch (e) { _viWallSay('Questions: ' + VI_CANCEL_EMAIL); } }
function viWallSignIn() { try { viReauth(); } catch (e) {} }

// the server is asked again when the person comes back to the page (they may have just paid in another tab, or a plan may have ended)
function _viPlanRecheck() {
  try {
    if (document.visibilityState === 'hidden' || !viWallApplies() || _viPlanBusy) return;
    var age = Date.now() - _viPlanAt;
    if (_viPlanOpen() ? age > VI_PLAN_RECHECK_MS : (_viPlanState !== 'unknown' && age > 4000)) viPlanCheck();
  } catch (e) {}
}
function viPlanBoot() {
  try {
    var mo = new MutationObserver(function () { viPlanGate(); });
    ['login-overlay', 'welcome-overlay'].forEach(function (id) { var el = document.getElementById(id); if (el) mo.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); });
    mo.observe(document.head, { childList: true });   // the pre-paint style that hides the sign-in screen
  } catch (e) {}
  document.addEventListener('visibilitychange', _viPlanRecheck);
  window.addEventListener('focus', _viPlanRecheck);
  window.addEventListener('online', _viPlanRecheck);
  window.addEventListener('pageshow', _viPlanRecheck);
  viPlanGate();
  if (_viPayPending()) _viPayWatch();
}

// ── Free debt help access (owner, 3 Dec 2026; docs/briefs/FREE_DEBT_HELP_ACCESS.md) ──
// A debt charity's code (redeem_partner_code, migration 022) opens Overview, Budget and Debt tracker with no card. Every other tab
// stays in the nav with the brand lock; opening one shows "Vaulter unlocks this" and the Vaulter card. Main tab icons stay as they are.
function _viTabName(b) { return b ? (b.getAttribute('data-vi-name') || b.getAttribute('aria-label') || b.getAttribute('title') || '') : ''; }   // the tab's own name (some titles are cleared at run time)
function viFreeTabs() {
  var free = viFreeOnly();
  [].forEach.call(document.querySelectorAll('.tab-btn[data-tab]'), function (b) {
    var id = b.getAttribute('data-tab'), lock = viTabLocked(id), ic = b.querySelector('.vi-tab-lock');
    if (lock && !ic) {
      ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ic.setAttribute('class', 'vi-ic vi-tab-lock'); ic.setAttribute('aria-hidden', 'true');
      var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#vi-lock'); ic.appendChild(u); b.appendChild(ic);
      var nm = _viTabName(b) || id; b.setAttribute('data-vi-name', nm); b.setAttribute('data-free-locked', ''); b.setAttribute('aria-label', nm + ', Vaulter unlocks this');
    } else if (!lock && ic) {
      ic.parentNode.removeChild(ic); b.removeAttribute('data-free-locked'); if (b.getAttribute('data-vi-name')) b.setAttribute('aria-label', b.getAttribute('data-vi-name'));
    }
  });
  document.documentElement.classList.toggle('vi-free', free);
  if (!free) { var lk = document.getElementById('vi-free-lock'); if (lk && lk.style.display !== 'none') { lk.style.display = 'none'; try { showTab('overview'); } catch (e) {} } }
  else { var on = document.querySelector('.tab-panel.active'); if (on && viTabLocked(on.id.replace(/^tab-/, ''))) { try { showTab(on.id.replace(/^tab-/, '')); } catch (e) {} } }
}
// the locked view, in place of a locked tab's panel (showTab calls this)
function viFreeLockShow(id) {
  var lk = document.getElementById('vi-free-lock'), first = document.getElementById('tab-overview');
  if (!lk) {
    if (!first || !first.parentNode) return;
    lk = document.createElement('div'); lk.id = 'vi-free-lock'; lk.setAttribute('role', 'region'); lk.setAttribute('aria-labelledby', 'vi-free-lock-title');
    lk.innerHTML = '<div class="vfl-box"><svg class="vi-ic vfl-ic" aria-hidden="true"><use href="#vi-lock"/></svg>'
      + '<div class="wall-eyebrow">Free debt help access</div><h2 class="vfl-title" id="vi-free-lock-title">Vaulter unlocks this</h2>'
      + '<p class="vfl-lead" id="vi-free-lock-lead"></p><div class="vfl-card"></div>'
      + '<p class="vfl-safe">Your figures are safe. Overview, Budget and Debt tracker stay open to you.</p></div>';
    first.parentNode.insertBefore(lk, first.nextSibling);   // beside the tab panels, above the footer
  }
  var src = document.querySelector('#plan-wall .wall-plan[data-tier-card="vaulter"]'), slot = lk.querySelector('.vfl-card');
  if (src && slot) { var c = src.cloneNode(true); slot.innerHTML = ''; slot.appendChild(c); try { _viWallCard(c); viPricePaint(); } catch (e) {} }
  var name = _viTabName(document.querySelector('#vi-tabs .tab-btn[data-tab="' + id + '"]') || document.querySelector('.tab-btn[data-tab="' + id + '"]')) || 'This part of Vault-It';
  var lead = document.getElementById('vi-free-lock-lead');
  if (lead) lead.textContent = name + ' is part of ' + VI_PLANS.vaulter_month.name + '. Your free access, via ' + (viFreeVia() || 'a debt charity') + ', opens Overview, Budget and Debt tracker.';
  lk.style.display = 'block';
}
function _viCodeSay(msg) { var m = document.getElementById('wall-code-msg'); if (m) m.textContent = msg || ''; }
function _viWaitWords(secs) { var m = Math.max(1, Math.ceil((+secs || 0) / 60)); return m >= 60 ? 'an hour' : m === 1 ? 'a minute' : m + ' minutes'; }
async function viWallRedeem(btn) {
  var inp = document.getElementById('wall-code-input'), code = inp ? String(inp.value || '').trim() : '';
  _viCodeSay(''); _viWallSay('');
  if (!code) { _viCodeSay('Enter the code your debt charity gave you.'); return; }
  if (typeof _supaClient === 'undefined' || !_supaClient) { _viCodeSay('Vault-It could not reach its server. Check your connection and try again.'); return; }
  var label = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
  var r = null; try { r = await _withTimeout(_supaClient.rpc('redeem_partner_code', { p_code: code }), 10000, null); } catch (e) { r = null; }
  if (btn) { btn.disabled = false; btn.textContent = label; }
  var a = r && !r.error ? r.data : null; if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
  var st = a && a.status;
  if (st === 'ok') {
    if (inp) inp.value = '';
    _viFreeVia = a.partner || _viFreeVia;
    await viPlanCheck(); if (!_viPlanOpen()) { await new Promise(function (res) { setTimeout(res, 600); }); await viPlanCheck(); }
    if (_viPlanState === 'free') { try { showToast('Free debt help access is on, via ' + (viFreeVia() || 'your debt charity') + '. Overview, Budget and Debt tracker are open.', 7000); } catch (e) {} }
    else if (_viPlanState !== 'on') _viCodeSay('The code was accepted. If your vault does not open in a moment, choose Check again.');
  } else if (st === 'paid') { _viCodeSay('This account is already on a plan, so it does not need a code.'); viPlanCheck(); }
  else if (st === 'wrong') _viCodeSay('That code is not right. Check it with your debt charity and try again.');
  else if (st === 'off') _viCodeSay('That code has been switched off. Ask your debt charity for a new one.');
  else if (st === 'wait') _viCodeSay('Too many tries. Try again in ' + _viWaitWords(a.retry_after) + '.');
  else if (st === 'signin') _viCodeSay('Sign in again, then enter the code.');
  else _viCodeSay('Vault-It could not check the code just now. Try again in a moment.');
}
