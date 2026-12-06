// v0.98 Pro: Lifetime ISA tracker (owner, 30 Nov 2026, pick 2): "Lifetime ISA tracker next to the deposit goal".
// Owner, 29 Nov 2026: "you don't need to calculate anything. Just ask ..." -> the bonus is asked, never worked out.
// Owner, 6 Dec 2026: rules as general information with the GOV.UK source and the date actually read; never guess a figure.
// Intent card: shots/qc/lisa-tracker.intent.md.
//
// Part 1 (node only, runs first): the sourced constants block HB_LISA (src/app/house/levels.js, read out of the file) and the pure
// helpers in src/app/house/lisa-tracker.js (lisaTaxYear, lisaYearLeft, lisaFirstHomeFrom, lisaFigures, lisaOverCap), in a vm with
// no DOM. Only the part of lisa-tracker.js above the line "// LISA TRACKER: END OF PURE HELPERS" is loaded, so the UI can be
// appended below it later.
// Part 2 (Playwright, the card on the House tab) is added with the UI: see the marked spot below.
//
// Rules, as read at GOV.UK on 6 Dec 2026 ("Lifetime ISA", gov.uk/lifetime-isa; "Individual Savings Accounts"):
//   up to £4,000 a tax year; 25% bonus, up to £1,000 a year; first home at least 12 months after the first payment;
//   over £450,000 -> 20% charge; other withdrawals before 60 -> 25% charge; the tax year runs 6 April to 5 April.
//
// Hand-worked cases (all dates are the device's local date, months 1 to 12):
//  Tax year: 6 April starts the new year, 5 April ends the old one.
//   5 Apr 2027 (and 23:59 that day) -> 6 Apr 2026 to 5 Apr 2027: "2026 to 2027", key "2026-27".
//   6 Apr 2027 (00:00)              -> 6 Apr 2027 to 5 Apr 2028: "2027 to 2028", key "2027-28".
//   1 Jan 2027                      -> still before 6 April, so "2026 to 2027".
//   6 Dec 2026 (the day this was read) -> "2026 to 2027". 31 Dec 2099 -> "2099 to 2100", key "2099-00".
//  Limit left, limit £4,000, worked in pence (400,000p) so floats never leak:
//   £1,500 paid   -> 400,000 - 150,000 = 250,000p = £2,500 left, not over.
//   £4,000 paid   -> 0p left, not over (exactly the limit is allowed).
//   £4,000.01     -> 400,001p > 400,000p: £0 left, over.
//   £3,999.70     -> 30p = £0.30 left exactly (4000 - 3999.7 in floats is 0.3000000000002).
//   '1500.10'     -> 249,990p = £2,499.90 left.
//   '' / 'abc' / NaN / -50 / Infinity -> paid £0, £4,000 left.
//  First home month (12-month rule). The user gives the month of the first payment, not the day.
//   GOV.UK: the purchase must be "at least 12 months after" the first payment. A first payment on day d of month M makes the
//   earliest date day d of month M+12 (or the day after, if "at least 12 months" is read as a full 12 months having passed).
//   With d unknown the latest it can be is the last day of M (31 Jan), giving 31 Jan of M+12, or 1 Feb of M+13 on the strict reading.
//   So the safe answer, never earlier than the real date on any day of M and on either reading, is the 1st of month M+13.
//   It can be up to one month later than the real date (a 1 January payment really qualifies from 1 January a year on).
//   2026-01 -> from 1 Feb 2027. Met on 1 Feb 2027, not on 31 Jan 2027.
//   2026-12 -> from 1 Jan 2028 (year rolls over).
//   2028-02 (leap year: a payment on 29 Feb 2028 is 12 months old on 28 Feb or 1 Mar 2029) -> from 1 Mar 2029.
//   2026-12 with today 6 Dec 2026 (the current month) -> from 1 Jan 2028, not met.
//   2027-01 with today 6 Dec 2026 (future) -> null. Junk ('', '2026-13', '2026-00', '26-01', '2026-1', 202601, '2026-01-15') -> null.
//  Saved figures, state.lisa = {paidTY, ty, bonus, first}, every field optional, today 6 Dec 2026 (tax year "2026-27"):
//   {paidTY:1500, ty:'2026-27', bonus:375, first:'2026-01'} -> counted: paidTY 1500, bonus 375 (as typed, never calculated).
//   {paidTY:1500, ty:'2025-26'} -> not counted: paidTY null, stale, "2025 to 2026", stalePaid 1500.
//   The same save read on 5 Apr 2026 (still 2025-26) -> counted.
//   {paidTY:1500} with no tax year -> not counted, stale, no label.
//   no state.lisa (an old save), {} -> all null, not stale. Junk fields are dropped one by one.
//  Price cap £450,000: £450,000 is not over; £450,000.01 is over; '', NaN, null are not over.
// Run: node tests/test_v098_lisa_tracker.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const J = (x) => JSON.stringify(x);
const PURE_END = '// LISA TRACKER: END OF PURE HELPERS';

// ── Part 1: the constants block and the pure helpers ──
function loadLogic() {
  const levels = fs.readFileSync(path.join(ROOT, 'src/app/house/levels.js'), 'utf8');
  const line = levels.match(/^var HB_LISA=\{.*\};$/m);
  ok(!!line, 'HB_LISA read out of src/app/house/levels.js (one line)');
  const f = path.join(ROOT, 'src/app/house/lisa-tracker.js');
  if (!fs.existsSync(f)) { ok(false, 'src/app/house/lisa-tracker.js exists'); return null; }
  let src = fs.readFileSync(f, 'utf8');
  const cut = src.indexOf(PURE_END);
  ok(cut > 0, 'lisa-tracker.js marks the end of its pure helpers');
  if (cut > 0) src = src.slice(0, cut);
  const C = vm.createContext({});   // no window, no document: the helpers must not touch the DOM
  try { vm.runInContext((line ? line[0] : '') + '\n' + src + '\n;this.HB_LISA=HB_LISA;', C); }
  catch (e) { ok(false, 'the pure helpers load without a DOM (' + e.message + ')'); return null; }
  return C;
}

function part1() {
  const C = loadLogic(); if (!C) return;
  const L = C.HB_LISA;
  // the single sourced constants block
  ok(L && L.limit === 4000 && L.bonus === 0.25 && L.cap === 450000 && L.charge === 0.25, 'HB_LISA keeps limit 4000, bonus 0.25, cap 450000, charge 0.25');
  ok(L && L.bonusMax === 1000 && L.capCharge === 0.20 && L.firstMonths === 12, 'HB_LISA adds bonusMax 1000, capCharge 0.20, firstMonths 12');
  ok(L && L.checked === '2026-12-06' && L.src === 'GOV.UK, Lifetime ISA (gov.uk/lifetime-isa)', 'HB_LISA source and date: ' + (L && L.src) + ', ' + (L && L.checked));
  const levels = fs.readFileSync(path.join(ROOT, 'src/app/house/levels.js'), 'utf8');
  ok((levels.match(/HB_LISA=\{/g) || []).length === 1, 'one HB_LISA block only');
  for (const fn of ['lisaTaxYear', 'lisaYearLeft', 'lisaFirstHomeFrom', 'lisaFigures', 'lisaOverCap'])
    ok(typeof C[fn] === 'function', fn + ' is defined');
  if (typeof C.lisaTaxYear !== 'function') return;

  // lisaTaxYear: local dates, 6 April starts the new year
  const ty = (d) => { const r = C.lisaTaxYear(d); return r && { label: r.label, key: r.key, start: r.start && r.start.getTime(), end: r.end && r.end.getTime() }; };
  const D = (y, m, d, h, mi) => new Date(y, m - 1, d, h || 0, mi || 0);
  let r = ty(D(2027, 4, 5));
  ok(r && r.label === '2026 to 2027' && r.key === '2026-27' && r.start === D(2026, 4, 6).getTime() && r.end === D(2027, 4, 5).getTime(), '5 Apr 2027 -> 2026 to 2027, 6 Apr 2026 to 5 Apr 2027 (' + J(r) + ')');
  r = ty(D(2027, 4, 5, 23, 59)); ok(r && r.key === '2026-27', '5 Apr 2027 23:59 -> still 2026-27');
  r = ty(D(2027, 4, 6));
  ok(r && r.label === '2027 to 2028' && r.key === '2027-28' && r.start === D(2027, 4, 6).getTime() && r.end === D(2028, 4, 5).getTime(), '6 Apr 2027 -> 2027 to 2028 (' + J(r) + ')');
  r = ty(D(2027, 1, 1)); ok(r && r.label === '2026 to 2027' && r.key === '2026-27', '1 Jan 2027 -> 2026 to 2027');
  r = ty(D(2026, 12, 6)); ok(r && r.key === '2026-27', '6 Dec 2026 -> 2026-27');
  r = ty(D(2099, 12, 31)); ok(r && r.label === '2099 to 2100' && r.key === '2099-00', '31 Dec 2099 -> 2099 to 2100, key 2099-00 (' + J(r) + ')');
  ok(C.lisaTaxYear(new Date('junk')) === null && C.lisaTaxYear('2026-12-06') === null && C.lisaTaxYear(null) === null, 'junk date -> null');
  const now = C.lisaTaxYear(); ok(now && /^\d{4} to \d{4}$/.test(now.label) && /^\d{4}-\d{2}$/.test(now.key), 'no date -> today\'s tax year (' + (now && now.label) + ')');

  // lisaYearLeft: pence, never negative, over by more than half a penny
  const yl = (p, l) => J(C.lisaYearLeft(p, l));
  ok(yl(1500, 4000) === J({ paid: 1500, left: 2500, over: false }), '£1,500 paid -> £2,500 left (' + yl(1500, 4000) + ')');
  ok(yl(4000, 4000) === J({ paid: 4000, left: 0, over: false }), '£4,000 paid -> £0 left, not over');
  ok(yl(4000.01, 4000) === J({ paid: 4000.01, left: 0, over: true }), '£4,000.01 paid -> £0 left, over (' + yl(4000.01, 4000) + ')');
  ok(C.lisaYearLeft(3999.7, 4000).left === 0.3, '£3,999.70 paid -> exactly £0.30 left (' + C.lisaYearLeft(3999.7, 4000).left + ')');
  ok(yl('1500.10', 4000) === J({ paid: 1500.1, left: 2499.9, over: false }), "'1500.10' -> £2,499.90 left (" + yl('1500.10', 4000) + ')');
  for (const bad of ['', 'abc', NaN, -50, Infinity, null, undefined])
    ok(yl(bad, 4000) === J({ paid: 0, left: 4000, over: false }), J(String(bad)) + ' paid -> £0 paid, £4,000 left');
  ok(yl(1500) === J({ paid: 1500, left: 2500, over: false }), 'no limit given -> HB_LISA.limit');
  ok(yl(1500, 'abc') === J({ paid: 1500, left: 2500, over: false }), 'junk limit -> HB_LISA.limit');

  // lisaFirstHomeFrom: the 1st of month M+13 (safe reading), null for junk or a future month
  const T = D(2026, 12, 6);
  const fh = (s, t) => J(C.lisaFirstHomeFrom(s, t || T));
  ok(fh('2026-01', D(2027, 1, 31)) === J({ y: 2027, m: 2, met: false }), '2026-01 -> from Feb 2027, not met on 31 Jan 2027 (' + fh('2026-01', D(2027, 1, 31)) + ')');
  ok(fh('2026-01', D(2027, 2, 1)) === J({ y: 2027, m: 2, met: true }), '2026-01 -> met on 1 Feb 2027');
  ok(fh('2026-01') === J({ y: 2027, m: 2, met: false }), '2026-01 on 6 Dec 2026 -> from Feb 2027, not met yet');
  ok(fh('2025-10') === J({ y: 2026, m: 11, met: true }), '2025-10 on 6 Dec 2026 -> from Nov 2026, met');
  ok(fh('2026-12') === J({ y: 2028, m: 1, met: false }), '2026-12 (this month) -> from Jan 2028 (' + fh('2026-12') + ')');
  ok(fh('2028-02', D(2029, 6, 1)) === J({ y: 2029, m: 3, met: true }), '2028-02 (leap year) -> from Mar 2029');
  ok(fh(' 2026-01 ') === J({ y: 2027, m: 2, met: false }), 'surrounding spaces are trimmed');
  ok(C.lisaFirstHomeFrom('2027-01', T) === null, 'a future month (2027-01 on 6 Dec 2026) -> null');
  for (const bad of ['', '2026-13', '2026-00', '26-01', '2026-1', 202601, '2026-01-15', null, undefined, 'abc', {}])
    ok(C.lisaFirstHomeFrom(bad, T) === null, J(bad === undefined ? 'undefined' : bad) + ' -> null');
  const fhNow = C.lisaFirstHomeFrom('2020-01');
  ok(fhNow && fhNow.y === 2021 && fhNow.m === 2 && fhNow.met === true, 'no today given -> the device date');

  // lisaFigures: the saved shape, every field optional, junk dropped, an earlier tax year flagged and not counted
  const fg = (s, t) => J(C.lisaFigures(s, t || T));
  const full = { paidTY: 1500, ty: '2026-27', bonus: 375, first: '2026-01' };
  ok(fg(full) === J({ paidTY: 1500, tyKey: '2026-27', tyLabel: '2026 to 2027', bonus: 375, first: '2026-01', stale: false, stalePaid: null, current: '2026-27' }),
    'this tax year: counted, bonus as typed (' + fg(full) + ')');
  ok(fg({ lisa: full }) === fg(full), 'the whole state works too (reads state.lisa)');
  const old = { paidTY: 1500, ty: '2025-26', bonus: 300 };
  ok(fg(old) === J({ paidTY: null, tyKey: '2025-26', tyLabel: '2025 to 2026', bonus: 300, first: null, stale: true, stalePaid: 1500, current: '2026-27' }),
    'earlier tax year: not counted, flagged out of date with its label (' + fg(old) + ')');
  ok(C.lisaFigures(old, D(2026, 4, 5)).paidTY === 1500 && C.lisaFigures(old, D(2026, 4, 5)).stale === false, 'the same save on 5 Apr 2026 (still 2025-26) is counted');
  ok(C.lisaFigures(old, D(2026, 4, 6)).stale === true, 'and on 6 Apr 2026 it is out of date');
  const noTy = C.lisaFigures({ paidTY: 1500 }, T);
  ok(noTy.paidTY === null && noTy.stale === true && noTy.tyLabel === null && noTy.stalePaid === 1500, 'paid with no tax year: not counted, flagged, no label');
  const empty = J({ paidTY: null, tyKey: null, tyLabel: null, bonus: null, first: null, stale: false, stalePaid: null, current: '2026-27' });
  ok(fg(undefined) === empty && fg(null) === empty && fg({}) === empty && fg({ saved: 5000 }) === empty && fg('junk') === empty, 'old save with no state.lisa, or {}: all null, not stale');
  ok(fg({ paidTY: 'abc', ty: '2026-28', bonus: -5, first: '2026-13' }) === empty, 'junk fields dropped (' + fg({ paidTY: 'abc', ty: '2026-28', bonus: -5, first: '2026-13' }) + ')');
  ok(fg({ paidTY: NaN, ty: 'x', bonus: Infinity, first: '2027-05' }) === empty, 'NaN, Infinity, a future first month dropped');
  const zero = C.lisaFigures({ paidTY: 0, ty: '2026-27', bonus: 0 }, T);
  ok(zero.paidTY === 0 && zero.bonus === 0 && zero.stale === false, '£0 is a real entry, not missing');
  const strs = C.lisaFigures({ paidTY: '1500.50', ty: '2026-27', bonus: '375' }, T);
  ok(strs.paidTY === 1500.5 && strs.bonus === 375, 'numeric strings parse');
  ok(C.lisaFigures({ paidTY: '', ty: '2026-27', bonus: '' }, T).paidTY === null, "'' is missing, not £0");
  const later = C.lisaFigures({ paidTY: 800, ty: '2027-28' }, T);
  ok(later.paidTY === null && later.stale === true, 'a later tax year than today (device clock moved) is not counted');

  // lisaOverCap: £450,000 exactly is not over
  ok(C.lisaOverCap(450000) === false, '£450,000 is not over the cap');
  ok(C.lisaOverCap(450000.01) === true, '£450,000.01 is over');
  ok(C.lisaOverCap(450001) === true && C.lisaOverCap(500000) === true, '£450,001 and £500,000 are over');
  ok(C.lisaOverCap(449999.99) === false && C.lisaOverCap('450000') === false && C.lisaOverCap('450000.01') === true, '£449,999.99 not over; strings parse');
  ok(C.lisaOverCap(450000.004) === false, '£450,000.004 (float noise under half a penny) is not over');
  for (const bad of ['', 'abc', NaN, null, undefined, -1, Infinity]) ok(C.lisaOverCap(bad) === false, J(String(bad)) + ' -> not over');
}

function partBuild() {
  // the part is in the build, after the mortgage engine block (tests split that block out and run it)
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/app/manifest.json'), 'utf8'));
  const list = (man.parts || man).map((p) => p.file);
  const i = list.indexOf('house/lisa-tracker.js');
  ok(i > list.indexOf('house/levels.js') && i > 0, 'manifest lists house/lisa-tracker.js after house/levels.js');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const at = html.indexOf('function lisaTaxYear(');
  ok(at > 0, 'index.html is built with lisaTaxYear');
  const eng = html.split('// <<HB_MORTGAGE_ENGINE')[1].split('// HB_MORTGAGE_ENGINE>>')[0];
  ok(!eng.includes('lisaTaxYear'), 'the helpers sit outside the mortgage engine block');
}

(async () => {
  part1();
  partBuild();

  // ── Part 2: the card on the House tab (Playwright) ──
  const { chromium } = require('playwright'); const routeThree = require('./three_route');
  const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
  const now = new Date(), y0 = (now.getMonth() > 3 || (now.getMonth() === 3 && now.getDate() >= 6)) ? now.getFullYear() : now.getFullYear() - 1;
  const CUR = y0 + '-' + String((y0 + 1) % 100).padStart(2, '0'), CURL = y0 + ' to ' + (y0 + 1), OLD = (y0 - 1) + '-' + String(y0 % 100).padStart(2, '0');
  const SEED = (o) => {
    localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
    localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
    localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
    if (localStorage.getItem('g098l')) return; localStorage.setItem('g098l', '1');
    localStorage.setItem('ht3', JSON.stringify(Object.assign({ saved: 8445, target: 300000, monthly: 300, houseType: 'semi', depositPct: 10,
      prices: { terraced: 200000, semi: 300000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 }, deposits: [{ amount: 8445, date: '01/11/2026' }],
      depAcct: { type: 'lisa_cash', name: 'Moneybox', rate: 4.5, paidIn: 5540 } }, o || {})));
  };
  const HIDE = '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}';
  const ROWS = {
    vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
    pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
    lifetime: { is_pioneer: true, is_founder: true, plan: 'founder', tier: 'founder', billing: 'once', pro_kept: false },
  };
  const b = await chromium.launch();
  const open = async (w, o) => {
    const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: mob, hasTouch: mob });
    await routeThree(ctx); await ctx.route(/open\.er-api\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
    await p.addInitScript(SEED, o || null); await p.goto(APP); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
    await p.evaluate(() => { showTab('house'); }); await p.waitForTimeout(600); return p;
  };
  const apply = (p, row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); try { updateUI(); } catch (e) {} return true; }, row);
  const card = (p) => p.evaluate(() => {
    const shown = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none';
    const c = document.getElementById('hb-lisa'), body = document.getElementById('hb-lisa-body'), gate = document.getElementById('hb-lisa-gate'), hud = document.getElementById('hb-hud');
    const row = (k) => { const r = document.querySelector('#hb-lisa-body [data-lisa="' + k + '"]'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; };
    return { card: shown(c), body: shown(body), gate: shown(gate), txt: body ? body.innerText.replace(/\s+/g, ' ') : '', gateTxt: gate ? gate.innerText : '', cardTxt: c ? c.innerText.replace(/\s+/g, ' ') : '',
      ty: row('ty'), bonus: row('bonus'), first: row('first'), afterHud: !!(hud && c && hud.nextElementSibling === c), ht: localStorage.getItem('ht3') };
  });

  let p = await open(1100, { lisa: { paidTY: 1500, ty: CUR, bonus: 1385, first: '2025-03' } });
  ok(await p.evaluate(() => typeof hbRenderLisa === 'function' && !!document.getElementById('hb-lisa')), 'the tracker card and hbRenderLisa are in the app');
  await apply(p, ROWS.pioneer); await p.waitForTimeout(300);
  let C = await card(p);
  ok(C.card && C.body && !C.gate && C.afterHud, 'Pioneer, Lifetime ISA deposit account: the card shows, directly under the deposit progress tile');
  ok(/Track your Lifetime ISA next to your deposit goal, including the government bonus you have earned and what you have paid in this tax year\./.test(C.cardTxt), 'the brief’s line is on the card');
  ok(C.ty.includes('Paid in, ' + CURL) && C.ty.includes('£1,500') && C.ty.includes('£2,500 of the £4,000 yearly limit left'), 'paid in this tax year £1,500: £2,500 of £4,000 left [' + C.ty + ']');
  ok(C.bonus.includes('£1,385') && C.bonus.includes('as your provider shows it'), 'bonus shown as typed: £1,385 [' + C.bonus + ']');
  ok(!/1,385\.0|£1,385 on|25% bonus: £|Estimated/i.test(C.txt) && !C.txt.includes('£2,111') && !C.txt.includes('£375'), 'no bonus is worked out (25% of £5,540 or of £1,500 never appears)');
  ok(C.first.includes('Met') && C.first.includes('First payment March 2025'), '12-month rule: first payment March 2025 is met [' + C.first + ']');
  ok(/Paid in since opening: £5,540/.test(C.txt) && /Balance to date: £8,445/.test(C.txt), 'paid in since opening and balance to date, as already asked');
  ok(/You can pay in up to £4,000 each tax year \(6 April to 5 April\), until you are 50\./.test(C.txt) && /25% bonus, up to £1,000 a year/.test(C.txt) && /Over £450,000, a 20% withdrawal charge applies/.test(C.txt) && /25% withdrawal charge/.test(C.txt), 'rules block: £4,000, 25% up to £1,000, £450,000 and 20%, 25% charge');
  ok(/Source: GOV\.UK, Lifetime ISA and Individual Savings Accounts, read 6 December 2026\./.test(C.txt), 'rules dated with their GOV.UK source');
  ok(/You enter the figures\. We do not connect to your ISA provider\./.test(C.txt) && /Not regulated by the FCA\. Not financial advice\./.test(C.txt), 'own figures line and FCA line');
  ok(!/\bshould\b|recommend|open a Lifetime ISA|consider/i.test(C.cardTxt) && !/—/.test(C.cardTxt) && !/over £450,000\. For/.test(C.txt), 'no recommendation wording, no em dash, no over-cap line at £300,000');
  // edit: the dialog saves additive fields, keeps the deposit account, and the deposit account edit keeps the figures
  await p.evaluate(() => hbOpenLisa()); await p.fill('#hbl-ty', '4000.01'); await p.fill('#hbl-bonus', '1400'); await p.fill('#hbl-first', '2026-06'); await p.click('#hbl-save'); await p.waitForTimeout(300);
  C = await card(p); let L = JSON.parse(C.ht);
  ok(L.lisa && L.lisa.paidTY === 4000.01 && L.lisa.ty === CUR && L.lisa.bonus === 1400 && L.lisa.first === '2026-06' && L.depAcct.paidIn === 5540 && L.saved === 8445, 'saved: state.lisa {paidTY, ty, bonus, first}; deposit account and saved total unchanged');
  ok(C.ty.includes('More than the £4,000 yearly limit'), '£4,000.01: over the limit, says check with the provider');
  ok(C.first.includes('July 2027') && C.first.includes('First payment June 2026'), 'first payment June 2026: met from 1 July 2027 (only the month is known, so never earlier) [' + C.first + ']');
  await p.evaluate(() => { hbOpenDepAcct(); }); await p.click('#hbd-save'); await p.waitForTimeout(300); L = JSON.parse((await card(p)).ht);
  ok(L.lisa && L.lisa.bonus === 1400, 'saving the deposit account again keeps the Lifetime ISA figures');
  await p.evaluate(() => hbOpenLisa()); await p.fill('#hbl-ty', '-5'); await p.click('#hbl-save'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !!document.getElementById('hbl-ov')) && JSON.parse(await p.evaluate(() => localStorage.getItem('ht3'))).lisa.paidTY === 4000.01, 'a negative amount is refused and nothing changes');
  await p.evaluate(() => hbCloseLisa());
  // gating and visibility
  await apply(p, ROWS.lifetime); await p.waitForTimeout(200); C = await card(p);
  ok(C.card && C.body && !C.gate, 'Lifetime: the card');
  await apply(p, ROWS.vaulter); await p.waitForTimeout(200); C = await card(p);
  ok(C.card && C.gate && !C.body && /Part of Pioneer\./.test(C.gateTxt) && !/£/.test(C.cardTxt), 'Vaulter: "Part of Pioneer." gate and no figures');
  await apply(p, ROWS.pioneer); await p.evaluate(() => { state.depAcct.type = 'savings'; updateUI(); }); await p.waitForTimeout(200); C = await card(p);
  ok(!C.card, 'a savings account deposit: no tracker');
  await p.evaluate(() => { state.depAcct.type = 'lisa_ss'; state.houseMode = 'purchased'; updateUI(); }); await p.waitForTimeout(200); C = await card(p);
  ok(!C.card, 'Level 2: hidden');
  ok(p._errs.length === 0, 'no page errors (' + p._errs.join(' | ') + ')');
  await p.context().close();
  // an earlier tax year's figure is flagged, not counted; over £450,000 states the 20% charge; phone width
  p = await open(390, { target: 500000, prices: { terraced: 200000, semi: 500000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 }, lisa: { paidTY: 3000, ty: OLD } });
  await apply(p, ROWS.pioneer); await p.waitForTimeout(300); C = await card(p);
  ok(C.ty.includes('Not added') && C.ty.includes('Your figure of £3,000 is for ' + (y0 - 1) + ' to ' + y0), 'an earlier tax year: flagged with its label, not counted [' + C.ty + ']');
  ok(/Your target price of £500,000 is over £450,000\. For a first home over £450,000, a 20% withdrawal charge applies\./.test(C.txt), 'target over £450,000: the 20% charge is stated');
  ok(C.bonus.includes('Not added') && C.first.includes('Not added'), 'missing figures read "Not added"');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '390 px: no sideways scroll');
  ok(p._errs.length === 0, 'no page errors at 390 (' + p._errs.join(' | ') + ')');
  await p.context().close();
  // an old save (no state.lisa, older deposit account) loads and shows the card
  p = await open(1100, {}); await apply(p, ROWS.pioneer); await p.waitForTimeout(300); C = await card(p);
  ok(C.card && C.ty.includes('Not added') && p._errs.length === 0, 'an old save with no Lifetime ISA figures loads: card shows "Not added"');
  await b.close();

  console.log(fails ? 'FAILURES ' + fails : 'all ok');
  process.exit(fails ? 1 : 0);
})();
