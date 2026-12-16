// Deck v5 scenario model (tools/deck5_model.js, docs/briefs/DECK5_MODEL.md).
// Owner go, 13 Dec 2026: model both forecasts and show a consumer-only case. Docs and a model only.
//   1. the model reproduces the v2 plan exactly (revenue 16,900 / 59,000 / 196,000, net -600 / 0 / 6,000)
//   2. v3 is reconciled: same consumer line, partner line 52,500 / 625,000, 20 licences
//   3. unit economics match docs/research/cost_to_serve.md (5.66 / 4.66, 0.021 / 0.24, 8 and 10 payers)
//   4. scenario maths: 0% partner is the consumer-only case, a delay never raises revenue, 2% never beats 4%
//   5. missing inputs stay PLACEHOLDER [NEEDS PETE]; nothing is guessed
//   6. the doc matches the script, and the truth rules hold (no "paying customers", no em dashes, no names)
//   7. W2 additions: scenario table, runway claim test, unit economics, path to profit, reconciliation list, determinism, labels
const fs = require('fs');
const path = require('path');
const m = require('../tools/deck5_model.js');

let failed = 0;
function ok(cond, msg) { if (cond) console.log('ok   ' + msg); else { failed++; console.log('FAIL ' + msg); } }
function near(a, b, tol, msg) { ok(Math.abs(a - b) <= (tol == null ? 0.5 : tol), msg + ' (got ' + a + ', want ' + b + ')'); }

// 1. v2 plan reproduced exactly
const plan = m.scenario({});
[16900, 59000, 196000].forEach((v, y) => near(plan.revY[y], v, 0.5, 'v2 revenue Y' + (y + 1)));
[17500, 59000, 190000].forEach((v, y) => near(plan.costY[y], v, 0.5, 'v2 costs Y' + (y + 1)));
[-600, 0, 6000].forEach((v, y) => near(plan.netY[y], v, 0.5, 'v2 net Y' + (y + 1)));
[14400, 33000, 96000].forEach((v, y) => near(plan.consumerY[y], v, 0.5, 'v2 consumer Y' + (y + 1)));
[2500, 26000, 100000].forEach((v, y) => near(plan.partnerY[y], v, 0.5, 'v2 partner Y' + (y + 1)));
ok(m.otherDerived().join() === '4500,11000,10000', 'other (derived) costs are the gap to the plan totals');

// 2. v3 reconciliation
const rc = m.reconciliation();
ok(rc.v3ConsumerY1 === 14400 && rc.v3ConsumerY3 === 96000, 'v3 consumer line equals v2 (derived)');
near(rc.v2Share[2], 0.51, 0.005, 'v2 Y3 partner share is 51%');
near(rc.v3ShareY3, 0.867, 0.001, 'v3 Y3 partner share is 87%');
ok(rc.gapY3 === 525000 && rc.gapY1 === 50000, 'partner gap Y1 50,000 and Y3 525,000');
near(rc.v3PerLicenceY3, 31250, 0.5, 'v3 partner revenue per licence');
ok(m.INPUTS.v3.b2bY2 === null && m.INPUTS.v3.costs === null, 'v3 Year 2 and costs are not invented');

// 2b. Business Plan v3 as shown in the live deck is the reference scenario
const bp = m.INPUTS.bp3;
ok(bp.base.join() === '6160,55068,118270', 'BP v3 base revenue 6,160 / 55,068 / 118,270');
ok(bp.best.join() === '20793,141137,429814', 'BP v3 best revenue 20,793 / 141,137 / 429,814');
ok(bp.subs.join() === '101,318,580' && bp.partnerUsers[1] === 833 && bp.partnerUsers[2] === 4500, 'BP v3 subscribers and partner-funded users');
ok(bp.costY3 === 149822 && bp.base[2] - bp.costY3 === -31552, 'BP v3 Y3 costs 149,822, net -31,552 (does not break even)');
const sp = m.bp3Split();
near(sp.partner, 88702.5, 0.01, 'Y3 partner line is 75% of 118,270');
near(sp.partner + sp.consumer, 118270, 0.001, 'Y3 consumer plus partner equals the base revenue');
const b100 = m.bp3Scenario({}), b0 = m.bp3Scenario({ share: 0 }), b0low = m.bp3Scenario({ share: 0, conv: 0.02 });
near(b100.revenue, 118270, 0.5, 'BP v3 scenario at 100% partner and 4% reproduces the deck Y3 revenue');
near(b100.net, -31552, 0.5, 'BP v3 scenario reproduces the deck Y3 net');
near(b0.revenue, sp.consumer, 0.001, 'consumer-only is the derived consumer line');
near(b0low.revenue, sp.consumer / 2, 0.001, '2% halves the consumer line');
let monotone = true;
for (const c of [0.04, 0.02]) for (const sh of [0, 0.25, 0.5, 1]) for (const d of [0, 6, 12]) {
  const r = m.bp3Scenario({ conv: c, share: sh, delay: d });
  if (r.net >= 0) monotone = false;                       // no partner or delay case breaks even in Y3
  if (r.revenue > m.bp3Scenario({ conv: c, share: sh }).revenue + 1e-9) monotone = false;
}
ok(monotone, 'no BP v3 Year 3 case breaks even, and a delay never raises revenue');
near(m.bp3BreakEvenPartnerMultiple(0.04), (149822 - sp.consumer) / sp.partner, 1e-9, 'partner multiple needed to break even in Y3');
ok(m.bp3BreakEvenPartnerMultiple(0.04) > 1.3 && m.bp3BreakEvenPartnerMultiple(0.04) < 1.4, 'about 1.36 times the base partner line');
ok(m.INPUTS.bp3CostsY1Y2 === null && m.INPUTS.bp3SplitY2 === null && m.INPUTS.bp3BestCosts === null, 'BP v3 Y1/Y2 costs, Y2 split and best costs are not invented');
const rendered = m.render();
ok(/Reference scenario: Business Plan v3/.test(rendered) && rendered.indexOf('Reference scenario') < rendered.indexOf('Appendix'), 'BP v3 leads, older plans are in the appendix');

// 3. unit economics
const u = m.unitEconomics();
near(u.rows[0].net, 5.66, 1e-9, 'net of Stripe 5.66');
near(u.rows[1].net, 4.66, 1e-9, 'net of Stripe 4.66 once VAT-registered');
near(m.INPUTS.ctsTypical, 0.021, 1e-9, 'cost to serve typical 0.021');
near(m.INPUTS.ctsHeavy, 0.24, 1e-9, 'cost to serve heavy 0.24');
ok(m.INPUTS.fixedLow === 37.5 && m.INPUTS.fixedHigh === 45, 'fixed infrastructure 37.50 to 45');
ok(u.breakEvenPayers[0].high === 8 && u.breakEvenPayers[1].high === 10, 'payers to cover 45 a month: 8 and 10 (cost_to_serve.md 4d)');

// 4. scenario maths
const co4 = m.scenario({ share: 0 });
[14400, 33000, 96000].forEach((v, y) => near(co4.revY[y], v, 0.5, 'consumer-only (partner 0%) revenue Y' + (y + 1)));
const co2 = m.scenario({ share: 0, conv: 0.02 });
near(co2.revY[2], 48000, 0.5, '2% halves the payer line in Y3');
near(co2.revY[0], 14400 - (14400 - 8940) / 2, 0.5, '2% halves payer revenue but not Founding Members in Y1');
for (const s of [0, 0.25, 0.5, 1]) for (const d of [0, 6, 12]) {
  const a = m.scenario({ share: s, delay: d }), b = m.scenario({ share: s, delay: d, conv: 0.02 });
  const base = m.scenario({ share: s });
  ok(b.revY.every((v, i) => v <= a.revY[i] + 1e-6), '2% never beats 4% (share ' + s + ', delay ' + d + ')');
  ok(a.revY.every((v, i) => v <= base.revY[i] + 1e-6), 'delay never raises revenue (share ' + s + ', delay ' + d + ')');
}
const half = m.scenario({ share: 0.5 }), full = m.scenario({ share: 1 });
near(half.partnerY[2], full.partnerY[2] / 2, 0.5, 'partner 50% is half of 100%');
ok(m.scenario({ share: 1, delay: 12 }).partnerY[0] === 0, 'a 12-month delay leaves no partner revenue in Y1');
near(m.scenario({ share: 1, delay: 12 }).partnerY[1], 2500, 0.5, 'a 12-month delay moves Y1 partner revenue into Y2');
ok(plan.breakEven != null && plan.net[plan.breakEven - 1] >= 0 && (plan.breakEven === 1 || plan.net[plan.breakEven - 2] < 0), 'break-even month is the first month of a sustained non-negative run');
ok(co4.breakEven == null, 'consumer-only does not break even inside 36 months on the plan cost base');
ok(plan.peakDeficit >= 0 && co4.peakDeficit > plan.peakDeficit, 'opening cash needed is higher with less partner revenue');
ok(plan.raiseHeadroom > 0 && plan.raiseHeadroom <= m.INPUTS.raise, 'raise headroom is positive and no more than the raise');
// month labels: month 1 is Dec 2026, month 4 is Mar 2027
ok(m.monthLabel(1) === 'M1 (Dec 2026)' && m.monthLabel(4) === 'M4 (Mar 2027)' && m.monthLabel(36) === 'M36 (Nov 2029)', 'month labels');

// 5. missing inputs stay placeholders
['openingCash', 'currentMonthlyBurn', 'staffPlan', 'churn', 'partnerPipeline', 'vatStatus', 'activePerPartner', 'signupsPerMonth', 'b2bTimingInYear', 'raiseHires']
  .forEach(k => ok(m.INPUTS[k] === null, 'input ' + k + ' is null (PLACEHOLDER), not guessed'));
const text = m.render();
ok(text.includes('PLACEHOLDER [NEEDS PETE]'), 'output prints PLACEHOLDER [NEEDS PETE]');
ok(m.scenario({}).runwayNoRaise === null, 'runway is not computed without cash on hand');
ok(/needs P1/.test(text), 'runway column points at the cash placeholder');

// 6. the doc matches the script, and the truth rules hold
const doc = fs.readFileSync(m.DOC, 'utf8');
ok(doc === m.writeDoc(), 'DECK5_MODEL.md generated block is in sync (run node tools/deck5_model.js --write)');
const both = doc + '\n' + fs.readFileSync(path.join(__dirname, '..', 'tools', 'deck5_model.js'), 'utf8');
ok(!/paying customers/i.test(both), 'never "paying customers"');
ok(!/—/.test(both), 'no em dashes');
ok(!/–/.test(doc), 'no en dashes in the doc');
ok(!/slava|nausheen|matt black|eligent/i.test(both), 'no investor, adviser or deal names');
ok(!/sk-[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{20,}|service_role|RESEND_API_KEY|PIN_PEPPER/.test(both), 'no secrets');
ok(doc.includes('Not regulated by the FCA. Not financial advice.'), 'FCA line present');
ok(/2 customers on paid plans, in their free trial/.test(doc), 'truth-rule wording for the two trials');
ok(/No partner claim until one is agreed in writing/.test(doc), 'no partner claim rule stated');
ok(/Revenue to date is £0/.test(doc), 'revenue to date stated as £0');
ok(/investor feedback/.test(doc), 'says "investor feedback"');


// 7. W2: scenario table, runway claim, unit economics, path to profit, reconciliation
// 7a. the Year 2 bounds and the monthly engine reproduce the deck year totals exactly
const y2 = m.bp3Y2Consumer();
ok(y2.lo < y2.hi && y2.lo > 0 && y2.hi < 55068, 'Year 2 consumer bounds sit inside Year 2 revenue');
near(m.bp3Rps().y1, 6160 / 101, 1e-9, 'revenue per year-end subscriber, Year 1');
for (const bd of ['lo', 'hi']) for (const mode of ['stress', 'lean']) {
  const r = m.bp3Run({}, bd, mode);
  [6160, 55068, 118270].forEach((v, y) => near(r.revY[y], v, 0.01, 'base run reproduces deck revenue Y' + (y + 1) + ' (' + bd + ', ' + mode + ')'));
  near(r.costY[2], 149822, 0.01, 'Year 3 costs are the deck figure (' + bd + ', ' + mode + ')');
  near(r.consY[0] + r.partY[0], 6160, 0.01, 'Year 1 is all consumer (' + bd + ')');
}
near(m.bp3Run({}, 'lo', 'stress').costY[0], 149822, 0.01, 'stress path: Year 1 costs equal the Year 3 rate');
near(m.bp3Run({}, 'lo', 'lean').costY[0], 17500 * 149822 / 190000, 0.01, 'lean path: Year 1 costs follow the lean shape');
// 7b. every case: no break-even, delay never raises revenue, 2% never beats 4%, 12 months never beats 6
let bad = 0;
for (const bd of ['lo', 'hi']) for (const c of [0.04, 0.02]) for (const sh of [0, 0.25, 0.5, 1]) {
  const r0 = m.bp3Run({ conv: c, share: sh }, bd, 'stress');
  const r6 = m.bp3Run({ conv: c, share: sh, delay: 6 }, bd, 'stress'), r12 = m.bp3Run({ conv: c, share: sh, delay: 12 }, bd, 'stress');
  if (r6.revY.reduce((a, v) => a + v, 0) > r0.revY.reduce((a, v) => a + v, 0) + 1e-6) bad++;
  if (r12.revY.reduce((a, v) => a + v, 0) > r6.revY.reduce((a, v) => a + v, 0) + 1e-6) bad++;
  if (c === 0.02 && m.bp3Run({ conv: 0.04, share: sh }, bd, 'stress').revY[2] < r0.revY[2]) bad++;
  for (const mode of ['stress', 'lean']) if (m.bp3Run({ conv: c, share: sh }, bd, mode).breakEven !== null) bad++;
}
ok(bad === 0, 'delay never raises revenue, 2% never beats 4%, no case breaks even in 36 months');
const row50 = m.bp3Row({ share: 0.5 });
near(row50.rev[2].lo, 118270 - 88702.5 / 2, 0.01, 'partner 50% halves the Year 3 partner line');
near(m.bp3Row({ share: 0 }).rev[2].lo, 29567.5, 0.01, 'partner 0% is the consumer line');
const d6 = m.bp3Row({ delay: 6 });
ok(d6.rev[2].lo < 118270 && d6.rev[2].hi >= d6.rev[2].lo, 'a 6-month delay lowers Year 3 revenue and gives an ordered range');
near(m.bp3Row({ delay: 12 }).rev[0].lo, 6160, 0.01, 'a delay leaves Year 1 (all consumer) alone');
near(m.bp3Row({ share: 0, conv: 0.02 }).rev[0].lo, 3080, 0.01, 'consumer only at 2% halves Year 1');
// 7c. runway claim
const rt = m.runwayTest();
near(rt.impliedBurn, 7812.5, 1e-9, 'the 32 month claim implies a burn of 7,812.50 a month');
near(rt.impliedAnnual, 93750, 1e-9, 'implied burn is 93,750 a year');
ok(rt.bounds.lo.stressRunway === 27 && rt.bounds.hi.stressRunway === 27, 'on the stress path 250,000 lasts 27 months, not 32');
ok(rt.bounds.lo.leanRunway === 36, 'on the lean path 250,000 lasts the full 36 months');
near(rt.bounds.lo.impliedMonthlyCost, (250000 + rt.bounds.lo.revToClaim) / 32, 1e-9, 'costs that make 250,000 last exactly 32 months');
ok(rt.bounds.lo.impliedMonthlyCost / rt.y3Monthly > 0.95 && rt.bounds.lo.impliedMonthlyCost / rt.y3Monthly < 0.99, '32 months needs costs at about 97% of the Year 3 rate from day one');
// plug the implied cost back in: cash must last exactly 32 months
{
  const c = rt.bounds.lo.impliedMonthlyCost, base = m.bp3Run({}, 'lo', 'stress');
  const cum = base.rev.map((v, i, a) => a.slice(0, i + 1).reduce((x, y) => x + y, 0) - c * (i + 1));
  near(cum[31], -250000, 0.01, 'at the implied cost the cash is gone at month 32');
  ok(m.runwayMonths(cum, 250000) === 31 || m.runwayMonths(cum, 250000) === 32, 'runway at the implied cost is 32 months');
}
const rtText = m.render();
ok(/Verdict: not supported by the repo/.test(rtText), 'runway verdict says plainly that it is not supported');
ok(/runway to be confirmed/i.test(rtText), 'runway section recommends "runway to be confirmed" until burn is supplied');
ok(m.runwayMonths([-10, -20, -300], 100) === 2 && m.runwayMonths([-10, -20], 100) === 36, 'runwayMonths counts full months before cash runs out');
// smaller closes run out sooner on the stress path
const rr = m.bp3Row({}).runway.stress;
ok(rr[100000] < rr[150000] && rr[150000] < rr[250000], 'a smaller raise never lasts longer');
// 7d. unit economics
near(m.stripeNetFor(5.99, false), 5.66, 0.005, 'fee formula reproduces net of Stripe 5.66');
near(m.stripeNetFor(5.99, true), 4.66, 0.005, 'fee formula reproduces net of Stripe 4.66 when VAT-registered');
near(5.99 - m.stripeNetFor(5.99, false) - 0.33, 0, 0.005, 'fee formula reproduces the 0.33 fee');
near(49.99 - m.stripeNetFor(49.99, false), 1.30, 0.005, 'fee formula reproduces the 1.30 annual fee');
const pts = m.pricePoints();
ok(pts.length === 6 && pts.every(p => p.net < p.price && p.netVat < p.net), 'six price points, VAT-registered net below net below price');
near(pts.find(p => p.price === 5.99).contribution, 5.66 - 0.021, 0.005, 'contribution per payer at 5.99 after typical cost to serve');
ok(/£37\.50/.test(rtText) && /£45\.00/.test(rtText) && /£0\.24/.test(rtText), 'unit economics cite infrastructure and heavy cost to serve');
const pb = m.paybackRows();
near(pb[0].perPayer, 400, 1e-9, 'illustrative acquisition cost per payer, low (16 / 4%)');
near(pb[1].perPayer, 775, 1e-9, 'illustrative acquisition cost per payer, high (31 / 4%)');
near(m.churnRows()[1].lifetime, (5.66 - 0.021) / 0.05, 1e-9, 'lifetime contribution at 5% churn is a sensitivity, arithmetic only');
ok(m.INPUTS.churn === null && m.INPUTS.actualCac === null, 'churn and acquisition cost stay null (PLACEHOLDER)');
// 7e. path to profit
const pp = m.pathToProfit();
ok(pp.needed === 2215 && pp.neededVat === 2692, 'consumer-only break-even needs 2,215 subscribers (2,692 if VAT-registered)');
near(pp.multipleOfPlan, 2215 / 449, 1e-9, 'multiple of the plan average subscribers in Year 3');
ok(Math.abs(pp.modelledConsumerY3 - pp.deckConsumerY3) / pp.deckConsumerY3 < 0.05, 'unit figures and the plan consumer line agree within 5%');
ok(pp.extraSubsForGap === 467, '467 more average subscribers would close the Year 3 gap on the plan');
let mono = true;
for (let i = 1; i < pp.grid.length; i++) { const a = pp.grid[i - 1], b = pp.grid[i]; if (!(b.s599 < a.s599 && b.s399 < a.s399 && b.s999 < a.s999)) mono = false; }
for (const g of pp.grid) if (!(g.s999 < g.s599 && g.s599 < g.s599v && g.s599v < g.s399 * 10 && g.s599 < g.s399)) mono = false;
ok(mono, 'sensitivity grid: a lower cost base or a higher price needs fewer subscribers; VAT needs more');
ok(m.subscribersNeeded(149822, 5.639) === 2215, 'subscribersNeeded rounds up');
ok(Math.round(pp.monthsAtDeckSignups) === 92, 'at 600 sign-ups a month and 4%, 2,215 payers takes about 92 months with no churn');
// 7f. reconciliation
const R = m.RECON;
ok(R.length >= 18 && R.every(r => r.length === 5 && r.every(c => String(c).trim().length > 0)), 'reconciliation rows have five filled cells');
const acc = R.find(r => /^Accounts/.test(r[0]));
ok(acc && /15 accounts/.test(acc[1]) && /16 accounts/.test(acc[1]) && /^\*\*15 accounts/.test(acc[2]), 'accounts 15 and 16 both listed, canonical is 15');
ok(R.every(r => /^\*\*.+\*\*|\*\*/.test(r[2])), 'every row recommends one canonical value in bold');
ok(['Forecast: Year 1, 2, 3 revenue', 'Year 3 costs', 'Runway', 'The raise', 'Price of the consumer plan', 'Customers and revenue today'].every(t => R.some(r => r[0] === t)), 'forecast, costs, runway, raise, price and customers are reconciled');
ok(R.find(r => r[0] === 'Year 3 costs')[2] === '**£149,822**', 'canonical Year 3 costs are 149,822');
ok(/2 customers on paid plans, in their free trial/.test(R.find(r => r[0] === 'Customers and revenue today')[2]), 'canonical customer wording');
// 7g. labels, determinism, no invented figure
const gen = m.render();
const heads = gen.match(/^### .+$/gm) || [];
const labels = gen.match(/^\*Model output, not trading data\.\*$/gm) || [];
ok(heads.length >= 7 && labels.length === heads.length, 'every section carries the "Model output, not trading data" label (' + labels.length + ' of ' + heads.length + ')');
ok(/^\*\*MODEL OUTPUT, NOT TRADING DATA/.test(gen), 'the output opens with the label');
ok(m.render() === m.render(), 'render is deterministic');
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'deck5_model.js'), 'utf8');
ok(!/Math\.random|new Date|Date\.now|require\('(https?|net|child_process)'\)/.test(src), 'script uses no clock, randomness or network');
ok(/\[NEEDS PETE\]/.test(gen) && (gen.match(/\[NEEDS PETE\]/g) || []).length > 30, 'unknown costs print as [NEEDS PETE]');
ok(/current monthly burn is \[NEEDS PETE\]/.test(gen), 'the current monthly burn is a placeholder, not a figure');
ok(/Costs Y1 \/ Y2 \/ Y3/.test(gen) && /\[NEEDS PETE\] \/ \[NEEDS PETE\] \/ £149,822/.test(gen), 'scenario table shows Year 1 and Year 2 costs as placeholders');
ok(/Year 3 net/.test(gen) && /Break-even month/.test(gen) && /Monthly net in month 36/.test(gen), 'scenario table has net and break-even columns');


// 8. Growth and exposure scenario (consumer only, assumptions, no agreement implied)
const bef = m.breakEvenFixed();
ok(bef.atStripe === 2206 && bef.atStripeVat === 2679 && bef.plan === 580, 'fixed-cost break-even: about 2,206 subscribers (2,679 if VAT-registered) against the plan 580');
near(bef.multiple, 149822 / (5.66 * 12) / 580, 1e-9, 'break-even multiple of the plan subscribers');
near(m.growthSubs(600, 0.04, 12), 600 * 6.5 * 0.04, 1e-9, 'sign-ups ramp: 6.5 months of the monthly figure by month 12');
near(m.growthSubs(600, 0.04, 36), 600 * 30.5 * 0.04, 1e-9, 'sign-ups ramp then hold: 30.5 months of the monthly figure by month 36');
ok(JSON.stringify(m.INPUTS.exposure.map(e => e[1])) === '[600,1200,1800]', 'exposure levels are 600, double and triple');
ok(JSON.stringify(m.INPUTS.growthConv) === '[0.02,0.04,0.06]' && JSON.stringify(m.INPUTS.extraMarketing) === '[0,10000,25000]', 'conversion 2/4/6% and extra marketing 0/10,000/25,000');
const g0 = m.growthScenario({ signups: 600, conv: 0.04 }), g1 = m.growthScenario({ signups: 600, conv: 0.04, extra: 10000 });
near(g0.net - g1.net, 10000, 1e-6, 'extra marketing lowers Year 3 net pound for pound');
near(g0.costs, 149822, 1e-9, 'extra marketing defaults to 0, costs are the deck Year 3 costs');
let gm = true;
for (const sg of [600, 1200, 1800]) for (const cv of [0.02, 0.04, 0.06]) {
  const a = m.growthScenario({ signups: sg, conv: cv });
  if (m.growthScenario({ signups: sg * 2, conv: cv }).net <= a.net || m.growthScenario({ signups: sg, conv: cv + 0.02 }).net <= a.net) gm = false;
}
ok(gm, 'more sign-ups or higher conversion always improves Year 3 net');
ok(m.growthScenario({ signups: 600, conv: 0.04 }).net < 0, 'at the plan sign-up pace consumer only still loses money in Year 3');
ok(/UNAGREED UPSIDE/.test(gen) && /No agreement, partnership, marketing support or programme place exists/.test(gen), 'upside row says nothing is agreed');
ok(/mutual NDA with an innovation-lab programme was signed on 14 Dec 2026/.test(gen) && !/football|club innovation/i.test(gen + doc), 'only the NDA is stated, no organisation named');
ok(/\[U\] Finding, not a conclusion/.test(gen) && /\[U\] = unverified/.test(gen), 'payback check is tagged [U] and framed as a finding');
ok(/Payback is roughly 71 to 137 months/.test(gen) && /£400 to £775/.test(gen), 'payback 71 to 137 months at 400 to 775 pounds per subscriber');
ok(/fixed-cost approximation/i.test(gen), 'break-even is stated as a fixed-cost approximation');
ok(/### 6\. Growth and exposure scenario/.test(gen) && /### 7\. Reconciliation/.test(gen) && /### 8\. Every assumption/.test(gen), 'sections renumbered');

if (failed) { console.log('FAILURES ' + failed); process.exit(1); }
console.log('ALL OK');
