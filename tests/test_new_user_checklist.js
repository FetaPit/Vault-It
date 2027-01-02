// New-user to-do list and keys date button (owner, 27 Dec 2026: "Need to create a to do list for a user when joining and a prompt
// button once a user has completed the budget so the user can have their keys date based on their figures"). The card leads with
// one next step, ticks from saved data, goes when finished or hidden, and only gives a date when every figure it needs is there.
// Run: node tests/test_new_user_checklist.js
require('./lib/vi');
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const errs = [];

async function open(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, reducedMotion: 'reduce' });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|challenges\.cloudflare\.com|supabase\.co|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(o.now || '2027-01-15T12:00:00')); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript((d) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
    localStorage.setItem('vi_declined_demo', 'true');
    localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 864e5 }));
    localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', goal: '2' }));
    for (const k in d) localStorage.setItem(k, JSON.stringify(d[k]));
  }, o.data || {});
  await p.goto(APP); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
  await p.evaluate(() => showTab('overview')); await p.waitForTimeout(500);
  return p;
}
const read = (p) => p.evaluate(() => {
  const vis = (s) => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); };
  const txt = (s) => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
  return { card: vis('#vi-start'), list: vis('#vi-start-list'), lead: txt('#vi-start-lead'), go: vis('#vi-start-go'), btn: vis('#vi-keys-btn'), out: txt('#vi-keys-out'),
    all: txt('#vi-start'), open: !!(document.querySelector('#vi-start-all') || {}).open, done: document.querySelectorAll('#vi-start-all li.done').length,
    rows: document.querySelectorAll('#vi-start-all li').length, tab: (document.querySelector('.tab-panel.active') || {}).id,
    side: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
});
const DATE = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20\d\d\b/;
const inc = { income: [{ id: 1, name: 'Take-home', amount: 2000, cat: 'salary' }], expenses: [] };
const budget = { income: inc.income, expenses: [{ id: 2, name: 'Rent', amount: 1500, type: 'ce', category: 'necessity' }] };
const home = { saved: 0, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [], prices: { terraced: 240000 } };
const noDebt = Object.assign({ manual: { noDebt: true } }, budget);

(async () => {
  const b = await chromium.launch();
  // 1 a new user: one next step, the rest folded, no keys button yet
  let p = await open(b); let s = await read(p);
  ok(s.card && s.list && /take-home/i.test(s.lead) && s.go, '1 empty account: the card leads with take-home pay (' + s.lead + ')');
  ok(!s.open && s.rows === 4 && s.done === 0, '1 the four steps are folded away, none ticked (' + s.rows + '/' + s.done + ')');
  ok(!s.btn && !DATE.test(s.all), '1 no keys button and no date before the budget');
  ok(/Not regulated by the FCA\. Not financial advice\./.test(s.all), '1 the FCA line is on the card');
  ok(s.all.indexOf('—') < 0, '1 no em dash');
  ok(!s.side, '1 no sideways scroll at 390');
  await p.click('#vi-start-go'); await p.waitForTimeout(300);
  ok((await read(p)).tab === 'tab-budget', '1 the button opens the Budget');
  // 2 income only
  p = await open(b, { data: { pos_ov1: inc } }); s = await read(p);
  ok(/spending/i.test(s.lead) && s.done === 1 && !s.btn, '2 with income only the next step is spending, no button (' + s.lead + ')');
  // 3 budget done, debts and home missing: the button names them and gives no date
  p = await open(b, { data: { pos_ov1: budget } }); s = await read(p);
  ok(s.btn && !s.out && s.done === 2 && /debts/i.test(s.lead), '3 budget done: the keys button shows, the next step is debts (' + s.lead + ')');
  await p.click('#vi-keys-btn'); await p.waitForTimeout(200); s = await read(p);
  ok(/still needed/i.test(s.out) && /debt/i.test(s.out) && /home/i.test(s.out) && !DATE.test(s.out), '3 it says what is missing and shows no date (' + s.out + ')');
  // 4 everything there: the app's own keys date, on the user's deposit percentage
  p = await open(b, { data: { pos_ov1: noDebt, ht3: home } }); s = await read(p);
  ok(!s.list && s.btn, '4 all four done: the list goes, the keys button stays');
  await p.click('#vi-keys-btn'); await p.waitForTimeout(200); s = await read(p);
  // £48,000 deposit / £500 spare = 96 months, 2 months for the £1,000 starter fund, 3 to apply
  const exp = await p.evaluate(() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 101); return { mine: jrnyFmtDate(d), app: jrnyFmtDate(jrnyKeysDate()), dep: jrnyDepositTarget(), hb: depositTarget() }; });
  ok(exp.dep === 48000 && exp.dep === exp.hb, '4 the keys date deposit is the House Builder one, 20% (' + exp.dep + ')');
  ok(s.out.indexOf(exp.app) >= 0 && exp.app === exp.mine, '4 the date is jrnyKeysDate, 101 months on (' + exp.app + ' / ' + exp.mine + ')');
  ok(/£2,000/.test(s.out) && /£1,500/.test(s.out) && /£240,000/.test(s.out) && /20% deposit/.test(s.out) && /£48,000/.test(s.out), '4 the figures used are shown');
  ok(!s.side, '4 no sideways scroll with the date up');
  await p.reload(); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
  await p.evaluate(() => showTab('overview')); await p.waitForTimeout(400); s = await read(p);
  ok(s.out.indexOf(exp.app) >= 0, '4 after a reload the date is still there');
  // 5 the user's own percentage moves it
  p = await open(b, { data: { pos_ov1: noDebt, ht3: Object.assign({}, home, { depositPct: 10 }) } }); await p.click('#vi-keys-btn'); s = await read(p);
  ok(/10% deposit/.test(s.out) && /£24,000/.test(s.out) && s.out.indexOf(exp.app) < 0, '5 a 10% deposit gives an earlier date (' + s.out.slice(0, 60) + ')');
  // 6 nothing left over: no date
  p = await open(b, { data: { pos_ov1: { income: inc.income, expenses: [{ id: 2, name: 'Rent', amount: 2100, type: 'ce' }], manual: { noDebt: true } }, ht3: home } });
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out) && /left over/i.test(s.out), '6 spending over income: no date, and it says why (' + s.out + ')');
  // 6b minimum payments take more than is left: no date
  p = await open(b, { data: { pos_ov1: Object.assign({ manual: { debtsMapped: true } }, budget), ht3: home, pos_debt1: { debts: [{ id: 1900000000000, name: 'Card', balance: 9000, original: 9000, rate: 20, min: 600, type: 'credit' }] } } });
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out) && /minimum payments/i.test(s.out), '6b minimum payments above what is left: no date (' + s.out + ')');
  // 7 debts listed but the list not confirmed
  p = await open(b, { data: { pos_ov1: budget, ht3: home, pos_debt1: { debts: [{ id: 1900000000000, name: 'Card', balance: 900, original: 900, rate: 20, min: 30, type: 'credit' }] } } });
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out) && /tick/i.test(s.out), '7 unconfirmed debt list: asks for the tick, no date (' + s.out + ')');
  // 7b a saved house nobody chose (a deposit pot alone) is not a home; setting its price is
  p = await open(b, { data: { pos_ov1: noDebt, ht3: { saved: 500, target: 200000, houseType: 'terraced', depositPct: 20, deposits: [] } } });
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out) && /home you are saving for/i.test(s.out), '7b the untouched £200,000 home gives no date (' + s.out + ')');
  await p.evaluate(() => showTab('house')); await p.waitForTimeout(600); await p.click('#btnSP'); await p.evaluate(() => showTab('overview')); await p.waitForTimeout(500); s = await read(p);
  ok(DATE.test(s.out) && /£200,000/.test(s.out), '7b once the price is set there is a date (' + s.out.slice(0, 80) + ')');
  // 7c a choice goes with the house: a financial reset clears it, and a value typed at sign-up does not outlive the house figures
  p = await open(b, { data: { ht3: { saved: 0, target: 200000, houseType: 'terraced', depositPct: 20, deposits: [], homeChosen: true } } }); p.on('dialog', d => d.accept());
  await Promise.all([p.waitForEvent('load', { timeout: 20000 }), p.evaluate(() => resetVaultData())]); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => !state.homeChosen), '7c Reset financial data clears the home choice');
  p = await open(b, { data: { pos_ov1: noDebt, vi_user: { name: 'T', email: 't@t.com', goal: '2', house: 240000 } } });
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out) && /home you are saving for/i.test(s.out), '7c a home typed at sign-up does not outlive the house figures (' + s.out + ')');
  // 7d sign-up: a tile alone counts; a deposit pot alone does not, and neither does any later save of the untouched house
  const signed = { name: 'T', email: 't@t.com', goal: '2', house: 0, checkin: { day: 1 } };
  const dflt = { saved: 0, target: 200000, houseType: 'terraced', depositPct: 20, deposits: [] };
  p = await open(b, { data: { pos_ov1: noDebt, vi_user: signed, ht3: Object.assign({ homeChosen: true }, dflt) } }); await p.click('#vi-keys-btn'); s = await read(p);
  ok(DATE.test(s.out), '7d a terraced tile tapped at sign-up gives a date (' + s.out.slice(0, 60) + ')');
  p = await open(b, { data: { pos_ov1: noDebt, vi_user: signed, ht3: Object.assign({}, dflt, { saved: 500 }) } }); await p.click('#vi-keys-btn'); s = await read(p);
  ok(!DATE.test(s.out), '7d a pot alone at sign-up is not a chosen home (' + s.out + ')');
  p = await open(b, { data: { pos_ov1: noDebt, vi_user: signed } });
  await p.evaluate(() => { showTab('house'); document.getElementById('habit-mode-btn').click(); save(); showTab('overview'); }); await p.waitForTimeout(500);
  await p.click('#vi-keys-btn'); s = await read(p);
  ok(await p.evaluate(() => !!localStorage.getItem('ht3')) && !DATE.test(s.out), '7d a later save of the untouched house is not a choice (' + s.out + ')');
  // 7e the card names only the steps that apply (coordinator, 2 Jan 2027), and matches the sum: cards and loans only, no Lifetime ISA bonus
  const est = async (data, now) => { const q = await open(b, { data, now }); await q.click('#vi-keys-btn'); return { p: q, s: await read(q) }; };
  const cash = (n, type) => ({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: type || 'Savings', balance: n, rate: 0 }], otherAssets: [], liabilities: [] });
  const owe = (type) => ({ debts: [{ id: 1900000000000, name: 'Debt', balance: 900, original: 900, rate: 5, min: 30, type }] });
  const mapped = Object.assign({ manual: { debtsMapped: true } }, budget);
  let r = await est({ pos_ov1: noDebt, ht3: home });
  ok(/starter fund/.test(r.s.out) && !/debts|cards and loans/.test(r.s.out), '7e no debts: no debt step (' + r.s.out.slice(-120) + ')');
  r = await est({ pos_ov1: mapped, ht3: home, pos_debt1: owe('credit') });
  ok(/then your cards and loans, then the deposit/.test(r.s.out), '7e a card: cards and loans, then the deposit (' + r.s.out.slice(-130) + ')');
  r = await est({ pos_ov1: mapped, ht3: home, pos_debt1: owe('student'), pos_al1: cash(1500) });
  ok(!/starter fund|cards and loans|your debts/.test(r.s.out) && /An estimate: the deposit, plus 3 months/.test(r.s.out), '7e student loan only with the starter fund held: the deposit alone (' + r.s.out.slice(-120) + ')');
  r = await est({ pos_ov1: noDebt, ht3: home, pos_al1: cash(4000, 'LISA') });
  ok(!/Lifetime ISA|£83/.test(r.s.out), '7e a Lifetime ISA adds no estimated bonus (' + r.s.out.slice(-120) + ')');
  r = await est({ pos_ov1: noDebt, ht3: Object.assign({}, home, { saved: 48000 }), pos_al1: cash(1500) });
  ok(/Your deposit is already saved/.test(r.s.out) && !/then the deposit|starter fund/.test(r.s.out), '7e deposit already saved says so (' + r.s.out.slice(-110) + ')');
  // 7f the 29th to 31st: the month is 101 on from today's month, never one later
  for (const now of ['2027-01-31T12:00:00', '2026-12-31T12:00:00', '2027-08-31T12:00:00', '2027-03-29T12:00:00']) {
    r = await est({ pos_ov1: noDebt, ht3: home }, now);
    const d = new Date(now); d.setDate(1); d.setMonth(d.getMonth() + 101);
    const want = d.toLocaleDateString('en-US', { month: 'short' }) + ' ' + d.getFullYear();
    ok(r.s.out.indexOf(want) >= 0, '7f on ' + now.slice(0, 10) + ' the date is ' + want + ' (' + r.s.out.slice(0, 40) + ')');
  }
  // 8 hiding the list changes no figures, keeps the keys button, and Settings brings it back
  p = await open(b, { data: { pos_ov1: budget, ht3: home } });
  const snap = () => p.evaluate(() => ['pos_ov1', 'pos_debt1', 'ht3', 'pos_journey', 'pos_al1'].map(k => localStorage.getItem(k)).join('|'));
  const before = await snap();
  await p.click('#vi-start-hide'); await p.waitForTimeout(200); s = await read(p);
  ok(s.card && !s.list && s.btn, '8 hidden: the list goes, the keys button stays');
  await p.click('#vi-keys-hide'); await p.waitForTimeout(200); s = await read(p);
  ok(!s.card, '8 and the keys card can be hidden too');
  ok(before === await snap(), '8 no saved figures changed');
  await p.reload(); await p.waitForTimeout(1800); await p.evaluate(() => showTab('overview')); await p.waitForTimeout(400);
  ok(!(await read(p)).card, '8 still hidden after a reload');
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(400);
  await p.click('#set-start-show'); await p.waitForTimeout(400); s = await read(p);
  ok(s.card && s.list && s.btn, '8 Settings brings both back');
  // 9 the sample is not the user's figures: no card on the demo
  p = await open(b, { data: { vi_demo_mode: true } }); s = await read(p);
  ok(!s.card, '9 no card on the sample');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
