// ═══════════════════════════════════════════════════════════════
// WEEKLY COLLECTIBLE: v0.98 Pro (owner, 30 Nov 2026). Last week as a trading card. Cards are for fun and have no money value.
// Queue (docs/QUEUE.md): "Weekly Collectible: a weekly insights card branded as a trading card, rarity from how close the week was to
//  plan, no money value (owner, 30 Nov 2026, brief in docs/plans/2026-11-30-v097-pro-features.md)."
// Owner, 6 Dec 2026: rarity "Both, fall back": spending vs plan when an uploaded statement (Plan vs actual, vi_pva1) covers last week;
//  otherwise last week's deposit saving vs the House plan (monthly x 12 / 52). The card says which it used.
// Pure helpers first (no DOM, no storage, nothing random, nothing saved); the card itself is below the END OF PURE HELPERS line.
//
// Weeks: Monday 00:00 to Sunday 23:59:59, the user's local time. "Last week" is the most recent complete week before the week that
//  holds today. Days are built from calendar fields (new Date(y, m, d - k)), never by adding 24 hour blocks, so a clock change does
//  not move a boundary.
//  wcWeekStart(date)  -> Date: Monday 00:00 of the week holding date (null if not a date).
//  wcLastWeek(today)  -> {start: Monday 00:00, end: Sunday 00:00 (the Sunday counts, inclusive), key: 'YYYY-MM-DD' of the Monday,
//                         label: '30 Nov to 6 Dec 2026' ('28 Dec 2026 to 3 Jan 2027' across a year)} or null.
//  wcWeeks(today, n)  -> the last n complete weeks, newest first (wcWeeks(t, 1)[0] is wcLastWeek(t)).
//  wcDate(s)          -> local midnight Date from 'dd/mm/yyyy' (state.deposits, en-GB) or 'yyyy-mm-dd' (statement rows); null if
//                         unreadable or impossible (31/02/2026).
//
// wcWeekFigures(week, inp) -> {source, pct, rarity, biggest, spentP, planP, depositP, depositPlanP[, reason]}
//  inp = {deposits: state.deposits, monthly: state.monthly, expenses: ovState.expenses (Budget planned lines {name, amount a month}),
//         stmt: the parsed vi_pva1 object or null, catOf(line) -> category key, catName(key) -> name, isSaving(key) -> bool}.
//  All money is whole pence, compared as integers; never === on pounds. Weekly plan = monthly x 12 / 52, rounded half up once.
//  1 'statement' when the statement covers the whole week: both the Monday's month and the Sunday's month are in stmt.months
//    (a month counts as uploaded if it is there; a statement that stops part way through a month is not detected).
//    Plan = the Budget's planned lines that are not a saving category, summed, x 12 / 52. Spent = money out (p < 0) dated Monday to
//    Sunday, not 'in' or 'skip', not a saving category; unsorted ('' or missing) counts in the total but is never the biggest category.
//    Legendary if spent <= plan; Rare if spent x 100 <= plan x 110 (exactly 110% is Rare); else Common. Plan 0: go to 2.
//    biggest = the category with the most spent that week (ties by name), fromPlan false; null if none.
//  2 'deposit' when the House plan has a monthly saving above 0: plan = monthly x 12 / 52; saved = the week's state.deposits,
//    leaving out balance updates (adj: 1 or the note 'Balance update from your provider'); a withdrawal (negative amount) counts
//    against it. Legendary if saved >= plan; Rare if saved x 100 >= plan x 90 (exactly 90% is Rare); else Common.
//    biggest = the largest planned spending category in the Budget (ties by name), fromPlan true; null if none.
//  3 otherwise source null, reason 'no-plan' (reason 'no-week' if the week is unreadable).
//  pct = the share of plan rounded to the nearest whole percent, except it never rounds across a rarity line (a Common deposit
//    week at 89.9% shows 89, a Rare one at 99.99% shows 99; a Common spending week at 110.3% shows 111, a Rare one at 100.003% 101),
//    so the share on the card always agrees with its rarity. These lines are display rules for a card with no money value.
//  depositP and depositPlanP are always filled (depositPlanP 0 with no monthly saving); spentP and planP only on the statement path.
// Worked cases (tests/test_v098_weekly_collectible.js): £400 a month -> 400 x 12 / 52 = £92.3077 -> 9231p a week. £100 saved ->
//  10000 / 9231 = 108% Legendary; £85 -> 92% Rare (850,000 >= 830,790); £83 -> Common (830,000 < 830,790), shows 89.
//  Planned spending £1,300 a month -> 30000p a week; spent £280 -> 93% Legendary; £330 -> exactly 110% Rare; £331 -> Common, 111.
// ═══════════════════════════════════════════════════════════════
var WC_ADJ_NOTE = 'Balance update from your provider';
var WC_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function wcPad(n) { return (n < 10 ? '0' : '') + n; }
function wcYmd(d) { return d.getFullYear() + '-' + wcPad(d.getMonth() + 1) + '-' + wcPad(d.getDate()); }
function wcIsDate(d) { return Object.prototype.toString.call(d) === '[object Date]' && !isNaN(d.getTime()); }   // not instanceof: works across frames
function wcDay(d, k) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (k || 0)); }   // local midnight, k days on
function wcWeekStart(date) {
  if (!wcIsDate(date)) return null;
  var d = new Date(date.getTime());
  return wcDay(d, -((d.getDay() + 6) % 7));   // getDay: 0 Sunday ... 6 Saturday; Monday is 0 days back, Sunday 6
}
function wcWeekOf(mon) {   // mon = a Monday at local midnight
  var sun = wcDay(mon, 6), a = mon.getDate() + ' ' + WC_MON[mon.getMonth()], b = sun.getDate() + ' ' + WC_MON[sun.getMonth()];
  return {
    start: mon, end: sun, key: wcYmd(mon),
    label: mon.getFullYear() === sun.getFullYear() ? a + ' to ' + b + ' ' + sun.getFullYear() : a + ' ' + mon.getFullYear() + ' to ' + b + ' ' + sun.getFullYear()
  };
}
function wcLastWeek(today) { var s = wcWeekStart(today); return s ? wcWeekOf(wcDay(s, -7)) : null; }
function wcWeeks(today, n) {
  var s = wcWeekStart(today), c = Math.floor(+n), out = [];
  if (!s || !(c > 0)) return out;
  for (var k = 1; k <= c; k++) out.push(wcWeekOf(wcDay(s, -7 * k)));
  return out;
}
function wcDate(s) {
  if (typeof s !== 'string') return null;
  var t = s.trim(), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t), y, mo, d;
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else return null;
  var r = new Date(y, mo - 1, d);
  return r.getFullYear() === y && r.getMonth() === mo - 1 && r.getDate() === d ? r : null;   // rejects 31/02 and month 13
}
function wcNum(x) { var n = typeof x === 'number' ? x : parseFloat(x); return isFinite(n) ? n : NaN; }
function wcPence(pounds) { return Math.round(pounds * 100) + 0; }   // half up to the penny, once; + 0 turns -0 into 0
// the key with the largest total (> 0), ties by name; null if none
function wcBiggest(tot, name) {
  var best = null, bn = '';
  Object.keys(tot).forEach(function (k) {
    if (!(tot[k] > 0)) return;
    var n = String(name(k) || k);
    if (best === null || tot[k] > tot[best] || (tot[k] === tot[best] && n < bn)) { best = k; bn = n; }
  });
  return best === null ? null : bn;
}
function wcWeekFigures(week, inp) {
  inp = inp || {};
  var catOf = typeof inp.catOf === 'function' ? inp.catOf : function (e) { return (e && e.cat) || 'other'; };
  var catName = typeof inp.catName === 'function' ? inp.catName : function (k) { return k; };
  var isSaving = typeof inp.isSaving === 'function' ? inp.isSaving : function () { return false; };
  var mon = week && wcIsDate(week.start) ? wcDay(week.start) : null;
  var monthly = wcNum(inp.monthly); monthly = monthly > 0 ? monthly : 0;
  var depositPlanP = monthly > 0 ? wcPence(monthly * 12 / 52) : 0;
  var out = { source: null, pct: null, rarity: null, biggest: null, spentP: null, planP: null, depositP: 0, depositPlanP: depositPlanP };
  if (!mon) { out.reason = 'no-week'; return out; }
  var next = wcDay(mon, 7), sun = wcDay(mon, 6), k0 = wcYmd(mon), k1 = wcYmd(sun);
  // what went towards the deposit this week, summed in pounds and rounded once
  var dep = 0;
  (Array.isArray(inp.deposits) ? inp.deposits : []).forEach(function (x) {
    if (!x || typeof x !== 'object' || x.adj || x.note === WC_ADJ_NOTE) return;
    var dt = wcDate(x.date), a = wcNum(x.amount);
    if (!dt || isNaN(a) || dt < mon || dt >= next) return;
    dep += a;
  });
  out.depositP = wcPence(dep);
  // the Budget's planned spending lines (not saving), a month in pounds, by category
  var planM = 0, planCat = {};
  (Array.isArray(inp.expenses) ? inp.expenses : []).forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var a = wcNum(e.amount), c = catOf(e);
    if (!(a > 0) || isSaving(c)) return;
    planM += a; planCat[c] = (planCat[c] || 0) + a;
  });
  var planP = wcPence(planM * 12 / 52);
  var ms = inp.stmt && typeof inp.stmt === 'object' && inp.stmt.months && typeof inp.stmt.months === 'object' && !Array.isArray(inp.stmt.months) ? inp.stmt.months : null;
  var m0 = k0.slice(0, 7), m1 = k1.slice(0, 7);
  if (ms && Array.isArray(ms[m0]) && Array.isArray(ms[m1]) && planP > 0) {
    var spent = 0, byCat = {}, rows = m0 === m1 ? ms[m0] : ms[m0].concat(ms[m1]);
    rows.forEach(function (x) {
      if (!x || typeof x !== 'object' || typeof x.d !== 'string' || x.d < k0 || x.d > k1) return;
      var p = wcNum(x.p); if (isNaN(p)) return;
      p = Math.round(p);   // stored as whole pence already
      var c = x.c == null ? '' : String(x.c);
      if (!(p < 0) || c === 'in' || c === 'skip' || (c && isSaving(c))) return;
      spent -= p;
      if (c) byCat[c] = (byCat[c] || 0) - p;
    });
    var sr = spent <= planP ? 'legendary' : spent * 100 <= planP * 110 ? 'rare' : 'common';
    var sp = Math.round(spent * 100 / planP) + 0;
    if (sr !== 'legendary' && sp <= 100) sp = 101;
    if (sr === 'common' && sp <= 110) sp = 111;
    var sb = wcBiggest(byCat, catName);
    out.source = 'statement'; out.pct = sp; out.rarity = sr; out.spentP = spent; out.planP = planP;
    out.biggest = sb === null ? null : { name: sb, fromPlan: false };
    return out;
  }
  if (depositPlanP > 0) {
    var a = out.depositP, dr = a >= depositPlanP ? 'legendary' : a * 100 >= depositPlanP * 90 ? 'rare' : 'common';
    var dp = Math.round(a * 100 / depositPlanP) + 0;
    if (dr !== 'legendary' && dp >= 100) dp = 99;
    if (dr === 'common' && dp >= 90) dp = 89;
    var pb = wcBiggest(planCat, catName);
    out.source = 'deposit'; out.pct = dp; out.rarity = dr;
    out.biggest = pb === null ? null : { name: pb, fromPlan: true };
    return out;
  }
  out.reason = 'no-plan';
  return out;
}
// WEEKLY COLLECTIBLE: END OF PURE HELPERS
// Part 2 (the Overview card) goes below this line.
// ── The card (Overview). Pro: a Vaulter sees "Part of Pioneer." Worked out from the figures each time: nothing is stored, nothing is random. ──
var WC_RAR = { legendary: 'Legendary', rare: 'Rare', common: 'Common' }, WC_ART = { legendary: 'vi-crown', rare: 'vi-sparkle', common: 'vi-brick' }, _wcSel = 0;
function wcInputs() {
  var stmt = null; try { stmt = JSON.parse(localStorage.getItem('vi_pva1') || 'null'); } catch (e) {}   // Plan vs actual's statement list, read only
  var find = function (k) { try { return bdFind('exp', k) || {}; } catch (e) { return {}; } };
  return { deposits: (typeof state !== 'undefined' && state && state.deposits) || [], monthly: (typeof state !== 'undefined' && state && +state.monthly) || 0,
    expenses: (typeof ovState !== 'undefined' && ovState.expenses) || [], stmt: stmt && typeof stmt === 'object' ? stmt : null,
    catOf: function (it) { try { return bdCatOf('exp', it); } catch (e) { return ''; } },
    catName: function (k) { return find(k).n || k; },
    isSaving: function (k) { var c = find(k); return typeof cfIsSaving === 'function' && cfIsSaving(c.t); } };
}
function wcPctTxt(p) { return p == null ? '' : p + '% of plan'; }
function wcGbp(p) { return typeof hbMoneyP === 'function' ? hbMoneyP((+p || 0) / 100) : '£' + ((+p || 0) / 100).toFixed(2); }
function wcCardHtml(w, f) {
  var depPct = f.depositPlanP > 0 ? Math.round(f.depositP * 100 / f.depositPlanP) : null, li = [];
  if (f.source === 'statement') li.push('<li><span>Spending</span><b>' + wcPctTxt(f.pct) + '</b></li>');
  li.push('<li><span>Deposit saving</span><b>' + (f.source === 'deposit' ? wcPctTxt(f.pct) : depPct != null ? wcPctTxt(depPct) : 'No plan set') + '</b></li>');
  if (f.biggest) li.push('<li><span>' + (f.biggest.fromPlan ? 'Biggest planned category' : 'Biggest category') + '</span><b>' + cfEsc(f.biggest.name) + '</b></li>');
  return '<div class="wc" data-rarity="' + f.rarity + '" role="img" aria-label="' + WC_RAR[f.rarity] + ' card for the week ' + cfEsc(w.label) + '"><div class="wc-face">'
    + '<div class="wc-top"><span class="wc-name">Your week</span><span class="wc-rar">' + WC_RAR[f.rarity] + '</span></div>'
    + '<div class="wc-art"><svg class="vi-ic" aria-hidden="true"><use href="#' + WC_ART[f.rarity] + '"/></svg></div>'
    + '<div class="wc-week">' + cfEsc(w.label) + '</div>'
    + '<ul class="wc-stats">' + li.join('') + '</ul>'
    + '<div class="wc-src">' + (f.source === 'statement' ? 'From your statement' : 'From your deposit saving') + '</div>'
    + '</div></div>';
}
function wcPick(i) { _wcSel = +i || 0; wcRender(); }
function wcRender() {
  var el = document.getElementById('wc-card'); if (!el) return;
  var gate = document.getElementById('wc-gate'), body = document.getElementById('wc-body'); if (!gate || !body) return;
  var locked = false; try { locked = typeof viPro === 'function' && !viPro() && typeof viPaid === 'function' && viPaid(); } catch (e) {}   // the same Pro check as the Broker pack
  gate.style.display = locked ? '' : 'none'; body.style.display = locked ? 'none' : '';
  if (locked) { body.innerHTML = ''; return; }
  var inp = wcInputs(), weeks = wcWeeks(new Date(), 8), figs = weeks.map(function (w) { return wcWeekFigures(w, inp); });
  if (_wcSel >= weeks.length) _wcSel = 0;
  var w = weeks[_wcSel], f = figs[_wcSel], h = '';
  if (!w || !f || !f.source) {
    h = '<p class="wc-p">No collectible yet. Set a monthly saving amount in Your house plan on the House Builder tab' + (typeof pvaLoad === 'function' ? ', or upload a statement in Plan vs actual,' : '') + ' and each week gets a collectible.</p>';
  } else {
    var det = [];
    if (f.source === 'statement') det.push('You spent ' + wcGbp(f.spentP) + ' against a plan of ' + wcGbp(f.planP) + ' for the week.');
    if (f.depositP < 0) det.push('Your deposit went down by ' + wcGbp(-f.depositP) + ' that week' + (f.depositPlanP > 0 ? ', against a plan of ' + wcGbp(f.depositPlanP) + ' a week.' : '.'));
    else if (f.depositPlanP > 0) det.push('You put ' + wcGbp(f.depositP) + ' towards your deposit, against ' + wcGbp(f.depositPlanP) + ' a week in your plan.');
    else if (f.depositP) det.push('You put ' + wcGbp(f.depositP) + ' towards your deposit.');
    h = '<div class="wc-wrap">' + wcCardHtml(w, f) + '<div class="wc-side">'
      + '<p class="wc-p">' + det.join(' ') + '</p>'
      + '<div class="wc-sub">How rarity works</div>'
      + '<p class="wc-p">' + (f.source === 'statement'
        ? 'From your statement: your plan is your Budget planned spending (savings left out) x 12 / 52. Legendary when your spending that week is at or under it, Rare when it is up to 10% over, Common when it is more. This assumes your statement covers the whole week. Biggest category is where you spent most that week, leaving out anything you have not sorted.'
        : 'From your deposit saving: Legendary when you save at least your plan for the week (your monthly plan x 12 / 52), Rare when you save at least 90% of it, Common when it is less. Balance updates from your provider are not counted, and a withdrawal counts against the week.') + ' Common is the standard card. It is not a judgement on your week.' + '</p>';
  }
  var hist = weeks.map(function (wk, i) { var r = figs[i] && figs[i].rarity, d = wk.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return '<li><button type="button" class="wc-chip"' + (r ? ' data-rarity="' + r + '"' : '') + ' aria-pressed="' + (i === _wcSel) + '" onclick="wcPick(' + i + ')" aria-label="Week of ' + d + (r ? ', ' + WC_RAR[r] : ', nothing to show') + '"><span>' + d + '</span><b>' + (r ? WC_RAR[r] : 'None') + '</b></button></li>'; }).join('');
  if (w && f && f.source) h += '<div class="wc-sub">Your recent weeks</div><ul class="wc-hist">' + hist + '</ul></div></div>';
  h += '<p class="wc-fine">Worked out from your own figures. Cards have no money value.</p><p class="wc-fine">Not regulated by the FCA. Not financial advice.</p>';
  body.innerHTML = h;
}
if (typeof updateUI === 'function') (function () { var _u = updateUI; updateUI = function () { _u.apply(this, arguments); try { wcRender(); } catch (e) { console.error('[Vault-It] wcRender', e); } }; })();
// a plan change (viBizGate) and opening Overview repaint the card too, as the Broker pack card does
if (typeof viBizGate === 'function') (function () { var _g = viBizGate; viBizGate = function () { var r = _g.apply(this, arguments); try { wcRender(); } catch (e) {} return r; }; })();
if (typeof showTab === 'function') (function () { var _s = showTab; showTab = function (id) { var r = _s.apply(this, arguments); if (id === 'overview') try { wcRender(); } catch (e) {} return r; }; })();
