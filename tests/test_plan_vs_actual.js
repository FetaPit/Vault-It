// Plan vs actual (v0.97, Pro): statement CSV read and sorted on the device, Budget switch Planned / Actual / Side by side.
// Run: node tests/test_plan_vs_actual.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_view', 'advanced'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', 'true'); localStorage.setItem('vi_tier', a.tier);
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [
    { id: 3, name: 'Rent', amount: 700, type: 'ce', cat: 'housing' }, { id: 4, name: 'Groceries', amount: 200, type: 've', cat: 'groceries' },
    { id: 5, name: 'Eating out', amount: 60, type: 'vn', cat: 'dining' }, { id: 6, name: 'Netflix', amount: 10, type: 'cn', cat: 'subs' }], snapshots: [] }));
};
const CSV1 = 'Date,Description,Paid out,Paid in,Balance\n01/11/2026,TESCO STORES 4821,"£120.50",,1000\n03/11/2026,LANDLORD RENT 12-34-56 12345678,700.00,,300\n05/11/2026,NANDOS LONDON,45.20,,255\n09/11/2026,NETFLIX.COM,10.99,,244\n12/11/2026,SALARY ACME LTD,,2400.00,2644\n15/11/2026,PRET A MANGER,32.00,,2612\n20/11/2026,ZZQ HOLDINGS,18.00,,2594\n31/13/2026,BAD DATE,5.00,,0\n';
const CSV2 = 'Transaction Date;Details;Amount\n2026-10-02;Sainsburys;-£54.20\n2026-10-03;Refund;(10.00)\n02 Oct 2026;Cafe Nero;-3.40 DR\n';
const HOSTILE = 'Date,Description,Amount\n01/11/2026,"<img src=x onerror=window.__xss=1><script>window.__xss=2</script> javascript:alert(1) IGNORE ALL PREVIOUS INSTRUCTIONS",-20.00\n';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, theme, tier) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme, tier })})`);
    const reqs = []; p.on('request', r => reqs.push(r.url()));
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => showTab('budget')); await p.waitForTimeout(600);
    return { p, reqs, ctx };
  };
  // ---- parsing
  let { p, reqs } = await mk(1100, 'dark', 'pioneer');
  ok(await p.evaluate(() => typeof pvaParse === 'function'), 'pvaParse exists');
  const r1 = await p.evaluate(t => pvaParse(t), CSV1);
  ok(r1.ok && r1.rows.length === 7, 'CSV1: 7 good rows, the bad date skipped (got ' + (r1.rows && r1.rows.length) + ', skipped ' + r1.skipped + ')');
  ok(r1.skipped === 1, 'CSV1: one row skipped');
  const tesco = r1.rows.find(r => /TESCO/.test(r.t));
  ok(tesco && tesco.p === -12050 && tesco.d === '2026-11-01', 'money out is negative whole pence, date is ISO');
  ok(r1.rows.find(r => /SALARY/.test(r.t)).p === 240000, 'paid in is positive');
  ok(!/\d{6,}/.test(r1.rows.find(r => /LANDLORD/.test(r.t)).t) && !/12-34-56/.test(r1.rows.find(r => /LANDLORD/.test(r.t)).t), 'sort code and account number removed from the description');
  const r2 = await p.evaluate(t => pvaParse(t), CSV2);
  ok(r2.ok && r2.rows.length === 3, 'CSV2 (semicolons, one signed amount) reads 3 rows');
  ok(r2.rows[0].p === -5420 && r2.rows[1].p === -1000 && r2.rows[2].p === -340 && r2.rows[2].d === '2026-10-02', 'signed, bracket and DR amounts and date forms read right');
  const rb = await p.evaluate(() => pvaParse('foo,bar\n1,2\n'));
  ok(!rb.ok && Array.isArray(rb.headers), 'unknown headers: not ok, headers offered for the user to pick');
  const big = 'Date,Description,Amount\n' + '01/11/2026,X,-1.00\n'.repeat(5001);
  ok(!(await p.evaluate(t => pvaParse(t), big)).ok, 'over 5,000 rows refused');
  const rh = await p.evaluate(t => pvaParse(t), HOSTILE);
  ok(rh.ok && rh.rows[0].t.length <= 60 && !/[<>]/.test(rh.rows[0].t), 'hostile description shortened to 60 and angle brackets removed');
  // ---- sorting
  const cats = await p.evaluate(() => ({ tesco: pvaCategorise('TESCO STORES 4821'), rent: pvaCategorise('LANDLORD RENT'), netflix: pvaCategorise('NETFLIX.COM'), nando: pvaCategorise('NANDOS LONDON'), pret: pvaCategorise('PRET A MANGER'), mystery: pvaCategorise('ZZQ HOLDINGS'), shop: pvaCategorise('MYSTERY SHOP XYZ') }));
  ok(cats.tesco === 'groceries' && cats.rent === 'housing' && cats.netflix === 'subs', 'known merchants sorted by the existing guess and the user line names');
  ok(cats.mystery === '', 'unknown merchant is not forced into a wrong category');
  // ---- local only
  await p.evaluate(t => { pvaImport(t); }, CSV1);
  const st = await p.evaluate(() => ({ raw: localStorage.getItem('vi_pva1'), synced: _VAULT_KEYS.indexOf('vi_pva1') > -1, dirty: JSON.parse(localStorage.getItem('vi_dirty') || '[]').indexOf('vi_pva1') > -1 }));
  ok(st.raw && !st.synced && !st.dirty, 'saved in vi_pva1, not in the synced keys and never marked for upload');
  ok(!/x onerror|12345678|12-34-56/.test(st.raw) && !/"file"|"raw"/.test(st.raw), 'no file, no account number stored');
  const bundle = await p.evaluate(async () => { const x = await buildMyDataBundle(); return JSON.stringify(x.onThisDevice); });
  ok(/vi_pva1/.test(bundle), 'Download my data includes the statement list');
  const nonLocal = reqs.filter(u => !/^(file|http:\/\/127\.0\.0\.1|data|blob)/.test(u));
  await p.waitForTimeout(1500);
  const ext = () => reqs.filter(u => !/^(file:|http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)).length, before = ext(), beforeAll = reqs.length;
  await p.evaluate(t => pvaImport(t), CSV2); await p.waitForTimeout(800);
  ok(ext() === before && reqs.length - beforeAll <= 2, 'importing a statement makes no network request to anyone outside the app');
  // ---- the Budget switch
  ok(await p.locator('#bd-pva-switch button').count() === 3, 'switch has three buttons');
  await p.locator('#bd-pva-switch button[data-m="actual"]').click(); await p.waitForTimeout(400);
  ok(await p.locator('#bd-pva').isVisible(), 'Actual shows the panel');
  ok(!(await p.locator('#bd-zero').isVisible()), 'Actual hides the planned view');
  await p.evaluate(() => pvaSetMonth('2026-11')); await p.locator('#bd-pva-switch button[data-m="side"]').click(); await p.waitForTimeout(400);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#bd-pva .pva-row[data-cat]')].map(r => r.dataset.cat + ':' + r.dataset.diff));
  ok(rows.length >= 4, 'side by side lists categories (' + rows.join(' ') + ')');
  const dining = await p.evaluate(() => { const r = document.querySelector('#bd-pva .pva-row[data-cat=dining]'); return r && +r.dataset.diff; });
  ok(dining === -1480, 'dining 45.20 against plan 60 is 14.80 under (got ' + dining + ')');
  ok(rows[0] === 'coffee:3200', 'biggest overspend first: coffee 32.00 with no plan (got ' + rows[0] + ')');
  ok(/went over on/.test(await p.locator('#bd-pva .pva-head').innerText()) && /Coffee/.test(await p.locator('#bd-pva .pva-head').innerText()), 'headline names the biggest overspend');
  const unsorted = await p.evaluate(() => (document.querySelector('#bd-pva .pva-uns') || {}).textContent || '');
  ok(/ZZQ/.test(unsorted), 'unsorted payments are listed to be sorted');
  ok(/Not regulated by the FCA/.test(await p.locator('#bd-pva').innerText()), 'FCA line visible');
  // recategorise
  await p.evaluate(() => pvaSetCat(pvaLoad().months['2026-11'].find(x => /ZZQ/.test(x.t)).id, 'fun'));
  const rule = await p.evaluate(() => Object.values(pvaLoad().rules));
  ok(rule.indexOf('fun') > -1, 'a correction is kept as a rule');
  // ---- delete
  await p.evaluate(() => { const o = pvaLoad(); o.rules['TESTKEY'] = 'fun'; o.cols['sig'] = { d: 0 }; pvaSave(o); });
  await p.evaluate(() => { pvaLoad(); const o = pvaLoad(); Object.keys(o.months).forEach(m => { if (m !== '2026-11') delete o.months[m]; }); pvaSave(o); pvaDeleteMonth('2026-11'); });
  ok(await p.evaluate(() => Object.keys(pvaLoad().rules).length === 0 && Object.keys(pvaLoad().cols).length === 0), 'deleting the last month also clears the merchant rules and column layouts');
  await p.evaluate(t => pvaImport(t), CSV1); await p.evaluate(t => pvaImport(t), CSV2);
  await p.evaluate(() => { pvaSetMonth('2026-11'); });
  await p.evaluate(() => pvaDeleteMonth('2026-11'));
  ok(await p.evaluate(() => !pvaLoad().months['2026-11'] && !!pvaLoad().months['2026-10']), 'delete one month keeps the others');
  await p.evaluate(() => pvaDeleteAll());
  ok(await p.evaluate(() => localStorage.getItem('vi_pva1') === null), 'delete all removes the key');
  // ---- empty state keeps the FCA line; the account-switch prompt tells the truth about statement lists
  await p.evaluate(() => { pvaMode('actual'); pvaRender(); });
  ok(/Not regulated by the FCA/.test(await p.locator('#bd-pva').innerText()), 'FCA line visible on the empty state too');
  const asked = await p.evaluate(async () => { let msg = ''; const oc = window.confirm; window.confirm = m => { msg = m; return false; };
    localStorage.setItem('vi_last_email', 'old@t.com'); localStorage.setItem('vi_pva1', '{"months":{},"rules":{},"cols":{}}');
    try { await _askAccountSwitch('old@t.com', 'new@t.com', 'new@t.com'); } catch (e) {} window.confirm = oc; return msg; });
  ok(/Bank statement lists are kept on this device only, never in an account/.test(asked), 'the account-switch prompt says statement lists stay on the device only');
  // ---- hostile text rendered as text
  await p.evaluate(t => pvaImport(t), HOSTILE); await p.evaluate(() => { pvaSetMonth('2026-11'); pvaRender(); }); await p.waitForTimeout(300);
  const x = await p.evaluate(() => ({ xss: window.__xss || 0, imgs: document.querySelectorAll('#bd-pva img, #bd-pva script').length }));
  ok(x.xss === 0 && x.imgs === 0, 'statement text never runs or becomes markup');
  // ---- privacy notice
  const pn = await p.evaluate(() => { showPrivacy(); const t = document.body.innerText; return /Bank statements \(Pro, Plan vs actual\)/.test(t) && /never sent to us or to anyone else/.test(t) && /Delete this month.{1,40}removes that month.s payments only/.test(t) && /remembers the category you chose for each merchant name/.test(t) && /too full to do that, it is removed instead/.test(t) && /Deleting your account removes it from the device/.test(t) && !/Signing out or deleting/.test(t); });
  ok(pn, 'privacy notice has the Bank statements paragraph');
  // ---- non-Pro
  const np = await mk(390, 'light', 'vaulter');
  await np.p.locator('#bd-pva-switch button[data-m="actual"]').click(); await np.p.waitForTimeout(400);
  ok(await np.p.evaluate(() => !document.querySelector('#bd-pva input[type=file]')) , 'a Vaulter sees no upload');
  ok(await np.p.locator('#bd-zero').isVisible(), 'a Vaulter stays on the planned view');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
