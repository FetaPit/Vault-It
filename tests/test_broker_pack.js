// Broker pack (owner, 30 Nov 2026, pick 4; confirmed 6 Dec 2026): one tap makes one PDF of income, spending, debts and deposit,
// on the device, from figures already in the app. Pro (Pioneer, Lifetime, a tester who keeps Pro). No new calculations, no outside host,
// the FCA line on every page, and the pack says the figures were entered by the user and are not verified.
// Rebuilt 27 Dec 2026: Free and Vaulter see a locked card; preview, removable sections, consent before saving or sharing, one-page summary.
// Run: node tests/test_broker_pack.js
require('./lib/vi');
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'Sam Tester', email: 't@t.com', logins: 3 }));
};
const ROWS = {
  vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
  pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
};
(async () => {
  const b = await chromium.launch(); const errs = [], outside = [];
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, acceptDownloads: true });
  await ctx.route(/^https?:/, (r) => { outside.push(r.request().url()); r.abort(); });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(seed); await p.goto(APP); await p.waitForTimeout(1500);
  const apply = (row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); return true; }, row);
  await p.evaluate(() => {
    ovState.income = [{ id: 1, name: 'Salary', amount: 2850 }, { id: 2, name: 'Side income', amount: 150 }];
    ovState.expenses = [{ id: 3, name: 'Rent', amount: 950, type: 'ce' }, { id: 4, name: 'Groceries', amount: 320, type: 've' },
      { id: 5, name: 'Gym', amount: 30, type: 'cn' }, { id: 6, name: 'Takeaways', amount: 80, type: 'vn' }, { id: 7, name: 'House fund', amount: 400, type: 'sv' }];
    debtState.debts = [{ id: 8, name: 'Barclaycard', original: 3000, balance: 2400, rate: 21.9, min: 60, type: 'credit' }, { id: 9, name: 'Car finance', original: 9000, balance: 6100, rate: 6.9, min: 210, type: 'car' }];
    state.target = 250000; state.depositPct = 10; state.saved = 7500;
  });

  // ── the plan decides who sees the button ──
  const vis = () => p.evaluate(() => { viBizGate(); showTab('overview'); const g = (id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; }; const c = document.getElementById('bp-card'); return { btn: g('bp-btn'), gate: g('bp-gate'), card: g('bp-card'), txt: c ? c.innerText : '' }; });
  await apply({ plan: null }); let f0 = await vis();
  ok(f0.card && f0.gate && !f0.btn, 'Free (no plan): locked card, no button');
  await apply(ROWS.vaulter); let v = await vis();
  ok(v.card && v.gate && !v.btn, 'Vaulter: the Broker pack card shows the "Part of Pioneer" gate and no button');
  ok(/one-page summary/i.test(v.txt) && /readiness score/i.test(v.txt) && /Part of Pioneer/.test(v.txt), 'the locked card says what the pack is worth');
  await p.evaluate(() => brokerPackOpen()); ok(await p.evaluate(() => !document.getElementById('bp-modal')), 'Vaulter cannot open the pack');
  await apply(ROWS.pioneer); v = await vis();
  ok(v.card && v.btn && !v.gate, 'Pioneer: the Broker pack card shows the button');

  // ── open, preview, consent ──
  const make = async () => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#bp-download')]); return d; };
  outside.length = 0;   // only what happens from the tap counts
  await p.click('#bp-btn');
  const prev = () => p.evaluate(() => document.getElementById('bp-preview').innerText);
  let pv = await prev();
  ok(/Summary/.test(pv) && /Barclaycard/.test(pv) && /readiness score/i.test(pv) && /What to bring/i.test(pv), 'the preview shows the summary, debts, score and checklist');
  ok(await p.isDisabled('#bp-download'), 'no download before consent');
  ok(await p.evaluate(() => { brokerPackMake(); return true; }), 'calling the maker without consent does not throw');
  await p.check('#bp-consent'); ok(!(await p.isDisabled('#bp-download')), 'consent enables download');
  await p.uncheck('[data-bp-sec="debts"]');
  ok(await p.isDisabled('#bp-download') && !(await p.isChecked('#bp-consent')), 'changing a section clears consent');
  pv = await prev();
  ok(!/Barclaycard|£2,400|£8,500|debt payments/i.test(pv) && /Left out by the person[^\n]*Debts/.test(pv), 'a removed section is absent everywhere and named as left out');
  await p.check('#bp-consent'); const dlx = await make(); const fx = path.join(os.tmpdir(), 'bp-testx-' + process.pid + '.pdf'); await dlx.saveAs(fx);
  const tx = cp.execFileSync('pdftotext', ['-layout', fx, '-'], { encoding: 'utf8' }); fs.unlinkSync(fx);
  ok(!/Barclaycard|Car finance|£2,400|£8,500|debt payments/i.test(tx), 'the removed debts are not in the PDF either');
  await p.check('[data-bp-sec="debts"]');
  await p.click('#bp-modal summary >> nth=0');
  await p.selectOption('[data-bp-about="employment"]', 'Self-employed'); await p.fill('[data-bp-about="grossPay"]', '42000'); await p.fill('[data-bp-about="note"]', 'Looking in <Leeds>');
  pv = await prev();
  ok(/Self-employed/.test(pv) && /£42,000/.test(pv) && /Looking in <?Leeds>?/.test(pv) && !/<b>|<script/.test(pv) && /tax year overviews/.test(pv), 'the typed answers show, and self-employed changes what to bring');
  await p.check('#bp-consent');
  const dl = await make();
  const file = path.join(os.tmpdir(), 'bp-test-' + process.pid + '.pdf'); await dl.saveAs(file);
  ok(/^vault-it-broker-pack-\d{4}-\d{2}-\d{2}\.pdf$/.test(dl.suggestedFilename()), 'the file is named vault-it-broker-pack-<date>.pdf');
  const buf = fs.readFileSync(file);
  ok(buf.slice(0, 5).toString() === '%PDF-' && buf.slice(-6).toString().includes('%%EOF'), 'it is a PDF (header and %%EOF)');
  let txt = ''; try { txt = cp.execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8' }); } catch (e) { ok(false, 'pdftotext could not read the pack: ' + e.message); }
  const has = (re, m) => ok(re.test(txt), m);
  has(/Broker pack/, 'title');
  has(/Sam Tester/, 'the user\'s own name');
  has(/Salary\s+£2,850/, 'income line: Salary £2,850'); has(/Side income\s+£150/, 'income line: Side income £150'); has(/Total income\s+£3,000/, 'total income £3,000');
  has(/Rent .*£950/, 'spending line: Rent'); has(/Total spending\s+£1,380/, 'total spending £1,380 (savings are not spending, as in the Budget)');
  has(/House fund .*£400/, 'saved and invested line: House fund');
  has(/Barclaycard/, 'debt: Barclaycard'); has(/£2,400/, 'debt balance £2,400'); has(/21\.9%/, 'debt rate 21.9%'); has(/£60/, 'debt minimum £60');
  has(/Total debt\s+£8,500/, 'total debt £8,500');
  const p1 = txt.split('\f')[0];
  ok(/Summary/.test(p1) && /Take-home income each month\s+£3,000/.test(p1) && /readiness score\s+\d+ out of 100/i.test(p1) && !/Extra|Salary/.test(p1), 'page 1 is the summary alone');
  has(/not a credit score and not a lender's view/, 'the score says what it is not');
  has(/House price target\s+£250,000/, 'house price target'); has(/Deposit target \(10%\)\s+£25,000/, 'deposit target £25,000 (10%)'); has(/Saved so far\s+£7,500/, 'saved so far £7,500');
  has(/entered by[\s\S]*not verified/i, 'says the figures were entered by the user and are not verified');
  has(/entered by the person who prepared this pack, in Vault-It/, 'says who entered the figures (works with no saved name)');
  has(/Amounts in pounds\. Income and spending are monthly\./, 'says the amounts are in pounds and which are monthly');
  has(/Not regulated by the FCA\. Not financial advice\./, 'the FCA line is on the pack');
  const pages = (buf.toString('latin1').match(/\/Type \/Page\b/g) || []).length;
  const fcaCount = (txt.match(/Not regulated by the FCA\. Not financial advice\./g) || []).length;
  ok(pages >= 1 && fcaCount >= pages, 'the FCA line is on every page (' + fcaCount + ' of ' + pages + ')');
  ok(!txt.includes('—'), 'no em dash in the pack');
  ok(!/Mortgage you can get|you can borrow|affordab/i.test(txt), 'no borrowing figure or affordability claim (no new calculations)');

  // ── nothing leaves the device, nothing saved is changed ──
  ok(outside.length === 0, 'no request left the device while making the pack' + (outside.length ? ': ' + outside.join(', ') : ''));
  const keys = await p.evaluate(() => Object.keys(localStorage).filter((k) => /Leeds|42000/.test(localStorage.getItem(k) || '')));
  ok(keys.length === 0, 'the About you answers are not saved');
  const after = await p.evaluate(() => ({ inc: ovState.income.length, exp: ovState.expenses.length, debts: debtState.debts.length, saved: state.saved }));
  ok(after.inc === 2 && after.exp === 5 && after.debts === 2 && after.saved === 7500, 'saved figures are unchanged');

  // ── a long list runs onto a second page, with the FCA line on both ──
  await p.evaluate(() => { for (let i = 0; i < 60; i++) ovState.expenses.push({ id: 100 + i, name: 'Extra line ' + i, amount: 5, type: 've' }); });
  await p.evaluate(() => bpChanged()); await p.check('#bp-consent');
  const dl2 = await make();
  const f2 = path.join(os.tmpdir(), 'bp-test2-' + process.pid + '.pdf'); await dl2.saveAs(f2);
  const t2 = cp.execFileSync('pdftotext', ['-layout', f2, '-'], { encoding: 'utf8' }), b2 = fs.readFileSync(f2).toString('latin1');
  const pg2 = (b2.match(/\/Type \/Page\b/g) || []).length;
  ok(pg2 >= 2 && (t2.match(/Not regulated by the FCA\. Not financial advice\./g) || []).length >= pg2, 'a long pack runs onto page 2 and every page carries the FCA line (' + pg2 + ' pages)');
  ok(/Extra line 59/.test(t2), 'no line is dropped at a page break');
  if (process.env.BP_SAMPLE) fs.copyFileSync(file, process.env.BP_SAMPLE);
  fs.unlinkSync(file); fs.unlinkSync(f2);

  // ── no cash accounts entered: never "£0 held"; a homeowner gets no deposit, loan to value or score ──
  await p.evaluate(() => { alState.cashAccounts = []; brokerPackClose(); brokerPackOpen(); });
  pv = await prev();
  ok(!/savings held are £0/i.test(pv) && /No cash or savings accounts are entered/.test(pv), 'cash not entered is said, not shown as £0');
  await p.evaluate(() => { state.houseMode = 'purchased'; bpChanged(); });
  pv = await prev();
  ok(!/Loan to value today|Deposit saved|House price target|readiness score \d|out of 100/i.test(pv) && /already bought/.test(pv), 'a homeowner pack leaves out deposit, loan to value and score, and says why');
  ok(!/Left out by the person[^\n]*(Deposit|score)/.test(pv), 'and does not blame the member for leaving them out');
  ok((pv.match(/a mortgage is included only if it is listed there/g) || []).length === 2, 'a homeowner pack says the mortgage may be missing from the debts, in the summary and under Debts');
  await p.evaluate(() => { delete state.houseMode; });

  // ── share: the phone's share sheet gets the PDF, only after consent ──
  await p.evaluate(() => { window.__shared = []; navigator.canShare = () => true; navigator.share = async (d) => { window.__shared.push(d.files[0].name + ' ' + d.files[0].type); }; brokerPackClose(); brokerPackOpen(); });
  ok(await p.isDisabled('#bp-share'), 'no share before consent');
  await p.check('#bp-consent'); await p.click('#bp-share');
  const sh = await p.evaluate(() => window.__shared);
  ok(sh.length === 1 && /^vault-it-broker-pack-.*\.pdf application\/pdf$/.test(sh[0]), 'share hands one PDF to the share sheet');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
