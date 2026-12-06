// v0.98 Pro: Weekly Collectible (owner, 30 Nov 2026): "Add a weekly insights report "Collectible" and branded as a trading card with
// perceived value". Brief: "Your week on a card. Every Monday you get a collectible card of last week: what you spent against your plan,
// your biggest category and what went towards your deposit. The closer you stay to plan, the rarer the card. Cards are for fun and have
// no money value." Owner, 6 Dec 2026: rarity "Both, fall back": spending vs plan when an uploaded statement (Plan vs actual, vi_pva1)
// covers last week; otherwise last week's deposit saving vs the House plan (monthly x 12 / 52). The card says which it used.
//
// Part 1 (node only, runs first): the pure helpers in src/app/overview/weekly-collectible.js (everything above the line
// "// WEEKLY COLLECTIBLE: END OF PURE HELPERS"), loaded in an empty vm: no DOM, no storage, no randomness.
// Part 2 (Playwright, the Overview card) is added with the UI.
//
// Conventions the golden figures use (same as the file's header):
//  - Weeks run Monday 00:00 to Sunday 23:59:59 local time. "Last week" is the most recent complete week before the week holding today.
//    Weeks are built from calendar fields (new Date(y, m, d - k)), so a clock change does not shift a boundary. TZ is set to
//    Europe/London below so the clock-change cases really cross one.
//  - Everything is whole pence, compared as integers. Weekly plan = monthly x 12 / 52, rounded half up to the penny once.
//  - Statement (spending, lower is better): Legendary if spent <= plan, Rare if spent <= plan x 1.10, else Common. Compared as
//    spent x 100 <= plan x 110, so exactly 110% is Rare (inclusive).
//  - Deposit (saving, higher is better): Legendary if saved >= plan, Rare if saved >= plan x 0.90, else Common. Compared as
//    saved x 100 >= plan x 90, so exactly 90% is Rare (inclusive).
//  - pct = the share rounded to the nearest whole percent, except it never rounds across a rarity line: a Common deposit week at
//    89.9% shows 89, not 90; a Common spending week at 110.3% shows 111, not 110; a Rare week at 99.99% saved shows 99. So the share on
//    the card always agrees with its rarity.
//
// Golden figures, worked by hand:
//  W  Week boundaries. Sunday 6 Dec 2026 23:59 is in the week of Monday 30 Nov; Monday 7 Dec 00:00 starts the week of 7 Dec.
//     From Wednesday 9 Dec 2026 the last complete week is Mon 30 Nov to Sun 6 Dec 2026 (key 2026-11-30, "30 Nov to 6 Dec 2026").
//     From Monday 7 Dec 00:00 it is the same week; from Sunday 6 Dec 23:59 it is Mon 23 Nov to Sun 29 Nov.
//     Clocks go back on Sun 25 Oct 2026: the week of Mon 19 Oct still ends Sun 25 Oct and the next starts Mon 26 Oct at 00:00.
//     Year end: from Wed 6 Jan 2027 the last week is Mon 28 Dec 2026 to Sun 3 Jan 2027 ("28 Dec 2026 to 3 Jan 2027").
//     wcWeeks(Wed 9 Dec 2026, 8), newest first: 30 Nov, 23 Nov, 16 Nov, 9 Nov, 2 Nov, 26 Oct, 19 Oct, 12 Oct.
//  D  Deposit fallback, House plan £400 a month: 400 x 12 / 52 = £92.307692... = 9230.77p, rounded once: 9231p a week.
//     Week Mon 30 Nov to Sun 6 Dec 2026. Deposits in the week:
//       £100 = 10000p: 10000 / 9231 = 108.33% -> 108, 10000 >= 9231: Legendary.
//       £85  =  8500p:  92.08% -> 92; 8500 < 9231; 8500 x 100 = 850,000 >= 9231 x 90 = 830,790: Rare.
//       £83  =  8300p:  89.915% would round to 90, but 830,000 < 830,790: Common, and the card shows 89 (never across the line).
//       £83.08 = 8308p: 830,800 >= 830,790: Rare, 90.0013% -> 90.   £83.07 = 8307p: 830,700 < 830,790: Common, shows 89.
//       £92.31 = 9231p exactly: Legendary 100.   £92.30 = 9230p: Rare; 99.989% would round to 100, shows 99.
//       £50  =  5000p:  54.17% -> 54, Common.
//     Not counted: a "Balance update from your provider" adjustment (adj: 1) of £5,000 in the week; the same note without the adj flag;
//     a deposit on Sun 29 Nov (week before) and on Mon 7 Dec (week after); an unreadable date or amount.
//     Counted: a withdrawal of -£20 in the week: £100 - £20 = £80 = 8000p, 86.67% -> 87, Common.
//     Biggest category on the fallback: the largest planned spending line in the Budget, Rent (housing) £900, fromPlan true.
//  S  Statement path. Budget plan: Rent £900 (housing), Groceries £300, Transport £100, Lifetime ISA £200 (a saving category, left out).
//     Planned spending £1,300 a month: 1300 x 12 / 52 = £300 = 30000p a week.
//     Week Mon 30 Nov to Sun 6 Dec 2026, statement months 2026-11 and 2026-12. Rows counted as spending:
//       30 Nov groceries -£120, 2 Dec transport -£60, 5 Dec unsorted ('') -£40, 6 Dec dining -£60 (not in the plan): £280 = 28000p.
//     Rows left out: 1 Dec salary +£2,000 ('in'); 1 Dec refund -£10 marked 'in'; 3 Dec transfer -£500 ('skip'); 4 Dec Lifetime ISA
//       -£200 (saving); 29 Nov groceries -£99 (the Sunday before); 7 Dec groceries -£99 (the Monday after).
//     £280: 28000 / 30000 = 93.33% -> 93, 28000 <= 30000: Legendary. Biggest: Groceries (£120), not from the plan.
//     Add dining £50 -> £330 = 33000p: 33000 x 100 = 3,300,000 <= 30000 x 110 = 3,300,000: Rare (inclusive), 110.
//     Add dining £51 -> £331 = 33100p: 3,310,000 > 3,300,000: Common; 110.33% would round to 110, shows 111.
//     Tie: groceries £120 and dining £120 -> Dining (ties by name).
//     Month boundary: with only 2026-12 uploaded the week (which starts 30 Nov) is not covered: deposit fallback. The week of 7 Dec
//       needs only 2026-12. Spending plan 0 (only saving lines) -> deposit fallback.
//  N  No plan: no statement covering the week and no House plan monthly saving -> source null, reason 'no-plan'.
// Run: node tests/test_v098_weekly_collectible.js
'use strict';
process.env.TZ = 'Europe/London';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const J = (x) => JSON.stringify(x);
const FILE = path.join(ROOT, 'src/app/overview/weekly-collectible.js');
const END = '// WEEKLY COLLECTIBLE: END OF PURE HELPERS';

// ── Part 1: the pure helpers ──
function loadLogic() {
  if (!fs.existsSync(FILE)) { ok(false, 'src/app/overview/weekly-collectible.js exists'); return null; }
  const all = fs.readFileSync(FILE, 'utf8'), at = all.indexOf(END);
  ok(at > 0, 'the file has the line "' + END + '"');
  const pure = at > 0 ? all.slice(0, at) : all;
  ok(!/Math\.random|crypto\./.test(all), 'nothing random anywhere in the file (no Math.random, no crypto)');
  ok(!/document\.|localStorage|window\./.test(pure), 'the pure part touches no DOM, storage or window');
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(pure, ctx);
  const names = ['wcWeekStart', 'wcLastWeek', 'wcWeeks', 'wcDate', 'wcWeekFigures'];
  ok(names.every(n => typeof ctx[n] === 'function'), 'defined: ' + names.join(', '));
  const lv = fs.readFileSync(path.join(ROOT, 'src/app/house/levels.js'), 'utf8').match(/HB_ADJ_NOTE='([^']+)'/);
  ok(!!lv && ctx.WC_ADJ_NOTE === lv[1], 'the adjustment note matches the House Builder\'s HB_ADJ_NOTE (' + (lv && lv[1]) + ')');
  return names.every(n => typeof ctx[n] === 'function') ? ctx : null;
}

const ymd = (d) => Object.prototype.toString.call(d) === '[object Date]' && !isNaN(d) ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : String(d);

function weeks(C) {
  // W: boundaries
  let s = C.wcWeekStart(new Date(2026, 11, 6, 23, 59));
  ok(ymd(s) === '2026-11-30 00:00', 'W: Sun 6 Dec 2026 23:59 is in the week of Mon 30 Nov (' + ymd(s) + ')');
  s = C.wcWeekStart(new Date(2026, 11, 7, 0, 0));
  ok(ymd(s) === '2026-12-07 00:00', 'W: Mon 7 Dec 00:00 starts its own week (' + ymd(s) + ')');
  ok(C.wcWeekStart('nonsense') === null && C.wcWeekStart(new Date(NaN)) === null, 'W: an invalid date gives null');
  let w = C.wcLastWeek(new Date(2026, 11, 9, 12, 0));
  ok(ymd(w.start) === '2026-11-30 00:00' && ymd(w.end) === '2026-12-06 00:00' && w.key === '2026-11-30' && w.label === '30 Nov to 6 Dec 2026',
    'W: from Wed 9 Dec 2026 the last week is Mon 30 Nov to Sun 6 Dec 2026 (' + J({ s: ymd(w.start), e: ymd(w.end), k: w.key, l: w.label }) + ')');
  w = C.wcLastWeek(new Date(2026, 11, 7, 0, 0));
  ok(w.key === '2026-11-30', 'W: from Mon 7 Dec 00:00 the last week is 30 Nov (' + w.key + ')');
  w = C.wcLastWeek(new Date(2026, 11, 6, 23, 59));
  ok(w.key === '2026-11-23' && w.label === '23 Nov to 29 Nov 2026', 'W: from Sun 6 Dec 23:59 the last week is 23 to 29 Nov (' + J(w.label) + ')');
  // clock change (25 Oct 2026, clocks go back)
  s = C.wcWeekStart(new Date(2026, 9, 25, 23, 30));
  ok(ymd(s) === '2026-10-19 00:00', 'W: Sun 25 Oct 23:30 (clocks went back that day) is in the week of Mon 19 Oct (' + ymd(s) + ')');
  w = C.wcLastWeek(new Date(2026, 9, 26, 0, 0));
  ok(w.key === '2026-10-19' && ymd(w.end) === '2026-10-25 00:00', 'W: from Mon 26 Oct 00:00 the last week is 19 to 25 Oct (' + J({ k: w.key, e: ymd(w.end) }) + ')');
  w = C.wcLastWeek(new Date(2026, 2, 30, 9, 0));
  ok(w.key === '2026-03-23' && ymd(w.end) === '2026-03-29 00:00', 'W: across the spring clock change (29 Mar) the last week is 23 to 29 Mar (' + w.key + ')');
  // year end
  w = C.wcLastWeek(new Date(2027, 0, 6, 12, 0));
  ok(w.key === '2026-12-28' && w.label === '28 Dec 2026 to 3 Jan 2027', 'W: from Wed 6 Jan 2027 the last week is 28 Dec 2026 to 3 Jan 2027 (' + J(w.label) + ')');
  // wcWeeks
  const ws = C.wcWeeks(new Date(2026, 11, 9, 12, 0), 8);
  ok(J(ws.map(x => x.key)) === J(['2026-11-30', '2026-11-23', '2026-11-16', '2026-11-09', '2026-11-02', '2026-10-26', '2026-10-19', '2026-10-12']),
    'W: the last 8 complete weeks, newest first (' + J(ws.map(x => x.key)) + ')');
  ok(ws[0].key === C.wcLastWeek(new Date(2026, 11, 9, 12, 0)).key, 'W: wcWeeks starts at wcLastWeek');
  ok(C.wcWeeks(new Date(2026, 11, 9), 0).length === 0 && C.wcWeeks(new Date(2026, 11, 9), 'abc').length === 0 && C.wcWeeks('junk', 8).length === 0, 'W: n of 0 or junk, or a junk date, gives no weeks');
  // wcDate
  ok(ymd(C.wcDate('06/12/2026')) === '2026-12-06 00:00' && ymd(C.wcDate('6/12/2026')) === '2026-12-06 00:00', 'wcDate: dd/mm/yyyy (en-GB) is day first');
  ok(ymd(C.wcDate('2026-12-06')) === '2026-12-06 00:00', 'wcDate: yyyy-mm-dd (statement rows) is local midnight');
  ok(C.wcDate('31/02/2026') === null && C.wcDate('2026-13-01') === null && C.wcDate('') === null && C.wcDate(null) === null && C.wcDate('12/06') === null && C.wcDate(20261206) === null,
    'wcDate: impossible or unreadable dates give null');
}

// Budget lines and categories for the tests (the app passes bdCatOf / bdFind / cfIsSaving)
const CATS = { housing: 'Rent and housing', groceries: 'Groceries', transport: 'Transport', dining: 'Eating out', lisa: 'Lifetime ISA' };
const EXP = () => [
  { name: 'Rent', amount: 900, cat: 'housing' }, { name: 'Food shop', amount: 300, cat: 'groceries' },
  { name: 'Train', amount: 100, cat: 'transport' }, { name: 'LISA', amount: 200, cat: 'lisa' }];
const BASE = (o) => Object.assign({
  deposits: [], monthly: 400, expenses: EXP(), stmt: null,
  catOf: (e) => e.cat || 'other', catName: (k) => CATS[k] || k, isSaving: (k) => k === 'lisa'
}, o || {});
const row = (d, pounds, c, t) => ({ id: d + ':' + t, d, p: Math.round(pounds * 100), t: t || 'x', c });
const STMT_ROWS = () => [
  row('2026-11-29', -99, 'groceries', 'Sunday before'),
  row('2026-11-30', -120, 'groceries', 'Tesco'),
  row('2026-12-01', 2000, 'in', 'Salary'),
  row('2026-12-01', -10, 'in', 'Refund marked as money in'),
  row('2026-12-02', -60, 'transport', 'Trainline'),
  row('2026-12-03', -500, 'skip', 'Transfer to my own account'),
  row('2026-12-04', -200, 'lisa', 'LISA'),
  row('2026-12-05', -40, '', 'Unsorted'),
  row('2026-12-06', -60, 'dining', 'Nandos'),
  row('2026-12-07', -99, 'groceries', 'Monday after')];
// statement months 2026-11 and 2026-12 (both there, so the week of 30 Nov is covered) unless `months` keeps only some; a junk row goes in December
const stmtOf = (rows, months) => { const m = { '2026-11': [], '2026-12': [] }; rows.forEach(r => { const k = r && typeof r.d === 'string' ? r.d.slice(0, 7) : '2026-12'; (m[k] = m[k] || []).push(r); }); if (months) Object.keys(m).forEach(k => { if (!months.includes(k)) delete m[k]; }); return { months: m, rules: {}, cols: {} }; };

function figures(C) {
  const F = C.wcWeekFigures, wk = C.wcLastWeek(new Date(2026, 11, 9, 12, 0));
  const dep = (amount, date, extra) => Object.assign({ amount, date: date || '02/12/2026' }, extra || {});
  const D = (deps, o) => F(wk, BASE(Object.assign({ deposits: deps }, o || {})));
  // D: deposit fallback
  let r = D([dep(100)]);
  ok(r.source === 'deposit' && r.depositPlanP === 9231 && r.depositP === 10000 && r.pct === 108 && r.rarity === 'legendary', 'D: £400 a month = 9231p a week; £100 -> 108% Legendary (' + J(r) + ')');
  ok(r.spentP === null && r.planP === null && r.reason === undefined, 'D: no statement figures on the deposit path, no reason');
  ok(J(r.biggest) === J({ name: 'Rent and housing', fromPlan: true }), 'D: biggest = the largest planned spending line, Rent £900, from the plan (' + J(r.biggest) + ')');
  r = D([dep(85)]); ok(r.pct === 92 && r.rarity === 'rare', 'D: £85 -> 92% Rare (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(83)]); ok(r.depositP === 8300 && r.pct === 89 && r.rarity === 'common', 'D: £83 = 89.9%: Common (830,000 < 830,790) and shows 89, not 90 (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(83.08)]); ok(r.pct === 90 && r.rarity === 'rare', 'D: £83.08 = 8308p, exactly past 90%: Rare 90 (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(83.07)]); ok(r.pct === 89 && r.rarity === 'common', 'D: £83.07 = 8307p: Common 89 (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(92.31)]); ok(r.pct === 100 && r.rarity === 'legendary', 'D: £92.31 = the plan exactly: Legendary 100 (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(92.30)]); ok(r.pct === 99 && r.rarity === 'rare', 'D: £92.30, 99.99%: Rare and shows 99, not 100 (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(50)]); ok(r.pct === 54 && r.rarity === 'common', 'D: £50 -> 54% Common (' + J([r.pct, r.rarity]) + ')');
  r = D([dep(0.1), dep(0.2), dep(92.01)]); ok(r.depositP === 9231 && r.rarity === 'legendary', 'D: 10p + 20p + £92.01 sums to 9231p exactly (no float drift): Legendary (' + r.depositP + ')');
  r = D([dep(100), dep(5000, '03/12/2026', { note: 'Balance update from your provider', adj: 1 }), dep(5000, '04/12/2026', { note: 'Balance update from your provider' }),
    dep(70, '29/11/2026'), dep(70, '07/12/2026'), dep(70, 'yesterday'), dep('abc', '05/12/2026'), null]);
  ok(r.depositP === 10000 && r.pct === 108, 'D: adjustments (flag or note), deposits outside the week and unreadable rows are not counted (' + r.depositP + ')');
  r = D([dep(100, '30/11/2026'), dep(-20, '06/12/2026')]);
  ok(r.depositP === 8000 && r.pct === 87 && r.rarity === 'common', 'D: Monday and Sunday both count; a -£20 withdrawal counts: £80 = 87% Common (' + J([r.depositP, r.pct, r.rarity]) + ')');
  r = D([dep(100, '2026-12-02')]); ok(r.depositP === 10000, 'D: an ISO dated deposit is read too');
  r = D([]); ok(r.depositP === 0 && r.pct === 0 && r.rarity === 'common', 'D: nothing saved in the week: 0% Common');
  r = D([dep(100)], { monthly: '400' }); ok(r.depositPlanP === 9231, 'D: a string monthly parses');
  r = D([dep(100)], { expenses: [{ name: 'LISA', amount: 200, cat: 'lisa' }] });
  ok(r.source === 'deposit' && r.biggest === null, 'D: no planned spending line: biggest null');
  r = D([dep(10)], { expenses: [{ name: 'B', amount: 300, cat: 'transport' }, { name: 'A', amount: 300, cat: 'groceries' }, { name: 'C', amount: 'abc', cat: 'dining' }] });
  ok(r.biggest && r.biggest.name === 'Groceries', 'D: tie on the plan breaks by name (Groceries before Transport) (' + J(r.biggest) + ')');

  // S: statement path
  const S = (rows, o) => F(wk, BASE(Object.assign({ stmt: stmtOf(rows) }, o || {})));
  r = S(STMT_ROWS(), { deposits: [dep(50)] });
  ok(r.source === 'statement' && r.planP === 30000 && r.spentP === 28000 && r.pct === 93 && r.rarity === 'legendary', 'S: plan £1,300 a month = 30000p a week; spent £280 -> 93% Legendary (' + J(r) + ')');
  ok(J(r.biggest) === J({ name: 'Groceries', fromPlan: false }), 'S: biggest = Groceries £120, from the statement (' + J(r.biggest) + ')');
  ok(r.depositP === 5000 && r.depositPlanP === 9231 && r.reason === undefined, 'S: what went to the deposit is still filled (5000p of 9231p)');
  r = S(STMT_ROWS().concat([row('2026-12-03', -50, 'dining', 'Pizza')]));
  ok(r.spentP === 33000 && r.pct === 110 && r.rarity === 'rare', 'S: £330 = exactly 110%: Rare (inclusive) (' + J([r.spentP, r.pct, r.rarity]) + ')');
  r = S(STMT_ROWS().concat([row('2026-12-03', -51, 'dining', 'Pizza')]));
  ok(r.spentP === 33100 && r.pct === 111 && r.rarity === 'common', 'S: £331 = 110.3%: Common and shows 111, not 110 (' + J([r.spentP, r.pct, r.rarity]) + ')');
  r = S(STMT_ROWS().concat([row('2026-12-03', -60, 'dining', 'Pizza')]));
  ok(r.spentP === 34000 && J(r.biggest) === J({ name: 'Eating out', fromPlan: false }), 'S: dining £120 ties groceries £120: Eating out wins by name (' + J(r.biggest) + ')');
  r = S([row('2026-12-02', -300, '', 'Unsorted only')]);
  ok(r.spentP === 30000 && r.rarity === 'legendary' && r.biggest === null, 'S: unsorted counts in the total but is not a named category: biggest null');
  r = S([row('2026-12-02', -300.01, 'groceries', 'A penny over')]);
  ok(r.spentP === 30001 && r.rarity === 'rare' && r.pct === 101, 'S: a penny over plan is Rare, and 100.003% shows 101 (' + J([r.pct, r.rarity]) + ')');
  r = S([row('2026-12-02', NaN, 'groceries', 'bad'), { d: '2026-12-02', p: 'abc', c: 'groceries' }, null, row('2026-12-03', -30, undefined, 'no category')]);
  ok(r.spentP === 3000 && r.pct === 10, 'S: rows with no readable amount are skipped; a missing category counts as unsorted (' + r.spentP + ')');
  // month boundary
  r = F(wk, BASE({ stmt: stmtOf(STMT_ROWS(), ['2026-12']), deposits: [dep(100)] }));
  ok(r.source === 'deposit' && r.pct === 108, 'S: only 2026-12 uploaded does not cover a week starting 30 Nov: deposit fallback (' + r.source + ')');
  r = F(wk, BASE({ stmt: stmtOf(STMT_ROWS(), ['2026-11']), deposits: [dep(100)] }));
  ok(r.source === 'deposit', 'S: only 2026-11 uploaded does not cover it either');
  const wk7 = C.wcLastWeek(new Date(2026, 11, 16, 12, 0));
  r = F(wk7, BASE({ stmt: stmtOf([row('2026-12-07', -100, 'groceries'), row('2026-12-13', -50, 'transport'), row('2026-12-14', -999, 'groceries')], ['2026-12']) }));
  ok(wk7.key === '2026-12-07' && r.source === 'statement' && r.spentP === 15000 && r.pct === 50, 'S: the week of 7 Dec needs only 2026-12; Sun 13 Dec counts, Mon 14 Dec does not (' + J([r.source, r.spentP]) + ')');
  // plan 0 -> fall back
  r = S(STMT_ROWS(), { expenses: [{ name: 'LISA', amount: 200, cat: 'lisa' }], deposits: [dep(85)] });
  ok(r.source === 'deposit' && r.rarity === 'rare' && r.pct === 92, 'S: no planned spending (only saving lines): deposit fallback (' + J([r.source, r.pct]) + ')');
  r = S([], { deposits: [dep(85)] });
  ok(r.source === 'statement' && r.spentP === 0 && r.pct === 0 && r.rarity === 'legendary', 'S: covered months with no spending in the week: 0% Legendary');

  // N: no plan
  r = F(wk, BASE({ monthly: 0, deposits: [dep(100)] }));
  ok(r.source === null && r.reason === 'no-plan' && r.pct === null && r.rarity === null && r.biggest === null, 'N: no statement and no House plan: null, reason no-plan (' + J(r) + ')');
  ok(r.depositP === 10000 && r.depositPlanP === 0, 'N: depositP still filled, depositPlanP 0');
  r = F(wk, BASE({ monthly: 'abc', deposits: 'junk', expenses: null, stmt: { months: 'junk' } }));
  ok(r.source === null && r.reason === 'no-plan' && r.depositP === 0 && r.depositPlanP === 0, 'N: junk inputs give no card, never NaN (' + J(r) + ')');
  r = F(wk, BASE({ monthly: -100 })); ok(r.source === null, 'N: a negative monthly counts as no plan');
  r = F(null, BASE()); ok(r.source === null && r.reason === 'no-week', 'N: no week: null, reason no-week');
  // deterministic: same inputs, same card
  const a = J(S(STMT_ROWS())), b = J(S(STMT_ROWS())); ok(a === b, 'the same figures always give the same card');
  // nothing in the inputs is changed
  const inp = BASE({ stmt: stmtOf(STMT_ROWS()), deposits: [dep(100)] }), before = J(inp); F(wk, inp);
  ok(J(inp) === before, 'the inputs (deposits, plan, statement) are left unchanged');
}

(async function main() {
  const C = loadLogic();
  if (C) { weeks(C); figures(C); }
  // ── Part 2: the Overview card (Playwright). Dates are relative to today: last complete Monday-to-Sunday week and the two before. ──
  {
    const { chromium } = require('playwright'); const routeThree = require('./three_route');
    const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
    const t = new Date(), dow = (t.getDay() + 6) % 7, mon0 = new Date(t.getFullYear(), t.getMonth(), t.getDate() - dow);   // this week's Monday
    const mon = (k) => new Date(mon0.getFullYear(), mon0.getMonth(), mon0.getDate() - 7 * k);   // k = 1: last week
    const dd = (d) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const ym = (d) => iso(d).slice(0, 7);
    // £400 a month = 9231p a week. Last week £100 (108%, Legendary), the week before £85 (92%, Rare), the week before that £50 (54%, Common)
    const DEPS = [{ amount: 50, date: dd(plus(mon(3), 2)) }, { amount: 85, date: dd(plus(mon(2), 1)) }, { amount: 100, date: dd(plus(mon(1), 3)) },
      { amount: 5000, date: dd(plus(mon(1), 4)), note: 'Balance update from your provider', adj: 1 }];
    const SEED = (o) => {
      localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
      localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
      localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
      if (localStorage.getItem('g098c')) return; localStorage.setItem('g098c', '1');
      localStorage.setItem('ht3', JSON.stringify({ saved: 5235, target: 200000, monthly: o.monthly, houseType: 'terraced', depositPct: 10, deposits: o.deps,
        prices: { terraced: 200000, semi: 300000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 } }));
      localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ name: 'Pay', amount: 2500 }], expenses: [{ name: 'Rent', amount: 900, cat: 'housing' }, { name: 'Food', amount: 400, cat: 'groceries' }, { name: 'LISA', amount: 200, cat: 'deposit' }] }));
      if (o.stmt) localStorage.setItem('vi_pva1', JSON.stringify(o.stmt));
    };
    const HIDE = '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}';
    const ROWS = {
      vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
      pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
      lifetime: { is_pioneer: true, is_founder: true, plan: 'founder', tier: 'founder', billing: 'once', pro_kept: false },
    };
    const b = await chromium.launch();
    const open = async (w, o) => {
      const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: mob, hasTouch: mob, timezoneId: 'Europe/London' });
      await routeThree(ctx); await ctx.route(/open\.er-api\.com|google\.com\/s2/, r => r.abort());
      const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
      await p.addInitScript(SEED, o); await p.goto(APP); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
      await p.evaluate(() => { showTab('overview'); }); await p.waitForTimeout(500); return p;
    };
    const apply = (p, row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); try { viBizGate(); } catch (e) {} return true; }, row);
    const card = (p) => p.evaluate(() => {
      const shown = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none';
      const body = document.getElementById('wc-body'), gate = document.getElementById('wc-gate'), c = document.getElementById('wc-card'), face = document.querySelector('#wc-body .wc');
      return { card: shown(c), body: shown(body), gate: shown(gate), rarity: face ? face.getAttribute('data-rarity') : null, face: face ? face.innerText.replace(/\s+/g, ' ') : '',
        txt: body ? body.innerText.replace(/\s+/g, ' ') : '', cardTxt: c ? c.innerText.replace(/\s+/g, ' ') : '', gateTxt: gate ? gate.innerText : '',
        chips: [...document.querySelectorAll('#wc-body .wc-chip')].map(x => (x.getAttribute('data-rarity') || '-') + ':' + x.getAttribute('aria-pressed')),
        keys: Object.keys(localStorage).sort().join(','), ht: localStorage.getItem('ht3') };
    });
    let p = await open(1100, { monthly: 400, deps: DEPS });
    ok(await p.evaluate(() => typeof wcRender === 'function' && !!document.getElementById('wc-card')), 'the Weekly Collectible card and wcRender are in the app');
    await apply(p, ROWS.pioneer); await p.waitForTimeout(300);
    let C = await card(p); const before = C.keys + C.ht;
    ok(C.card && C.body && !C.gate, 'Pioneer: the card body shows, no gate');
    ok(C.rarity === 'legendary' && /legendary/i.test(C.face) && /Deposit saving 108% of plan/i.test(C.face), 'last week £100 against £92.31: Legendary, 108% of plan (the adjustment of £5,000 is left out) [' + C.face + ']');
    ok(/From your deposit saving/i.test(C.face) && /Biggest planned category Rent \/ Mortgage/i.test(C.face), 'the source is named; the biggest planned category is Rent / Mortgage');
    ok(!/£/.test(C.face), 'no £ figure on the card face');
    ok(/You put £100 towards your deposit, against £92\.31 a week in your plan\./.test(C.txt), 'the £ figures sit beside the card, not on it');
    ok(/Legendary when you save at least your plan for the week/.test(C.txt) && /Rare when you save at least 90% of it/.test(C.txt), 'how rarity works is stated');
    ok(/Cards are for fun and have no money value\./.test(C.cardTxt) && /Common is the standard card\. It is not a judgement on your week\./.test(C.txt) && /Not regulated by the FCA\. Not financial advice\./.test(C.txt), 'no money value line and FCA line');
    ok(C.chips.length === 8 && C.chips[0] === 'legendary:true' && C.chips[1] === 'rare:false' && C.chips[2] === 'common:false', 'recent weeks: 8 chips, newest first: Legendary, Rare, Common [' + C.chips.join(' ') + ']');
    await p.click('#wc-body .wc-chip >> nth=1'); await p.waitForTimeout(200); C = await card(p);
    ok(C.rarity === 'rare' && /92% of plan/i.test(C.face) && C.chips[1] === 'rare:true', 'tapping the week before shows its card: Rare, 92%');
    ok(!/\b(pack|draw|spin|chance|lucky|odds|reveal|unlock|streak)\b/i.test(C.cardTxt) && !/—/.test(C.cardTxt), 'no gambling-like words, no em dash');
    ok(await p.evaluate(() => !/Math\.random/.test(String(wcWeekFigures) + String(wcRender) + String(wcCardHtml))), 'nothing random in the card code');
    C = await card(p); ok(C.keys + C.ht === before, 'looking at cards stores nothing and changes no saved data');
    await apply(p, ROWS.lifetime); await p.waitForTimeout(200); C = await card(p);
    ok(C.card && C.body && !C.gate, 'Lifetime: the card');
    await apply(p, ROWS.vaulter); await p.waitForTimeout(200); C = await card(p);
    ok(C.card && C.gate && !C.body && /Part of Pioneer\./.test(C.gateTxt) && !/%|£/.test(C.cardTxt), 'Vaulter: "Part of Pioneer." gate and no figures');
    ok(p._errs.length === 0, 'no page errors (' + p._errs.join(' | ') + ')');
    await p.context().close();
    // the statement path: a statement covering last week; plan £1,300 a month of spending = 30000p a week; spent £280 -> 93%, Legendary
    const m1 = mon(1), s1 = plus(m1, 6), rows = {};
    const add = (d, pence, c) => { const k = ym(d); (rows[k] = rows[k] || []).push({ id: k + ':' + (rows[k].length), d: iso(d), p: pence, t: 'x', c: c }); };
    add(plus(m1, 1), -20000, 'groceries'); add(plus(m1, 2), -8000, 'dining'); add(plus(m1, 3), 250000, 'in'); add(plus(m1, 4), -50000, 'skip'); add(plus(m1, 5), -20000, 'deposit');
    rows[ym(m1)] = rows[ym(m1)] || []; rows[ym(s1)] = rows[ym(s1)] || [];
    p = await open(390, { monthly: 400, deps: DEPS, stmt: { months: rows, rules: {}, cols: {} } }); await apply(p, ROWS.pioneer); await p.waitForTimeout(300); C = await card(p);
    ok(C.rarity === 'legendary' && /From your statement/i.test(C.face) && /Spending 93% of plan/i.test(C.face) && /Biggest category Groceries/i.test(C.face), 'statement covers last week: Spending 93% of plan, Legendary, biggest Groceries (money in, skipped and saving rows left out) [' + C.face + ']');
    ok(/You spent £280 against a plan of £300 for the week\./.test(C.txt), 'statement figures beside the card: £280 against £300');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '390 px: no sideways scroll');
    ok(p._errs.length === 0, 'no page errors at 390 (' + p._errs.join(' | ') + ')');
    await p.context().close();
    // no plan and no statement: no card, says what is needed
    p = await open(1100, { monthly: 0, deps: [] }); await apply(p, ROWS.pioneer); await p.waitForTimeout(300); C = await card(p);
    ok(!C.rarity && /No collectible yet\. Set a monthly saving amount in Your house plan/.test(C.txt) && /Not regulated by the FCA/.test(C.txt), 'no plan: no card, a line saying what gives one, FCA line');
    await b.close();
  }
  console.log(fails ? 'FAILURES ' + fails : 'all ok');
  process.exit(fails ? 1 : 0);
})();
