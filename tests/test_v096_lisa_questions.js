// v0.96 (owner, 29 Nov 2026): the House Builder deposit account asks two plain questions and calculates nothing.
//   "ask more accurate questions, and that you don't need to calculate anything. Just ask, what is the amount that you've paid in
//    total over since opening, in brackets, surrender amount ... Then just say ask the total amount to date, total updated balance
//    to date. If they've already provided that, then you don't need to ask that again."
//   Owner's answers (29 Nov 2026): a typed balance to date: "Yes, update the saved total"; the bracket: "Drop the bracket".
// Hand-worked case (the owner's own screen): Moneybox Lifetime ISA (cash), 4.5% AER, paid in £5,540 since opening.
//   old card: "Estimated 25% bonus: £1,385 on the £5,540 you paid in" (5,540 x 0.25, which assumes one tax year, so it never
//   matched the £8,445 the account really holds). New card: "Paid in since opening: £5,540 · Balance to date: £<saved total>",
//   no bonus, no paid in plus bonus (£6,925).
// Balance update (terraced £200,000, 20% deposit = £40,000; saved £5,540 from one logged deposit = 13.85%):
//   typed balance £8,445. Adjustment = 8,445 - 5,540 = +£2,905, one history entry {amount: 2905, date: today,
//   note: "Balance update from your provider", adj: 1}. Saved = 5,540 + 2,905 = £8,445 = the history's sum (5,540 + 2,905).
//   Progress 8,445 / 40,000 = 21.11%, so the 15% milestone is passed: it is latched with 0 XP (money not newly saved earns
//   no XP), the XP total does not move and the milestone reads "Balance update". Bricks laid, the saved figure and net worth
//   are exactly what a logged £2,905 deposit gives (net worth +£2,905); no habit contribution is recorded.
//   Then a logged £3,600 deposit: 8,445 + 3,600 = £12,045 = 30.11%, so the 30% milestone pays its 80 XP as before.
//   Then a typed £8,000: adjustment 8,000 - 12,045 = -£4,045, saved £8,000, history sum 8,000; XP already paid stays.
//   The same £8,000 again: no entry. £0: adjustment -£8,000, saved £0, never below zero; a negative figure is refused.
//   1. the form asks exactly "How much have you paid in, in total, since opening?" (no bracket) and "What is the total
//      balance to date?" when neither is known
//   2. a figure already known is not asked again: a stored paid in, and the balance (the saved total), show with an Edit
//      button instead; Edit opens the question with the figure prefilled
//   3. no "Estimated 25% bonus" (or any bonus figure) anywhere in the app; the gov.uk rules paragraph and the FCA line stay
//   4. figures show exactly as entered (pence kept when typed); bad input (negative, not a number) is refused
//   5. old saves load as they are; paid in rides in ht3 and the adjustment in ht3.deposits, so sync and export carry them
// Run: node tests/test_v096_lisa_questions.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const fs = require('fs');
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const VI = require('./lib/vi'), APP = process.env.VI_APP || VI.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const Q_PAID = 'How much have you paid in, in total, since opening?';
const Q_BAL = 'What is the total balance to date?';
const PRICES = { terraced: 200000, semi: 320000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 };
const SEED = (o) => {
  localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  if (localStorage.getItem('g096')) return; localStorage.setItem('g096', '1');
  localStorage.setItem('ht3', JSON.stringify(o));
};
const HIDE = '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}';
async function open(b, w, o) {
  const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: mob, hasTouch: mob });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|google\.com\/s2|supabase\.co|challenges\.cloudflare\.com/, r => r.abort());
  const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
  await p.addInitScript(SEED, o); await p.goto(APP); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
  await p.evaluate(() => { try { setSetting('view', 'adv'); } catch (e) {} showTab('house'); }); await p.waitForTimeout(600);
  await p.waitForFunction(() => !!document.getElementById('hb-dacct'), null, { timeout: 30000 }).catch(() => {});
  return p;
}
const card = (p) => p.evaluate(() => ((document.getElementById('hb-dacct') || {}).innerText || '').replace(/\s+/g, ' '));
// the deposit account form as the person sees it: which questions show, which known figures show, and their Edit buttons
const form = (p) => p.evaluate(() => {
  const o = document.getElementById('hbd-ov'), vis = e => !!e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
  const lab = id => { const l = o && o.querySelector('label[for="' + id + '"]'); return l ? { t: l.textContent.trim(), v: vis(l) && vis(document.getElementById(id)) } : null; };
  const kn = id => { const k = document.getElementById(id); return k && vis(k) ? { t: k.innerText.replace(/\s+/g, ' ').trim(), edit: !!k.querySelector('button') } : null; };
  return { has: !!o, paid: lab('hbd-paid'), bal: lab('hbd-bal'), paidVal: (document.getElementById('hbd-paid') || {}).value, balVal: (document.getElementById('hbd-bal') || {}).value,
    kPaid: kn('hbd-paid-known'), kBal: kn('hbd-bal-known'), txt: o ? o.innerText.replace(/\s+/g, ' ') : '' };
});
const base = (p) => p.evaluate(() => ({ saved: state.saved, n: (state.deposits || []).length, nw: computeNetWorth(), per: hbBrickInfo() ? hbBrickInfo().perBrick : null,
  cash: JSON.stringify(alState.cashAccounts || []), acct: state.depAcct ? JSON.parse(JSON.stringify(state.depAcct)) : state.depAcct, raw: JSON.parse(localStorage.getItem('ht3') || '{}') }));

(async () => {
  // ── 0: the text is gone from the built app, not only from one screen ──
  const src = fs.readFileSync(VI.INDEX, 'utf8');
  ok(!/Estimated 25% bonus/i.test(src) && !/estimated 25% (government )?bonus/i.test(src), 'no "Estimated 25% bonus" text anywhere in index.html');
  ok(src.includes(Q_PAID) && src.includes(Q_BAL), 'both questions are in the app with the exact wording');
  ok(!/\(surrender amount\)/i.test(src), 'the bracket is dropped: no "(surrender amount)" anywhere in index.html (owner: "Drop the bracket")');
  ok(!/which lays the bricks, stays/.test(src), 'the "Your saved total, which lays the bricks, stays" note is gone');

  const b = await chromium.launch();

  // ── 1: the owner's case, an old save (paid in stored, no balance field), saved total £8,445 ──
  const OWN = { saved: 8445, target: 320000, houseType: 'semi', depositPct: 20, prices: PRICES, deposits: [{ amount: 8445, date: '01/11/2026', acct: { t: 'lisa_cash', n: 'Moneybox', r: 4.5 } }],
    depAcct: { type: 'lisa_cash', name: 'Moneybox', rate: 4.5, paidIn: 5540 } };
  let p = await open(b, 1100, OWN), r;
  const b0 = await base(p);
  ok(b0.acct && b0.acct.paidIn === 5540 && !('balance' in b0.acct) && b0.raw.depAcct && !('balance' in b0.raw.depAcct), 'an old save with no balance field loads as it is (nothing written on load)');
  let c = await card(p);
  ok(!/bonus:/i.test(c) && !/Estimated/i.test(c) && !/£1,385/.test(c), 'the card shows no bonus estimate (' + c.slice(0, 160) + ')');
  ok(/Paid in since opening: £5,540\b/.test(c) && /Balance to date: £8,445\b/.test(c), 'the card shows both figures as entered: paid in £5,540, balance £8,445');
  ok(!/£2,905|£6,925/.test(c), 'no figure is derived from them (no £2,905 difference, no £6,925)');
  ok(/Lifetime ISA rules \((gov\.uk|GOV\.UK, read \d+ \w+ \d{4})\)/.test(c) && /£4,000/.test(c) && /£450,000/.test(c), 'the gov.uk rules paragraph stays');
  ok(/Not regulated by the FCA\. Not financial advice\./.test(c), 'the FCA line stays on the card');

  // the form: both figures are known, so neither question is asked; each shows with an Edit button
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(200);
  r = await form(p);
  ok(r.paid && !r.paid.v && r.bal && !r.bal.v, 'neither question is asked again when both figures are known (paid ' + JSON.stringify(r.paid) + ', balance ' + JSON.stringify(r.bal) + ')');
  ok(r.kPaid && /£5,540/.test(r.kPaid.t) && r.kPaid.edit && r.kBal && /£8,445/.test(r.kBal.t) && r.kBal.edit, 'the known figures show with an Edit button (' + JSON.stringify([r.kPaid, r.kBal]) + ')');
  ok(/Not regulated by the FCA\. Not financial advice\./.test(r.txt) && !/bonus/i.test(r.txt.replace(/Lifetime ISA/g, '')), 'the form keeps the FCA line and promises no bonus figure');
  // Save with nothing changed: same account, no balance copied from the saved total, saved untouched
  await p.click('#hbd-save'); await p.waitForTimeout(300);
  r = await base(p);
  ok(r.acct.paidIn === 5540 && !('balance' in r.acct) && r.saved === 8445 && r.n === b0.n, 'saving unchanged keeps paid in, adds no history entry and stores no copy of the saved total (' + JSON.stringify(r.acct) + ')');
  c = await card(p);
  ok(!/stays/.test(c) && !/lays the bricks/.test(c), 'the card has no "Your saved total ... stays" note (' + c.slice(0, 200) + ')');

  // Edit paid in: prefilled, pence kept, blank removes it
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(200);
  await p.click('#hbd-paid-known button'); await p.waitForTimeout(100);
  r = await form(p);
  ok(r.paid && r.paid.v && r.paid.t === Q_PAID && r.paidVal === '5540', 'Edit opens "' + Q_PAID + '" prefilled with £5,540');
  await p.fill('#hbd-paid', ''); await p.click('#hbd-save'); await p.waitForTimeout(300);
  r = await base(p); c = await card(p);
  ok(!('paidIn' in r.acct) && !/Paid in since opening/.test(c) && /Balance to date: £8,445\b/.test(c), 'clearing paid in removes it (an empty field is nothing, not £0 or NaN) (' + JSON.stringify(r.acct) + ')');
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(200);
  r = await form(p);
  ok(r.paid && r.paid.v && !r.kPaid, 'with paid in cleared, its question is asked again');
  await p.fill('#hbd-paid', '5540.25'); await p.click('#hbd-save'); await p.waitForTimeout(300);
  c = await card(p);
  ok(/Paid in since opening: £5,540\.25/.test(c), 'paid in shows exactly as typed, with its pence');
  ok(p._errs.length === 0, 'no page errors ' + p._errs.slice(0, 3).join(' | '));
  await p.context().close();

  // ── 1b: a typed balance to date updates the saved total, logged as a dated balance adjustment (owner, 29 Nov: "Yes, update the saved total") ──
  const UPD = { saved: 5540, target: 200000, houseType: 'terraced', depositPct: 20, prices: PRICES, deposits: [{ amount: 5540, date: '01/11/2026', acct: { t: 'lisa_cash', n: 'Moneybox', r: 4.5 } }],
    depAcct: { type: 'lisa_cash', name: 'Moneybox', rate: 4.5, paidIn: 5540 } };
  const hist = (p) => p.evaluate(() => { const d = state.deposits || [], w = (achState.wr || {}).h || {};
    return { saved: state.saved, d: JSON.parse(JSON.stringify(d)), sum: Math.round(d.reduce((a, x) => a + (+x.amount || 0), 0) * 100) / 100, xp: wrTotalXp(), h: JSON.parse(JSON.stringify(w)),
      bricks: (document.getElementById('stBricks') || {}).textContent, savedTxt: (document.getElementById('savedAmt') || {}).textContent, nw: computeNetWorth(),
      habit: JSON.stringify(state.habitLog || []), today: new Date().toLocaleDateString('en-GB'), raw: JSON.parse(localStorage.getItem('ht3') || '{}'),
      log: [...document.querySelectorAll('#logList .log-entry')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
      tg15: ((document.querySelector('#ms15 .ms-tg') || {}).textContent || '').trim(), toast: (document.getElementById('toast') || {}).textContent }; });
  const setBal = async (p, v) => { await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(150);
    if (await p.$('#hbd-bal-known button')) await p.click('#hbd-bal-known button');
    await p.fill('#hbd-bal', v); await p.click('#hbd-save'); await p.waitForTimeout(400); };
  // the reference: the same save with £2,905 laid as a deposit, so bricks, saved and net worth can be compared to a logged deposit
  let q = await open(b, 1100, UPD); await q.waitForTimeout(400);
  await q.click('#savingsInput'); await q.fill('#savingsInput', '2905'); await q.click('#btnAdd'); await q.waitForTimeout(600);
  const ref = await hist(q); await q.context().close();
  p = await open(b, 1100, UPD); await p.waitForTimeout(400);
  const h0 = await hist(p);
  ok(h0.saved === 5540 && h0.d.length === 1 && h0.h['15'] == null && h0.h['5'] === 40, 'start: saved £5,540 (13.85%), the 1% and 5% milestones paid, 15% not reached (' + JSON.stringify(h0.h) + ')');
  await setBal(p, '8445');
  let h1 = await hist(p);
  const adj = h1.d[h1.d.length - 1];
  ok(h1.saved === 8445 && h1.raw.saved === 8445, 'saving a balance of £8,445 makes the saved total £8,445, in ht3 (' + h1.saved + ')');
  ok(h1.d.length === 2 && adj.amount === 2905 && adj.date === h1.today && adj.adj === 1 && /Balance update from your provider/.test(adj.note || ''), 'one adjustment of £2,905 dated today is added to the history (' + JSON.stringify(adj) + ')');
  ok(h1.sum === h1.saved && h1.raw.deposits.length === 2, 'the history adds up to the saved total (' + h1.sum + ' = ' + h1.saved + ')');
  ok(h1.bricks === ref.bricks && h1.savedTxt === ref.savedTxt && ref.saved === 8445 && Math.abs(h1.nw - ref.nw) < 0.005 && Math.abs(h1.nw - (h0.nw + 2905)) < 0.005,
    'bricks laid, the saved figure and net worth follow exactly as for a logged £2,905 deposit (bricks ' + h1.bricks + ' vs ' + ref.bricks + ', net worth +' + Math.round(h1.nw - h0.nw) + ')');
  ok(h1.h['15'] === 0 && h1.xp === h0.xp && ref.h['15'] === 60, 'no XP for the adjustment: the 15% milestone it passes is latched at 0 XP (a logged deposit pays 60) (XP ' + h0.xp + ' -> ' + h1.xp + ')');
  ok(h1.tg15 === 'Balance update', 'the milestone reached by the balance update reads "Balance update", not "+60 XP" (' + h1.tg15 + ')');
  ok(h1.habit === h0.habit, 'no habit contribution is recorded for a balance update');
  ok(/Balance update from your provider/.test(h1.log[0] || '') && /\+£2\.9k/.test(h1.log[0] || ''), 'the log shows the adjustment in its own short format, +£2.9k (' + h1.log[0] + ')');
  c = await card(p);
  ok(/Balance to date: £8,445\b/.test(c) && /Paid in since opening: £5,540\b/.test(c) && !/stays/.test(c), 'the card shows the new balance, no "stays" note (' + c.slice(0, 200) + ')');
  ok(!('balance' in h1.raw.depAcct), 'no second copy of the balance is stored on the account: the saved total is the balance');
  // a logged deposit still pays milestone XP as before
  await p.click('#savingsInput'); await p.fill('#savingsInput', '3600'); await p.click('#btnAdd'); await p.waitForTimeout(600);
  let h2 = await hist(p);
  ok(h2.saved === 12045 && h2.h['30'] === 80 && h2.xp === h1.xp + 80 && h2.h['15'] === 0, 'a logged £3,600 deposit (to 30.11%) still pays the 30% milestone its 80 XP; the 15% stays at 0 (XP ' + h1.xp + ' -> ' + h2.xp + ')');
  // a lower balance: a negative adjustment; XP already paid stays
  await setBal(p, '8000');
  let h3 = await hist(p), adj3 = h3.d[h3.d.length - 1];
  ok(h3.saved === 8000 && adj3.amount === -4045 && adj3.adj === 1 && adj3.date === h3.today && h3.sum === 8000 && h3.d.length === 4, 'a lower balance of £8,000 adds one adjustment of -£4,045; saved £8,000 = the history sum (' + JSON.stringify(adj3) + ')');
  ok(h3.xp === h2.xp && h3.h['30'] === 80, 'XP already earned is not taken back by a lower balance (' + h3.xp + ')');
  ok(/Balance update from your provider/.test(h3.log[0] || '') && /\u2212£4\.0k/.test(h3.log[0] || ''), 'the log shows the negative adjustment with a minus sign (' + h3.log[0] + ')');
  // the same balance again: nothing added
  await setBal(p, '8000');
  let h4 = await hist(p);
  ok(h4.saved === 8000 && h4.d.length === 4, 'an equal balance adds nothing (' + h4.d.length + ' entries)');
  // pence as typed
  await setBal(p, '8000.5');
  let h5 = await hist(p);
  ok(h5.saved === 8000.5 && h5.d[h5.d.length - 1].amount === 0.5 && h5.sum === 8000.5, 'a balance with pence: adjustment £0.50, saved £8,000.50 (' + h5.saved + ')');
  // never below zero: a negative figure is refused; £0 takes the saved total to exactly £0
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(150); await p.click('#hbd-bal-known button');
  await p.fill('#hbd-bal', '-5'); await p.click('#hbd-save'); await p.waitForTimeout(200);
  r = await p.evaluate(() => ({ open: !!document.getElementById('hbd-ov'), toast: document.getElementById('toast').textContent, saved: state.saved, n: state.deposits.length }));
  ok(r.open && r.saved === 8000.5 && r.n === 5 && /balance/i.test(r.toast), 'a negative balance is refused and nothing changes (' + r.toast + ')');
  await p.fill('#hbd-bal', '0'); await p.click('#hbd-save'); await p.waitForTimeout(400);
  let h6 = await hist(p);
  ok(h6.saved === 0 && h6.sum === 0 && h6.d[h6.d.length - 1].amount === -8000.5, 'a balance of £0: adjustment -£8,000.50, saved exactly £0, never below (' + h6.saved + ')');
  ok(h6.xp === h3.xp, 'XP is unchanged by the adjustments (' + h6.xp + ')');
  ok(p._errs.length === 0, 'no page errors ' + p._errs.slice(0, 3).join(' | '));
  await p.context().close();

  // ── 2: a new account with nothing saved yet: both questions are asked, with the exact labels ──
  p = await open(b, 390, { saved: 0, target: 200000, houseType: 'terraced', depositPct: 20, prices: PRICES, deposits: [] });
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(200);
  r = await form(p);
  ok(r.paid && r.paid.v && r.paid.t === Q_PAID, 'asks "' + Q_PAID + '" (' + JSON.stringify(r.paid) + ')');
  ok(r.bal && r.bal.v && r.bal.t === Q_BAL, 'asks "' + Q_BAL + '" (' + JSON.stringify(r.bal) + ')');
  ok(!r.kPaid && !r.kBal && r.paidVal === '' && r.balVal === '', 'nothing is prefilled when nothing is known');
  await p.selectOption('#hbd-type', 'lisa_cash'); await p.fill('#hbd-paid', '1234.56'); await p.fill('#hbd-bal', '1500');
  await p.click('#hbd-save'); await p.waitForTimeout(300);
  r = await base(p); c = await card(p);
  ok(r.acct.paidIn === 1234.56 && !('balance' in r.acct) && r.saved === 1500 && r.n === 1, 'paid in saved on the account; the balance sets the saved total to £1,500 with one adjustment (' + JSON.stringify(r.acct) + ', saved ' + r.saved + ')');
  r = await p.evaluate(() => ({ d: state.deposits[0], today: new Date().toLocaleDateString('en-GB') }));
  ok(r.d.amount === 1500 && r.d.adj === 1 && r.d.date === r.today, 'the adjustment is £1,500 dated today (' + JSON.stringify(r.d) + ')');
  ok(/Paid in since opening: £1,234\.56/.test(c) && /Balance to date: £1,500\b/.test(c) && !/£1,500\.00|£308|£1,543/.test(c), 'the card shows £1,234.56 and £1,500 as entered, nothing derived (' + c.slice(0, 200) + ')');
  r = await p.evaluate(() => ({ side: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
  ok(!r.side, '390 px: no sideways scroll');
  ok(p._errs.length === 0, 'no page errors ' + p._errs.slice(0, 3).join(' | '));
  await p.context().close();

  // ── 3: saved total known (from Lay the bricks or the onboarding pot), no account yet: the balance is not asked ──
  p = await open(b, 1100, { saved: 6000, target: 200000, houseType: 'terraced', depositPct: 20, prices: PRICES, deposits: [{ amount: 6000, date: '08/11/2026', acct: { t: 'lisa_cash', n: '', r: 4.5 } }], depAcct: { type: 'lisa_cash', name: '', rate: 4.5 } });
  c = await card(p);
  ok(/Balance to date: £6,000\b/.test(c) && !/Paid in since opening/.test(c) && !/bonus/i.test(c.replace(/the bonus is 25% of it/, '')), 'onboarding pot: the card shows the balance to date from the saved total and no bonus (' + c.slice(0, 200) + ')');
  await p.evaluate(() => hbOpenDepAcct()); await p.waitForTimeout(200);
  r = await form(p);
  ok(r.bal && !r.bal.v && r.kBal && /£6,000/.test(r.kBal.t) && r.kBal.edit && r.balVal === '6000', 'the saved total is prefilled as the balance and its question not shown (' + JSON.stringify(r.kBal) + ')');
  ok(r.paid && r.paid.v && r.paid.t === Q_PAID && !r.kPaid, 'paid in is still asked, since it is not known');
  ok(p._errs.length === 0, 'no page errors ' + p._errs.slice(0, 3).join(' | '));
  await p.context().close();

  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
