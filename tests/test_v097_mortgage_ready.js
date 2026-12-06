// v0.97 Pro: Mortgage ready check (owner, 30 Nov 2026, pick 3; picked for v0.97 on 6 Dec 2026).
//  Brief (docs/plans/2026-11-30-v097-pro-features.md): "Your deposit and loan to value in one place, with an example of what lenders
//  commonly offer, so you have a clearer picture before you speak to a broker. Information only. Not regulated by the FCA. Not financial
//  advice." Build notes: "No personal borrowing figure from the user's income; an example only, labelled 'an illustration, not an offer'."
//  Uses only the user's own figures (house price, deposit target %, deposit saved) and the app's own deposit target and its existing
//  dated example rate table (HB_RATE_BANDS, Rightmove, Dec 2026; was Oct 2025 until the owner's yes of 6 Dec 2026). Changes no saved data. Pro: a Vaulter sees "Part of Pioneer."
// Golden figures (worked by hand; LTV = (price - saved) / price, rounded up to one decimal and the deposit share down, so neither reads better than it is; "more needed" rounds up to the pound):
//  A  £320,000, £16,000 saved, 20%: deposit 5.0%, LTV 95.0% (band up to 95%, 5.91%), £16,000 more reaches 90%; goal £64,000, LTV 80.0% (up to 85%, 5.41%)
//  B  £200,000, £0 saved, 20%: LTV 100.0%, no example rate, £10,000 more reaches 95%; goal £40,000, LTV 80.0%
//  C  £250,000, £100,000 saved, 10%: LTV 60.0% (up to 60%, 5.01%), lowest band, no next step; goal £25,000, LTV 90.0% (5.59%)
//  D  £187,500, £12,345 saved, 15%: LTV 93.416% shows 93.5% (up to 95%), £6,405 more reaches 90% (£18,750 - £12,345); goal £28,125, LTV 85.0% (5.41%)
//  E  £100,000, £150,000 saved, 20%: loan £0, LTV 0.0%, covered
//  F  no price: not ready (nothing to show but a prompt to set the price)
// Run: node tests/test_v097_mortgage_ready.js
require('./lib/vi');
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const SEED = (o) => {
  localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
  if (localStorage.getItem('g097m')) return; localStorage.setItem('g097m', '1');
  localStorage.setItem('ht3', JSON.stringify(Object.assign({ saved: 16000, target: 320000, houseType: 'semi', depositPct: 20,
    prices: { terraced: 200000, semi: 320000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 }, deposits: [{ amount: 16000, date: '30/10/2026' }] }, o || {})));
};
const HIDE = '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}';
const ROWS = {
  vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
  pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
  lifetime: { is_pioneer: true, is_founder: true, plan: 'founder', tier: 'founder', billing: 'once', pro_kept: false },
};
async function open(b, w, o) {
  const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: mob, hasTouch: mob });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
  await p.addInitScript(SEED, o || null); await p.goto(APP); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
  await p.evaluate(() => { showTab('house'); }); await p.waitForTimeout(600);
  return p;
}
const apply = (p, row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); try { updateUI(); } catch (e) {} return true; }, row);
const card = (p) => p.evaluate(() => {
  const shown = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none';
  const c = document.getElementById('hb-ready'), body = document.getElementById('hb-ready-body'), gate = document.getElementById('hb-ready-gate');
  return { card: shown(c), body: shown(body), gate: shown(gate), txt: body ? body.innerText : '', gateTxt: gate ? gate.innerText : '' };
});

(async () => {
  const b = await chromium.launch();
  let p = await open(b, 1100);

  // ── the pure check: golden figures ──
  const R = await p.evaluate(() => typeof hbReadyCheck === 'function' ? {
    A: hbReadyCheck(320000, 16000, 20), B: hbReadyCheck(200000, 0, 20), C: hbReadyCheck(250000, 100000, 10),
    D: hbReadyCheck(187500, 12345, 15), E: hbReadyCheck(100000, 150000, 20), F: hbReadyCheck(0, 5000, 20), G: hbReadyCheck('', 0, 20) } : null);
  ok(!!R, 'hbReadyCheck exists');
  if (R) {
    const { A, B, C, D, E, F, G } = R;
    ok(A.ok && A.depPctNow === 5 && A.ltvNow === 95 && A.loanNow === 304000, 'A: £16,000 of £320,000 is a 5.0% deposit, loan £304,000, LTV 95.0% (' + JSON.stringify([A.depPctNow, A.ltvNow, A.loanNow]) + ')');
    ok(A.bandNow && A.bandNow.max === 95 && A.bandNow.rate === 5.91, 'A: example band up to 95%, 5.91%');
    ok(A.next && A.next.max === 90 && A.next.more === 16000, 'A: £16,000 more reaches 90% (' + JSON.stringify(A.next) + ')');
    ok(A.goal === 64000 && A.ltvGoal === 80 && A.bandGoal.max === 85 && A.bandGoal.rate === 5.41, 'A: goal £64,000 = depositTarget(), LTV at goal 80.0%, up to 85%, 5.41%');
    ok(B.ok && B.ltvNow === 100 && B.bandNow === null && B.next && B.next.max === 95 && B.next.more === 10000, 'B: nothing saved: LTV 100.0%, no example rate, £10,000 more reaches 95% (' + JSON.stringify(B.next) + ')');
    ok(B.goal === 40000 && B.ltvGoal === 80, 'B: goal £40,000, LTV 80.0%');
    ok(C.ok && C.ltvNow === 60 && C.bandNow.max === 60 && C.bandNow.rate === 5.01 && C.next === null, 'C: saved more than the goal: LTV 60.0%, lowest band, no next step');
    ok(C.goal === 25000 && C.ltvGoal === 90 && C.bandGoal.rate === 5.59, 'C: goal £25,000, LTV at goal 90.0%, 5.59%');
    ok(D.ok && D.ltvNow === 93.5 && D.bandNow.max === 95 && D.next.max === 90 && D.next.more === 6405, 'D: odd figures: LTV 93.416% shows as 93.5% (rounded up), £6,405 more reaches 90% (' + JSON.stringify([D.ltvNow, D.next]) + ')');
    ok(D.goal === 28125 && D.ltvGoal === 85 && D.bandGoal.max === 85, 'D: goal £28,125, LTV at goal 85.0% sits in the up to 85% band (edge counts as inside)');
    ok(E.ok && E.loanNow === 0 && E.ltvNow === 0 && E.covered === true, 'E: savings above the price: loan £0, LTV 0.0%, covered');
    ok(!F.ok && !G.ok, 'F: no price, no check');
    ok(E.bandNow === null, 'E: covered: no example rate for a £0 loan');
    ok(R.A.source === 'Rightmove, December 2026', 'the example rates carry their source and date (' + R.A.source + ')');
  }
  // ── edges (fintech review): goal = depositTarget() at an odd %, the 90% edge, "more" is the least that reaches the band ──
  const X = await p.evaluate(() => {
    const keep = [state.target, state.depositPct]; const o = {};
    state.target = 1126; state.depositPct = 12.3; o.odd = [hbReadyCheck(1126, 0, 12.3).goal, depositTarget()];
    state.target = keep[0]; state.depositPct = keep[1];
    o.e90 = hbReadyCheck(200000, 20000, 20);
    o.pcts = [hbReadyCheck(200000, 0, 0).goal, hbReadyCheck(200000, 0, '').goal, hbReadyCheck(200000, 0, '60').goal];
    o.least = [];
    [[320000, 16000], [187500, 12345], [263333, 7777], [99999, 0], [415250, 40001]].forEach(([pr, sv]) => {
      const r = hbReadyCheck(pr, sv, 20); if (!r.next) return;
      const hit = hbReadyCheck(pr, sv + r.next.more, 20), miss = hbReadyCheck(pr, sv + r.next.more - 1, 20);
      o.least.push((hit.bandNow && hit.bandNow.max <= r.next.max) && !(miss.bandNow && miss.bandNow.max <= r.next.max));
    });
    return o;
  });
  ok(Math.abs(X.odd[0] - X.odd[1]) < 1e-9, 'goal equals depositTarget() at an odd 12.3% (' + X.odd + ')');
  ok(X.e90.ltvNow === 90 && X.e90.bandNow.max === 90 && X.e90.next.max === 85 && X.e90.next.more === 10000, '90.0% edge: inside the up to 90% band, £10,000 more reaches 85%');
  ok(X.pcts[0] === 40000 && X.pcts[1] === 40000 && X.pcts[2] === 120000, 'deposit % 0 or blank falls back to 20% like depositTarget(); "60" reads as 60%');
  ok(X.least.length === 5 && X.least.every(Boolean), '"more" is always enough, and £1 less is not (' + X.least + ')');
  ok(await p.evaluate(() => JSON.stringify(HB_RATE_BANDS) === JSON.stringify([[60, 5.01], [75, 5.33], [85, 5.41], [90, 5.59], [95, 5.91]])), 'the example rate table holds the owner-approved Rightmove figures of 5 Dec 2026');

  // ── the card for a Pro account: the user's own figures, the illustration, the FCA line ──
  const before = await p.evaluate(() => ({ ht3: localStorage.getItem('ht3'), dt: depositTarget(), saved: state.saved }));
  await apply(p, ROWS.pioneer); let c = await card(p);
  ok(c.card && c.body && !c.gate, 'Pioneer: the Mortgage ready check shows on the house tab');
  ok(/£16,000/.test(c.txt) && /5\.0%/.test(c.txt) && /£320,000/.test(c.txt), 'shows the deposit saved, its share and the price');
  ok(/95\.0%/.test(c.txt) && /80\.0%/.test(c.txt) && /£64,000/.test(c.txt), 'shows loan to value today (95.0%) and at the deposit target (£64,000, 80.0%)');
  ok(/With £16,000 more saved, loan to value would be 90%/.test(c.txt), 'says how much more reaches the next band');
  ok(/5\.91%/.test(c.txt) && /5\.41%/.test(c.txt) && /Rightmove, December 2026/.test(c.txt), 'the example rates with their source and date');
  ok(/falls in the up to 95% band: 5\.91%/.test(c.txt) && /may be out of date/.test(c.txt) && /Price less deposit saved: £304,000/.test(c.txt), 'compliance wording: band, not a current rate; may be out of date; price less deposit (not a borrowing figure)');
  ok(/An illustration, not an offer\./.test(c.txt), 'labelled "An illustration, not an offer."');
  ok(/Information only\. Not regulated by the FCA\. Not financial advice\./.test(c.txt), 'the FCA line is on the card');
  ok(!/afford|you can borrow|you could borrow|should|recommend|guarantee|income/i.test(c.txt), 'no borrowing figure, no income, no advice words (' + (c.txt.match(/afford|you can borrow|you could borrow|should|recommend|guarantee|income/i) || [''])[0] + ')');
  ok(!/—/.test(c.txt), 'no em dashes');
  await apply(p, ROWS.lifetime); c = await card(p);
  ok(c.card && c.body && !c.gate, 'Lifetime licence: the check is open');
  const after = await p.evaluate(() => ({ ht3: localStorage.getItem('ht3'), dt: depositTarget(), saved: state.saved }));
  ok(after.ht3 === before.ht3 && after.dt === 64000 && before.dt === 64000 && after.saved === 16000, 'saved data, the deposit target and the amount saved are unchanged');

  // ── a Vaulter sees the Pro gate, not the figures; a plan change shows without waiting for updateUI ──
  await p.evaluate(() => { viPaidApply({ is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false, is_founder: false, is_beta: false }); }); c = await card(p);
  ok(c.card && !c.body && c.gate, 'a drop to Vaulter hides the figures at once (no updateUI)');
  await p.evaluate(() => { viPaidApply({ is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false, is_founder: false, is_beta: false }); }); c = await card(p);
  ok(c.body && !c.gate && /95\.0%/.test(c.txt), 'an upgrade shows the figures at once (no updateUI)');
  // ── a Vaulter sees the Pro gate, not the figures ──
  await apply(p, ROWS.vaulter); c = await card(p);
  ok(c.card && !c.body && c.gate && /Mortgage ready check/.test(c.gateTxt) && /Part of Pioneer\./.test(c.gateTxt), 'Vaulter: "Part of Pioneer." in place of the check (' + c.gateTxt.replace(/\s+/g, ' ') + ')');

  // ── the card follows the house price ──
  await apply(p, ROWS.pioneer);
  await p.evaluate(() => { state.target = 200000; state.saved = 0; updateUI(); });
  c = await card(p);
  ok(/100\.0%/.test(c.txt) && /With £10,000 more saved, loan to value would be 95%/.test(c.txt) && /no example rate/i.test(c.txt), 'nothing saved: 100.0%, £10,000 more reaches 95%, no example rate above 95%');
  await p.evaluate(() => { state.target = 100000; state.saved = 150000; updateUI(); }); c = await card(p);
  ok(/Your savings cover the price/.test(c.txt) && /is 0%, so no loan and no example rate/.test(c.txt), 'covered: says so, and shows no example rate');
  await p.evaluate(() => { state.target = 320000; state.saved = 16000; updateUI(); });
  ok(p._errs.length === 0, 'no page errors (' + p._errs.join(' | ') + ')');
  await p.context().close();

  // ── Level 2 (bought): the check is for buyers, so it steps aside ──
  p = await open(b, 1100, { houseMode: 'purchased', purchase: { price: 320000, deposit: 64000, depositTarget: 64000, date: '2026-11-01' }, saved: 64000 });
  await apply(p, ROWS.pioneer); c = await card(p);
  ok(!c.card, 'Level 2 (bought): the card is hidden');
  await p.context().close();

  // ── phone: fits, no sideways scroll ──
  p = await open(b, 390); await apply(p, ROWS.pioneer); c = await card(p);
  const fit = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, r: (document.getElementById('hb-ready') || { getBoundingClientRect: () => ({ right: 0 }) }).getBoundingClientRect().right }));
  ok(c.card && c.body, '390 px: the check shows');
  ok(fit.sw <= fit.cw && fit.r <= fit.cw + 0.5, '390 px: no sideways scroll (' + JSON.stringify(fit) + ')');
  ok(p._errs.length === 0, '390 px: no page errors (' + p._errs.join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
