// ══════════════════════════════════════════════════════════════
// BROKER PACK MODEL: the pure money sums behind the Broker pack (Pro). No DOM, no storage, inputs are never written to.
// bpmFigures(f) -> the figures; bpmScore(f, fig) -> a 0 to 100 score in six parts; bpmGaps(f, fig, score) -> what the lost points are.
// The score is Vault-It's own count of the member's figures. It is not a credit score, and its wording states facts only.
// Sums run in whole pence. Rounding never flatters: debt shares and months round up, progress and the average round down.
// Worked case (tests/test_broker_pack_model.js): £17,500 to go at £166.66 a month (1,000 / 6) = 105.004, so 106 months.
// ══════════════════════════════════════════════════════════════
var BPM_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var BPM_MAX_MONTHS = 600;   // past 50 years no month is named: the count still stands
function bpmNum(v) { v = (typeof v === 'number' || typeof v === 'string') ? +v : 0; return isFinite(v) ? v : 0; }
function bpmPence(v) { return Math.round(bpmNum(v) * 100) || 0; }
function bpmPos(v) { return Math.max(0, bpmPence(v)); }
function bpmUp1(x) { return Math.ceil(x * 10 - 1e-7) / 10 || 0; }
function bpmDown1(x) { return Math.floor(x * 10 + 1e-7) / 10 || 0; }
function bpmGbp(p) {   // whole pence in; whole pounds as £1,234, anything else with its pence so a sentence always adds up
  var a = Math.abs(p), s = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, ','), c = a % 100;
  return (p < 0 ? '-' : '') + '\xA3' + s + (c ? '.' + (c < 10 ? '0' : '') + c : '');
}
function bpmMonthKey(s) {   // 'dd/mm/yyyy' (how deposits are logged) -> 'yyyy-mm'; null for anything that is not a real date
  var x = String(s == null ? '' : s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!x) return null;
  var d = +x[1], m = +x[2], y = +x[3];
  return (m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate()) ? y + '-' + (m < 10 ? '0' : '') + m : null;
}
function bpmFigures(f) {
  f = f || {};
  var inP = bpmPos(f.totalIn), outP = bpmPos(f.spendOut), saveP = bpmPos(f.totalSave), priceP = bpmPos(f.price), savedP = bpmPos(f.saved);
  var payP = 0, debtP = 0;
  (Array.isArray(f.debts) ? f.debts : []).forEach(function (d) { var b = d ? bpmPos(d.balance) : 0; if (b > 0) { debtP += b; payP += bpmPos(d.min); } });
  var pct = bpmNum(f.pct) > 0 ? bpmNum(f.pct) : 20;   // the same 20% default and £1 floor as depositTarget(); no price means no target
  var goalP = priceP > 0 ? Math.max(100, Math.round(priceP * pct / 100)) : 0, gapP = Math.max(0, goalP - savedP);
  var now = (Object.prototype.toString.call(f.today) === '[object Date]' && !isNaN(f.today.getTime())) ? f.today : new Date();
  var at = now.getFullYear() * 12 + now.getMonth(), history = [], byKey = {}, i;
  for (i = 5; i >= 0; i--) {
    var y = Math.floor((at - i) / 12), m = (at - i) % 12, h = { key: y + '-' + (m < 9 ? '0' : '') + (m + 1), label: BPM_MONTHS[m] + ' ' + y, total: 0 };
    history.push(h); byKey[h.key] = h;
  }
  (Array.isArray(f.deposits) ? f.deposits : []).forEach(function (d) { var k = d ? bpmMonthKey(d.date) : null; if (k && byKey[k]) byKey[k].total += bpmPence(d.amount); });
  var sumP = 0, monthsSaved = 0;
  history.forEach(function (h) { sumP += h.total; if (h.total > 0) monthsSaved++; h.total = h.total / 100; });
  var avgP = Math.max(0, Math.floor(sumP / 6));
  var months = !goalP ? null : gapP === 0 ? 0 : avgP > 0 ? Math.ceil(gapP / avgP) : null, end = at + (months || 0);
  var r = f.ready && f.ready.ok ? f.ready : null;
  return {
    debtPayments: payP / 100, totalDebt: debtP / 100,
    payShare: inP > 0 ? bpmUp1(payP * 100 / inP) : null, debtToIncome: inP > 0 ? bpmUp1(debtP * 100 / (inP * 12)) : null,
    surplus: (inP - outP) / 100, unassigned: (inP - outP - saveP) / 100,
    goal: goalP / 100, gap: gapP / 100, progress: goalP > 0 ? Math.min(100, Math.floor(savedP * 100 / goalP + 1e-9)) : null,
    ltvNow: r && isFinite(r.ltvNow) ? r.ltvNow : null, ltvGoal: r && isFinite(r.ltvGoal) ? r.ltvGoal : null,
    history: history, monthsSaved: monthsSaved, avgSaved: avgP / 100, monthsToGoal: months,
    goalMonthLabel: months > 0 && months <= BPM_MAX_MONTHS ? BPM_MONTHS[end % 12] + ' ' + Math.floor(end / 12) : null   // null once the target is met
  };
}
function bpmParts(f, fig) {   // each part with its reason (why) and what is missing (gap)
  f = f || {};
  var inP = bpmPos(f.totalIn), outP = bpmPos(f.spendOut), cashP = bpmPos(f.cash), savedP = bpmPos(f.saved);
  var goalP = bpmPence(fig.goal), gapP = bpmPence(fig.gap), payP = bpmPence(fig.debtPayments), leftP = bpmPence(fig.surplus), parts = [];
  function add(key, sec, label, pts, max, why, gap) { parts.push({ key: key, sec: sec, label: label, pts: pts, max: max, why: why, gap: gap }); }
  // deposit: 30 points in proportion to progress, whole points only
  var none = 'House price is not entered, so there is no deposit target to measure against.';
  var dep = 'Deposit saved is ' + bpmGbp(savedP) + ' of a ' + bpmGbp(goalP) + ' target';
  add('deposit', 'deposit', 'Deposit progress', goalP ? Math.min(30, Math.floor(savedP * 30 / goalP + 1e-9)) : 0, 30, goalP ? dep + ' (' + fig.progress + '%).' : none, goalP ? dep + ': ' + bpmGbp(gapP) + ' to go.' : none);
  // debt payments: the displayed share (rounded up) sets the step, so the points always agree with the figure shown
  var s = fig.payShare, why, gap, step;
  if (s === null) { why = gap = 'Monthly income is not entered, so debt payments as a share of income cannot be worked out.'; }
  else {
    step = s > 30 ? 30 : s > 20 ? 20 : s > 10 ? 10 : 0;
    var pay = 'Debt payments are ' + bpmGbp(payP) + ' a month, ' + s + '% of income';
    why = payP ? pay + '.' : fig.totalDebt > 0 ? 'No monthly payment is entered against ' + bpmGbp(bpmPence(fig.totalDebt)) + ' of debt.' : 'No debts are entered, so debt payments are \xA30 a month.';
    gap = step ? pay + ': the next score step is ' + step + '%, which is ' + bpmGbp(Math.floor(inP * step / 100 + 1e-9)) + ' a month.' : pay + ': full points are counted with no debt payments.';
  }
  if (s !== null && !payP && fig.totalDebt > 0) gap = why;
  add('payments', 'debts', 'Debt payments', s === null ? 0 : payP === 0 ? (fig.totalDebt > 0 ? 0 : 20) : s <= 10 ? 16 : s <= 20 ? 10 : s <= 30 ? 5 : 0, 20, why, gap);
  // left after spending
  var share = inP > 0 ? leftP * 100 / inP : 0, lp = inP > 0 && outP > 0 && leftP > 0 ? (share >= 20 - 1e-9 ? 15 : share >= 10 - 1e-9 ? 10 : 5) : 0;
  if (!inP) why = gap = 'Monthly income is not entered, so money left after spending cannot be worked out.';
  else if (!outP) why = gap = 'No monthly spending is entered, so money left after spending cannot be worked out.';
  else if (leftP <= 0) {
    why = leftP < 0 ? 'Spending is ' + bpmGbp(-leftP) + ' a month more than income.' : 'Spending equals income, so \xA30 a month is left.';
    gap = why.slice(0, -1) + ': the next score step is anything above \xA30 left.';
  } else {
    var left = 'Money left after spending is ' + bpmGbp(leftP) + ' a month, ' + bpmDown1(share) + '% of income'; step = lp === 10 ? 20 : 10;
    why = left + '.';
    gap = left + ': the next score step is ' + step + '%, which is ' + bpmGbp(Math.ceil(inP * step / 100 - 1e-9)) + ' a month.';
  }
  add('left', 'spending', 'Money left after spending', lp, 15, why, gap);
  // rainy-day cash: may include the deposit money itself, so it is called cash and savings held
  var held = 'Cash and savings held are ' + bpmGbp(cashP), three = 3 * outP;
  if (f.cashEntered === false) { why = 'No cash or savings accounts are entered in Assets, so cash held cannot be compared.'; add('cash', 'deposit', 'Rainy-day cash', 0, 10, why, why); }
  else add('cash', 'deposit', 'Rainy-day cash', outP > 0 && cashP >= three ? 10 : cashP >= 100000 ? 5 : 0, 10,
    held + (outP ? ', and 3 months of spending is ' + bpmGbp(three) + '.' : ', and no monthly spending is entered to compare.'),
    outP ? held + ' against ' + bpmGbp(three) + ' for 3 months of spending: ' + bpmGbp(Math.max(0, three - cashP)) + ' to go.' : held + ', and no monthly spending is entered, so 3 months of spending cannot be worked out.');
  // saving history
  var ms = fig.monthsSaved, log = 'Deposit savings are logged in ' + ms + ' of the last 6 calendar months';
  add('history', 'deposit', 'Saving history', Math.min(15, Math.round(ms * 2.5)), 15, log + (fig.avgSaved > 0 ? ', ' + bpmGbp(bpmPence(fig.avgSaved)) + ' a month on average.' : '.'),
    log + ': ' + (6 - ms) + (6 - ms === 1 ? ' month has' : ' months have') + ' no net saving.');
  // figures filled in
  var yes = [], no = [], fp = 0;
  [['monthly income', inP, 4], ['monthly spending', outP, 3], ['house price', bpmPos(f.price), 3]].forEach(function (x) { if (x[1] > 0) { fp += x[2]; yes.push(x[0]); } else no.push(x[0] + ' (' + x[2] + ' points)'); });
  gap = 'Not entered: ' + no.join(', ') + '.';
  add('filled', 'income', 'Figures filled in', fp, 10, no.length ? (yes.length ? 'Entered: ' + yes.join(', ') + '. ' : '') + gap : 'Monthly income and spending are entered, and a house price is set.', gap);
  return parts;
}
function bpmScore(f, fig) {
  var parts = bpmParts(f, fig).map(function (p) { return { key: p.key, sec: p.sec, label: p.label, pts: p.pts, max: p.max, why: p.why }; });
  return { score: parts.reduce(function (a, p) { return a + p.pts; }, 0), parts: parts };
}
function bpmGaps(f, fig, score) {   // most points lost first; ties keep the order of the parts
  var text = {}; bpmParts(f, fig).forEach(function (p) { text[p.key] = p.gap; });
  return score.parts.filter(function (p) { return p.pts < p.max; }).map(function (p, i) { return { key: p.key, sec: p.sec, text: text[p.key], lost: p.max - p.pts, i: i }; })
    .sort(function (a, b) { return b.lost - a.lost || a.i - b.i; }).map(function (g) { return { key: g.key, sec: g.sec, text: g.text, lost: g.lost }; });
}
