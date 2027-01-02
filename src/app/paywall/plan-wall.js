// ── PLAN WALL (owner, 12 Nov 2026: "Card required", "Card wall for everyone", "After the questions"; docs/briefs/CARD_WALL.md) ──
// Nobody uses the app on an account without a plan. The app opens only when the SERVER says the account is on a plan: the
// profile row, whose paid columns only the stripe-webhook can write (migration 011 keeps the browser's hands off them), read
// through _syncPioneerFromProfile. A trial counts: Stripe takes the card at checkout and the webhook marks the account then.
// Nothing held on the device opens it (vi_pioneer, vi_founder, vi_plan, vi_user.pro): they are a mirror of the server, not a
// key. The answer lives in memory for this page only, so every visit asks again.
//   'unknown'      not asked yet, or no answer yet     → the wall says "Checking your plan"
//   'on'           the server says: on a plan          → the app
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
// stand in for the server's answer: window.__viPlanStub = 'on' | 'off' | 'unreachable' (tests/lib/vi.js sets 'on').
function _viPlanStub() {
  try {
    var h = location.hostname;
    if (location.protocol !== 'file:' && h !== 'localhost' && h !== '127.0.0.1' && h !== '[::1]') return null;
    var s = window.__viPlanStub; return (s === 'on' || s === 'off' || s === 'unreachable') ? s : null;
  } catch (e) { return null; }
}
// the server's row says on a plan: only stripe_apply (a completed checkout, a live or trialing subscription) or the owner sets these.
// Free access (migration 016) is a second answer from the server, vi_free_access, read with the profile (_syncPioneerFromProfile) and passed here as res.free.
function viRowOnPlan(row) { return !!row && (row.is_pioneer === true || row.is_founder === true); }
function viOnPlan() { return _viPlanState === 'on'; }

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
function viWallUp() { if (_viPlanStub() === 'on') return false; return viWallApplies() && _viPlanState !== 'on' && !_viWallBlocked(); }
function _viWallBlocked() {   // sign-in or the questions are on screen: they come first ("After the questions")
  return ['login-overlay', 'welcome-overlay'].some(function (id) { var el = document.getElementById(id); return !!(el && getComputedStyle(el).display !== 'none'); });
}

// what the profile read came back with (see _viProfileRead in auth/sync.js)
function viPlanAnswer(uid, res) {
  if (_viPlanStub()) return;
  var cur = _viPlanUid(); if (cur && uid && cur !== uid) return;                             // an answer about another account
  if (res && res.row) _viPlanState = (viRowOnPlan(res.row) || res.free === true) ? 'on' : 'off';   // res.free: on the server's free-access list (migration 016)
  else if (res && res.none) _viPlanState = res.free === true ? 'on' : 'off';                 // signed in, and the server holds no plan for this account
  else if (res && res.auth) { if (_viPlanState !== 'on') _viPlanState = 'signin'; }
  else if (_viPlanState !== 'on') _viPlanState = 'unreachable';                              // no answer: only a "no" from the server closes an open app
  _viPlanAt = Date.now();
  viPlanGate();
}
function viPlanReset() { _viQrStart = 0; _viQrRefused = ''; try { viQrTrialPaint(); } catch (e) {} if (_viPlanStub()) return; _viPlanState = 'unknown'; _viPlanAt = 0; viPlanGate(); }   // another person signed in on this page
function viPlanNoSession() {   // the app looked for a sign-in and supabase-js has none (or is not answering)
  if (_viPlanStub() || _viPlanState === 'on') return;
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
function viWhenOpen(fn) { if (!viWallApplies() || _viPlanState === 'on') { try { fn(); } catch (e) {} } else _viPlanQueue.push(fn); }

// show or hide the wall for the state. Safe to call at any time, from anywhere.
function viPlanGate() {
  var wall = document.getElementById('plan-wall'), root = document.documentElement; if (!wall) return;
  if (_viPlanStub() === 'on') _viPlanState = 'on';
  var need = viWallApplies() && _viPlanState !== 'on', show = need && !_viWallBlocked();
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
// The minimal card (owner, 28 Nov 2026: "reduce the amount of copy to a minimum as its to complex to scan"): the price now with the after-beta price struck
// through (viPriceHtml), one line (viPlanLine), 3 bullets (VI_PLAN_POINTS), one button, and the full terms behind "How billing works". The "works out at",
// "Save X%" and "Beta price until ..." lines are gone from the card: the struck price carries the later price, and the date is in #wall-keep.
// The same cards sit in the Back Vault-It modal; both are painted here, so they always show the same plans, names, prices and bullets.
var _viWallBill = 'year';
function viWallBilling(b) { _viWallBill = b === 'month' ? 'month' : 'year'; viWallPaint(); }
function _viWallCard(card) {
  var tier = card.getAttribute('data-tier-card'), key = tier === 'founder' ? 'founder' : tier + '_' + _viWallBill, P = VI_PLANS[key]; if (!P) return;
  var q = function (sel) { return card.querySelector(sel); };
  ['data-plan-name', 'data-plan-line', 'data-plan-terms', 'data-plan'].forEach(function (a) { var el = q('[' + a + ']'); if (el) el.setAttribute(a, key); });
  var when = q('[data-wall-when]'), pr = q('[data-wall-price]');
  if (when) when.textContent = P.billing === 'year' ? 'Yearly' : 'Monthly';
  if (pr) pr.innerHTML = viPriceHtml(key);   // constants only (money and units)
}

// ── "Checking your plan": days since the last visit and a streak of dots (owner, 1 Dec 2026). Calendar days from the local dates this device logged in
// vi_visit_days (written by checkStreak); counted in UTC from year, month and day so a clock change never moves a day.
function _viDayN(iso) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN; }
function _viDayIso(n) { var d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
function viVisitModel(days, todayIso) {
  var set = {}, T = _viDayN(todayIso), before = null;
  (days || []).forEach(function (d) { var n = _viDayN(d); if (!isNaN(n) && n <= T) { set[n] = 1; if (n < T && (before === null || n > before)) before = n; } });
  var n = set[T] ? T : T - 1, run = 0; while (set[n]) { run++; n--; }
  var WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], track = [];
  for (var i = 6; i >= 0; i--) { var k = T - i; track.push({ iso: _viDayIso(k), on: !!set[k], today: i === 0, label: i === 0 ? 'Today' : WD[new Date(k * 864e5).getUTCDay()] }); }
  return { run: run, last: before === null ? null : T - before, first: before === null, track: track, todayOn: !!set[T] };
}
function viWallVisit() {
  var card = document.getElementById('wall-streak-card'); if (!card) return;
  var days = []; try { days = JSON.parse(localStorage.getItem('vi_visit_days') || '[]'); } catch (e) {}
  var d = new Date(), pad = function (x) { return String(x).padStart(2, '0'); }, m = viVisitModel(days, d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()));
  card.hidden = m.first; if (m.first) return;
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  document.getElementById('wall-run').textContent = plural(m.run, 'day') + ' in a row';
  document.getElementById('wall-last').textContent = 'Last here ' + (m.last === 1 ? 'yesterday' : plural(m.last, 'day') + ' ago');
  var nudge = document.getElementById('wall-nudge'); if (nudge) { nudge.textContent = m.todayOn ? 'Open Vault-It tomorrow to make it ' + (m.run + 1) + '.' : ''; nudge.hidden = !m.todayOn; }
  var on = m.track.filter(function (t) { return t.on; }).length, tr = document.getElementById('wall-streak');
  tr.setAttribute('aria-label', 'Opened on ' + on + ' of the last 7 days');
  tr.innerHTML = m.track.map(function (t, i) {
    var seg = i < 6 ? '<i class="wall-seg' + (t.on && m.track[i + 1].on ? ' on' : '') + '"></i>' : '';
    return '<li>' + seg + '<i class="wall-dot' + (t.on ? ' on' : '') + (t.today ? ' today' : '') + '"></i><b' + (t.today ? ' class="now"' : '') + '>' + t.label + '</b></li>';
  }).join('');
}
function viWallPaint() {
  try { viWallVisit(); } catch (e) {}
  try { [].forEach.call(document.querySelectorAll('.wall-plans .wall-plan[data-tier-card]'), _viWallCard); } catch (e) {}   // the wall and the Back Vault-It modal
  try { [].forEach.call(document.querySelectorAll('.wall-bill-btn'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-bill') === _viWallBill ? 'true' : 'false'); }); } catch (e) {}
  try { viPricePaint(); } catch (e) {}   // names, prices, terms and buttons, all from VI_PLANS
  try {
    var lead = document.getElementById('wall-lead'), M = VI_PLANS.vaulter_month;
    if (lead && viBillingSurface() === 'play') { viPlayEnsure(); lead.textContent = viPlayLead(); }   // Android: Google Play's state only, no word about the web
    else if (lead) { var trial = (viPlanTrial('vaulter_month') && viPlanTrial('vaulter_year') && viPlanTrial('pioneer_month') && viPlanTrial('pioneer_year'));
      if (trial) lead.innerHTML = '<span class="wall-lead-title">Vaulter and Pioneer are <span class="vi-trial">free for ' + M.trialDays + ' days</span>.</span> Nothing is charged today. Cancel any time online before day ' + (M.trialDays + 1) + ' for no charge.';
      // some plans carry the 30-day trial and some charge at checkout (a device with vi_beta=false in the beta, 30 Nov 2026): the lead claims neither, each card says when you pay
      else if (['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].some(function (k) { return viPlanTrial(k); })) lead.textContent = 'Every plan opens the whole app. Each plan below says when you pay.';
      else lead.textContent = 'Every plan opens the whole app. You pay at checkout.'; }
    var keep = document.getElementById('wall-keep');
    var keepTxt = viBillingSurface() === 'play' ? '' : VI_BETA_OPEN ?   // Android: Google's prices, so no word about our beta prices
      'You keep your discounted first movers’ price forever while you stay subscribed. Beta prices are open until ' + VI_BETA_ENDS_ON + '.'
      : viBetaHonour() ? 'Your free trial started in the beta, so you get the beta prices, kept while you stay subscribed.' : '';
    if (keep) { keep.textContent = keepTxt; keep.style.display = keepTxt ? '' : 'none'; }
    var qn = document.getElementById('wall-qr-note'), qt = viQrWallNote();
    if (qn) { qn.textContent = qt; qn.hidden = !qt; }
    var who = document.getElementById('wall-who'), s = JSON.parse(localStorage.getItem('vi_session') || 'null');
    if (who) who.textContent = s && s.email ? 'Signed in as ' + s.email : '';
  } catch (e) {}
}
function viWallChoose(plan) {
  showUpgrade(plan);
  if (viBillingSurface() === 'play') return;
  _viWallSay('The checkout has opened in a new tab. When you have paid, come back here: your vault opens once the payment reaches us.');
}
async function viWallCheck(btn) {
  var label = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
  _viWallSay('');
  if (viBillingSurface() === 'play') {   // Android: a purchase play-verify has not answered yet is sent again; prices Google did not give are asked again
    var handled = false; try { handled = await viPlayRecheck(); } catch (e) {}
    if (!handled) { try { await viPlanCheck(); } catch (e) {} try { if (_viPlay.state === 'failed') await viPlayReload(); } catch (e) {} }
    if (btn) { btn.disabled = false; btn.textContent = label; }
    if (!handled && _viPlanState === 'off') _viWallSay('There is no plan on this account yet. If you have just bought one, give it a minute and check again.');
    else if (!handled && _viPlanState === 'unreachable') _viWallSay('Still no answer from the server. Check your connection and try again.');
    return;
  }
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
// ── The QR-only free trial (migration 017; owner, 28 Nov 2026: only people who arrive by the printed QR get 30 days with no card) ──
// vault-it.co/trial?c=<code> → the Worker → app/?trial=<code> → the pre-paint script keeps the code for this tab (sessionStorage vi_qr_trial)
// and cleans the address. The sign-in card says "30 days free, no card needed." and the sample is not loaded (a blank profile). After the
// sign-in, the profile read (_syncPioneerFromProfile) claims the trial once (vi_start_qr_trial) before it asks vi_free_access, so a granted
// trial opens the app straight into the welcome questions and the card wall never shows first. The server decides everything: a new account,
// no plan, a live code. The device keeps nothing that opens the app: vi_free (the mirror of vi_free_access, with k = 'trial') is for labels.
//   _viQrStart    the server's trial_started_at for this account (ms, 0 = none), in memory only: the beta price honour (viBetaHonour)
//   _viQrRefused  the server's reason when a claim was refused this page ('code', 'already', 'not_new'): one plain line on the wall
var _viQrStart = 0, _viQrRefused = '';
var VI_QR_CODE_RE = /^[A-Za-z0-9_-]{4,40}$/;   // as migration 017's check and the Worker's
function viQrTrialCode() { try { var c = sessionStorage.getItem('vi_qr_trial') || ''; return VI_QR_CODE_RE.test(c) ? c : ''; } catch (e) { return ''; } }
function viQrTrialDrop() { try { sessionStorage.removeItem('vi_qr_trial'); } catch (e) {} try { viQrTrialPaint(); } catch (e) {} }
// viQrDaysLeft: London calendar days from today to the end date (the day the server's ends_at falls on in London). Null for a bad date or clock.
// Hand-worked: ends 29 Dec 2026 10:00 UTC; on 17 Dec 09:00 UTC → 29 − 17 = 12; at the start, 29 Nov 10:00 UTC → 30; on 29 Dec 09:59 → 0.
function _viLondonDay(t) {
  try { var s = new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/London' }), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; } catch (e) { return NaN; }
}
function viQrDaysLeft(until, now) {
  var e = typeof until === 'string' ? Date.parse(until) : NaN; if (!isFinite(e) || !isFinite(now)) return null;
  var d = Math.round((_viLondonDay(e) - _viLondonDay(now)) / 864e5); return isFinite(d) ? Math.max(0, d) : null;
}
function viQrTrialText(n) { return n == null ? 'Free trial' : n === 0 ? 'Free trial: ends today' : 'Free trial: ' + n + (n === 1 ? ' day' : ' days') + ' left'; }
// the account's in-date trial, from the mirror of the server's answer (labels only): its end date, or null
function viQrTrialUntil() { try { var f = typeof _viFreeMirror === 'function' ? _viFreeMirror() : null; return f && f.k === 'trial' && f.until ? f.until : null; } catch (e) { return null; } }
function viQrWallNote() {
  if (_viQrRefused === 'not_new') return 'This free trial link is for new accounts.';
  if (_viQrRefused === 'code' || _viQrRefused === 'already') return 'This trial link has ended or was already used.';
  return _viQrStart ? 'Your free trial has ended. Your figures are kept.' : '';
}
// The welcome's first line (owner, 28 Nov 2026: a QR account is "only prompted to put in their credit card details at the end of the 30 days"; v0.96, found by QC):
// the normal line says the card is taken at checkout and first charged on day 31, which is untrue for a QR account (its day-31 wall charges at checkout, no Stripe trial).
// A QR account (the server's trial_started_at, viQrAccount) reads what really happens. Until the server has answered, the code this tab arrived with (viQrTrialCode)
// stands in; a refused or used-up code is dropped and the normal line returns. Display only: nothing is granted, priced or linked from this.
// Hand-worked: code remembered, no answer yet → QR line; answer "ok" → _viQrStart > 0, QR line; answer "code"/"not_new" → code dropped, _viQrStart 0 → normal line.
var VI_QR_WELCOME_SUB = 'Two quick screens, then your plan. 30 days free, no card needed. On day 31 you choose a plan; your figures are kept.';
function viQrWelcomePaint() {
  var el = document.getElementById('wz-offer-sub'); if (!el) return;
  if (el.getAttribute('data-std') === null) el.setAttribute('data-std', el.textContent);   // the normal line, kept from the page itself
  el.textContent = viBillingSurface() === 'play' ? 'Two quick screens, then your plan.' : (viQrAccount() || viQrTrialCode()) ? VI_QR_WELCOME_SUB : el.getAttribute('data-std');
}
// the sign-in card's banner and the small countdown on Overview (constants and a number only)
function viQrTrialPaint() {
  try { viQrWelcomePaint(); } catch (e) {}
  var b = document.getElementById('auth-qr-trial'); if (b) b.hidden = !viQrTrialCode();
  var o = document.getElementById('ov-qr-trial'), u = viQrTrialUntil();
  if (o) { o.textContent = u ? viQrTrialText(viQrDaysLeft(u, Date.now())) : ''; o.hidden = !u; }
}

// ── Back from Stripe ──
function _viPayPending() {   // the remembered return: { plan, t }, for half an hour
  try {
    if (viBillingSurface() === 'play') return null;   // the Android app has no web checkout to come back from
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
    if (_viPlanState === 'on' ? age > VI_PLAN_RECHECK_MS : (_viPlanState !== 'unknown' && age > 4000)) viPlanCheck();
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
  try { viQrTrialPaint(); } catch (e) {}
}
