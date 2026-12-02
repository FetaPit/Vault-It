// demo.vault-it.co (owner, 2 Dec 2026: "yes queue and build demo.vault-it.co", "instead of Alex use Sams Data persona from the Deck",
// "Deck figures only"): the demo link opens Sam, the persona on slide 3 of the pitch deck, on an address of its own. Browser storage is per
// web address, so there it always opens the sample and can never touch anyone's own data. Sam's figures are the deck's, nothing else:
//   take-home £2,300 a month, rent, bills and food £1,850 a month (one line), credit card £6,874 at 24.9% with a £172 minimum,
//   loan £10,000 at 9.9% at £212 a month, savings £600; tabs the deck does not cover stay empty.
// 1. an empty browser + ?demo=sam (previews, tests) shows exactly those figures, no Alex Morgan, no Entrepreneur items, no house target
// 2. a browser holding someone's own data keeps every key (same rules as demo-a)
// 3. a browser already on a sample is topped up, nothing removed
// 4. on the demo host (simulated with a host-resolver rule: demo.vault-it.co -> the local server) the sample opens with no query at all, an
//    expired demo session is renewed, and "Start with your own data", "Sign up" and sign out go to https://app.vault-it.co and clear nothing
// 5. on the app host the Alex sample is as it was: not Sam, and "Start with your own data" still clears it
// Run: node tests/test_demo_sam.js
const V = require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const APP = process.env.VI_APP || V.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const OLD = { vi_user: { name: 'Tee Tester', email: 't@t.com' }, vi_session: { email: 't@t.com', expiry: Date.now() + 3600e3 },
  pos_al1: { otherAssets: [{ id: 1, name: 'Rolex watch', value: 4200 }] }, pos_ov1: { income: [{ id: 1, name: 'Wages', amount: 1900 }], expenses: [] },
  vi_declined_demo: 'true', 'sb-abc-auth-token': { access_token: 'x' } };
const SAMPLE = { vi_demo_mode: 'true', vi_user: { name: 'Old Sample', email: 'demo@vault-it.app' }, pos_al1: { otherAssets: [{ id: 1, name: 'Old sample watch', value: 100 }] } };
const str = v => typeof v === 'string' ? v : JSON.stringify(v);
const sameKey = (ls, k) => {
  if (k === 'vi_user') { const u = JSON.parse(ls[k] || 'null'); return !!u && u.name === OLD.vi_user.name && u.email === OLD.vi_user.email; }
  if (k === 'vi_session') { const s = JSON.parse(ls[k] || 'null'); return !!s && s.email === OLD.vi_session.email && s.expiry >= OLD.vi_session.expiry; }
  return ls[k] === str(OLD[k]);
};
const vis = (p, id) => p.evaluate(id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; }, id);
const read = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const text = p => p.evaluate(() => document.body.innerText);
const open = async (p, url) => { try { await p.goto(url); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; } };
const clean = async p => { await p.waitForFunction(() => !/demo=(sam|alex)/.test(location.search) && typeof initDemoMode === 'function', null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2000); };
const fresh = async (b, w, seed, host) => {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 600, hasTouch: w < 600 });
  const hops = [];
  await ctx.route(u => /^https?:/.test(u.href) && !/127\.0\.0\.1|localhost/.test(u.href), r => { const u = new URL(r.request().url());
    if (host && u.hostname === host && u.port) return r.continue();   // the simulated host, served by the local server
    hops.push(u.href); return r.abort(); });   // offline, as in CI (and what a click on an outside link asked for is noted)
  if (seed) await ctx.addInitScript(old => { if (!/[?&]demo=(sam|alex)/.test(location.search) && location.hostname.indexOf('vault-it.co') < 0 || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    for (const k in old) localStorage.setItem(k, typeof old[k] === 'string' ? old[k] : JSON.stringify(old[k])); }, seed);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  return { ctx, p, errs, hops };
};
const SAM = () => ({
  ov: JSON.parse(localStorage.getItem('pos_ov1')), al: JSON.parse(localStorage.getItem('pos_al1')), debts: JSON.parse(localStorage.getItem('pos_debt1')),
  jr: JSON.parse(localStorage.getItem('pos_journey')), user: JSON.parse(localStorage.getItem('vi_user')), ht3: localStorage.getItem('ht3'), biz: localStorage.getItem('pos_biz1'),
  surplus: typeof jrnySurplus === 'function' ? jrnySurplus() : null, saved: typeof state !== 'undefined' ? state.saved : null, deposits: typeof state !== 'undefined' ? (state.deposits || []).length : null
});
(async () => {
  const origin = await V.serve(); const port = new URL(origin).port;
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP demo.vault-it.co 127.0.0.1, MAP app.vault-it.co 127.0.0.1', '--unsafely-treat-insecure-origin-as-secure=http://demo.vault-it.co:' + port + ',http://app.vault-it.co:' + port] });
  const viaHost = async (h, q) => { const u = await V.toHttp(APP); return u.replace('127.0.0.1', h) + (q || ''); };
  for (const w of [390, 1100]) {
    const t = w + 'px: ';
    // 1. An empty browser + ?demo=sam gets Sam's figures from the deck, and nothing else
    { const { ctx, p, errs } = await fresh(b, w, null);
      await open(p, APP + '?demo=sam'); await clean(p);
      let ls = await read(p);
      ok(ls.vi_demo_mode === 'true' && ls.vi_demo_variant === 'sam' && /demo@vault-it\.app/.test(ls.vi_session || ''), t + 'empty browser: on the sample, variant sam, with a demo session');
      ok(JSON.parse(ls.vi_user || '{}').name === 'Sam', t + 'empty browser: the persona is named Sam');
      ok(!/demo=sam/.test(p.url()) && !(await vis(p, 'login-overlay')) && !(await vis(p, 'welcome-overlay')) && await vis(p, 'demo-chip'), t + 'empty browser: clean address, no sign-in, no wizard, the demo chip shows');
      const d = await p.evaluate(SAM);
      const inc = d.ov.income, exp = d.ov.expenses, debts = d.debts.debts, cash = d.al.cashAccounts || [];
      ok(inc.length === 1 && +inc[0].amount === 2300, t + 'income: one line, take-home £2,300 a month (' + JSON.stringify(inc.map(i => i.amount)) + ')');
      ok(exp.length === 1 && +exp[0].amount === 1850 && /rent, bills and food/i.test(exp[0].name), t + 'spending: one line, "Rent, bills and food" £1,850 a month, not split (' + exp.map(e => e.name + ' ' + e.amount) + ')');
      const card = debts.find(x => +x.balance === 6874), loan = debts.find(x => +x.balance === 10000);
      ok(debts.length === 2 && card && +card.rate === 24.9 && +(card.min || card.minPay) === 172 && card.type === 'credit', t + 'debts: credit card £6,874 at 24.9%, £172 minimum');
      ok(loan && +loan.rate === 9.9 && +(loan.min || loan.minPay) === 212 && loan.type === 'loan', t + 'debts: loan £10,000 at 9.9%, £212 a month');
      ok(cash.length === 1 && +cash[0].balance === 600 && !(d.al.otherAssets || []).length && !(d.al.crypto || []).length && !(d.al.stocks || []).length && !(d.al.liabilities || []).length, t + 'assets: savings £600 and nothing else');
      ok(cash.length === 1 && cash[0].rate == null, t + 'assets: the savings account has no interest rate (the deck gives none, so none is invented)');
      ok(d.surplus === 450 && d.surplus - 172 - 212 === 66, t + 'the app\'s own surplus is £450 before the minimums, so £66 after the £172 and £212 (the deck: left after the minimums £66)');
      ok(d.biz === null || !Object.values(JSON.parse(d.biz)).some(v => Array.isArray(v) && v.length), t + 'Entrepreneur: no clients, leads, streams or items seeded');
      ok(d.ht3 === null || (!JSON.parse(d.ht3).target && !JSON.parse(d.ht3).saved), t + 'House Builder: no house price or deposit target seeded');
      ok(+d.saved === 0 && d.deposits === 0, t + 'House Builder: nothing saved, no deposits');
      ok(!/vi_pioneer/.test(Object.keys(ls).join()) && !d.user.job && !d.user.salary && !d.user.dream, t + 'profile: no job, salary or dream invented');
      // no trace of Alex anywhere: stored values and every tab
      ok(!Object.values(ls).some(v => /Alex|Morgan/.test(v)), t + 'no Alex Morgan in anything stored');
      const tabs = { overview: '#tab-overview', budget: '#tab-budget', house: '#tab-house', assets: '#tab-assets', debt: '#tab-debt', biz: '#tab-biz', achievements: '#tab-achievements' };
      const seen = {};
      for (const tb in tabs) { await p.evaluate(x => showTab(x), tb); await p.waitForTimeout(600);
        seen[tb] = await p.evaluate(sel => { const e = document.querySelector(sel); return (e && e.innerText || '').replace(/\s+/g, ' ').trim(); }, tabs[tb]); }
      ok(!Object.values(seen).some(s => /Alex|Morgan|Northgate|Fernbrook|Nova Retail|Harbour|Lumen|Templates shop|Honda|Marcus|Vanguard|Student Loan|Barclaycard/.test(s)), t + 'no Alex text and no Alex items on any tab');
      ok(/2,300/.test(seen.overview + seen.budget) && /1,850/.test(seen.budget + seen.overview), t + 'Overview and Budget show £2,300 and £1,850');
      ok(/6,874|6\.9k/.test(seen.debt) && /10,000|10k|10\.0k/.test(seen.debt) && /24\.9% APR/.test(seen.debt) && /9\.9% APR/.test(seen.debt) && /£172\/mo/.test(seen.debt) && /£212\/mo/.test(seen.debt) && /£384\/mo/.test(seen.debt), t + 'Debt tab shows the card (£6.9k, 24.9% APR, £172/mo), the loan (£10k, 9.9% APR, £212/mo) and £384/mo of minimums');
      ok(/\b600\b/.test(seen.assets), t + 'Assets tab shows the £600 savings');
      ok(!/Client|Lead|Invoice/i.test((seen.biz || '').replace(/Add (a )?(client|lead)/gi, '')) || !/£\s?[1-9]/.test(seen.biz), t + 'Entrepreneur tab: no figures');
      // reload keeps Sam
      await p.reload(); await p.waitForFunction(() => typeof initDemoMode === 'function'); await p.waitForTimeout(2000);
      ls = await read(p);
      ok(JSON.parse(ls.vi_user || '{}').name === 'Sam' && ls.vi_demo_variant === 'sam' && !(await vis(p, 'login-overlay')) && !(await vis(p, 'welcome-overlay')), t + 'after a reload: still Sam, no sign-in or wizard');
      ok(errs.length === 0, t + 'empty browser: no page errors ' + errs.slice(0, 2));
      await ctx.close(); }
    // 2. A browser with its own data and sign-in keeps every key and opens as usual
    { const { ctx, p, errs } = await fresh(b, w, OLD);
      await open(p, APP + '?demo=sam'); await clean(p);
      const ls = await read(p);
      const changed = Object.keys(OLD).filter(k => !sameKey(ls, k));
      ok(changed.length === 0, t + 'registered browser: every saved key is exactly as it was' + (changed.length ? ' (changed: ' + changed.join(', ') + ')' : ''));
      ok(ls.vi_demo_mode !== 'true' && !ls.vi_demo_variant && !ls.vi_demo_launch && !/"Sam"/.test(ls.vi_user || '') && !ls.pos_biz1 && !ls.pos_debt1, t + 'registered browser: no demo mode, no sample seeded');
      ok(!/demo=sam/.test(p.url()) && !(await vis(p, 'demo-chip')), t + 'registered browser: clean address, no demo chip');
      ok(/own data was kept/i.test(await text(p)), t + 'registered browser: told once that the data was kept');
      ok(errs.length === 0, t + 'registered browser: no page errors ' + errs.slice(0, 2));
      await ctx.close(); }
    // 3. A browser already on a sample is topped up, nothing removed
    { const { ctx, p, errs } = await fresh(b, w, SAMPLE);
      await open(p, APP + '?demo=sam'); await clean(p);
      const ls = await read(p);
      ok(ls.pos_al1 === str(SAMPLE.pos_al1) && /Old Sample/.test(ls.vi_user || ''), t + 'sample browser: nothing removed (old watch and persona still there)');
      ok(ls.vi_demo_variant === 'sam' && !!ls.pos_debt1 && /6874/.test(ls.pos_debt1) && /demo@vault-it\.app/.test(ls.vi_session || ''), t + 'sample browser: topped up with Sam\'s empty keys and a demo session');
      ok(errs.length === 0, t + 'sample browser: no page errors ' + errs.slice(0, 2));
      await ctx.close(); }
    // 4. The demo host: Sam with no query, an expired demo session renewed, every way out goes to the app host and clears nothing
    if (!process.env.VI_FILE) {
      const { ctx, p, errs, hops } = await fresh(b, w, null, 'demo.vault-it.co');
      await open(p, await viaHost('demo.vault-it.co')); await p.waitForFunction(() => typeof initDemoMode === 'function', null, { timeout: 60000 }); await p.waitForTimeout(2500);
      let ls = await read(p);
      ok(location_host(p.url()) === 'demo.vault-it.co', t + 'demo host: the page is on demo.vault-it.co (' + p.url() + ')');
      ok(JSON.parse(ls.vi_user || '{}').name === 'Sam' && ls.vi_demo_variant === 'sam' && ls.vi_demo_mode === 'true', t + 'demo host: no query needed, Sam opens');
      ok(!(await vis(p, 'login-overlay')) && !(await vis(p, 'welcome-overlay')) && await vis(p, 'demo-chip'), t + 'demo host: no sign-in, no wizard, demo chip');
      ok(await p.evaluate(() => document.querySelector('.demo-signup-btn').href) === 'https://app.vault-it.co/', t + 'demo host: "Sign up" points at https://app.vault-it.co/');
      // expired demo session (a day later): renewed, never a sign-in screen
      await p.evaluate(() => localStorage.setItem('vi_session', JSON.stringify({ email: 'demo@vault-it.app', expiry: Date.now() - 1000 })));
      await p.evaluate(() => sessionStorage.removeItem('vi_demo_try'));   // a day later is a new visit, not a reload inside the 10-second loop guard
      await p.reload(); await p.waitForFunction(() => typeof initDemoMode === 'function'); await p.waitForTimeout(2500);
      ls = await read(p);
      ok(JSON.parse(ls.vi_session || 'null') && JSON.parse(ls.vi_session).expiry > Date.now() && !(await vis(p, 'login-overlay')) && !(await vis(p, 'welcome-overlay')), t + 'demo host: an expired demo session is renewed, no sign-in screen');
      const snap = o => JSON.stringify(Object.keys(o).filter(k => k !== 'vi_session' && k !== 'vi_user').sort().map(k => [k, o[k]]));   // the app itself counts logins in vi_user and renews vi_session on every boot
      const before = snap(ls);
      const back = async () => { await open(p, await viaHost('demo.vault-it.co')); await p.waitForFunction(() => typeof initDemoMode === 'function', null, { timeout: 30000 }); await p.waitForTimeout(1500); };
      const go = async (fn) => { await back(); const n = hops.length; await p.evaluate(fn).catch(() => {}); await p.waitForTimeout(1500); return hops.slice(n); };
      const h1 = await go(() => clearDemoData());
      ok(h1.some(u => /^https:\/\/app\.vault-it\.co\/?$/.test(u)), t + 'demo host: "Start with your own data" goes to https://app.vault-it.co (' + h1.filter(u => /vault-it/.test(u)).join(' ') + ')');
      const h2 = await go(() => { document.querySelector('.demo-signup-btn').click(); });
      ok(h2.some(u => /^https:\/\/app\.vault-it\.co\/?$/.test(u)), t + 'demo host: "Sign up" goes to https://app.vault-it.co (' + h2.filter(u => /vault-it/.test(u)).join(' ') + ')');
      p.on('dialog', d => d.accept());
      const h3 = await go(() => signOut());
      ok(h3.some(u => /^https:\/\/app\.vault-it\.co\/?$/.test(u)), t + 'demo host: sign out goes to https://app.vault-it.co (' + h3.filter(u => /vault-it/.test(u)).join(' ') + ')');
      // none of that cleared or kept the sample from being there: go back to the demo address, Sam is still the sample, same data
      await back();
      ls = await read(p);
      const dif = (() => { const A = JSON.parse(before), B = JSON.parse(snap(ls)); const m = Object.fromEntries(B); return A.filter(([k, v]) => m[k] !== v).map(([k]) => k).concat(B.filter(([k]) => !A.some(a => a[0] === k)).map(([k]) => '+' + k)); })();
      ok(dif.length === 0, t + 'demo host: every stored value is byte-identical to before the three clicks (the login counter and demo session aside)' + (dif.length ? ' (changed: ' + dif.join(', ') + ')' : ''));
      ok(ls.vi_demo_mode === 'true' && JSON.parse(ls.vi_user).name === 'Sam' && /6874/.test(ls.pos_debt1), t + 'demo host: after all three, the sample is still there');
      ok(!/Alex|Morgan/.test(JSON.stringify(ls)), t + 'demo host: no Alex Morgan stored');
      ok(errs.length === 0, t + 'demo host: no page errors ' + errs.slice(0, 2));
      await ctx.close(); }
    // 5. The app host is as it was: an empty browser still gets the Alex sample, and "Start with your own data" still clears it
    if (!process.env.VI_FILE) {
      const { ctx, p, errs, hops } = await fresh(b, w, null, 'app.vault-it.co');
      await open(p, await viaHost('app.vault-it.co')); await p.waitForFunction(() => typeof initDemoMode === 'function', null, { timeout: 60000 }); await p.waitForTimeout(3000);
      let ls = await read(p);
      ok(/Alex Morgan/.test(ls.vi_user || '') && ls.vi_demo_variant !== 'sam', t + 'app host: an empty browser still gets the Alex sample, not Sam');
      await p.evaluate(() => _wipeDemoData()); ls = await read(p);
      ok(!ls.vi_demo_mode && !/Alex Morgan/.test(ls.vi_user || ''), t + 'app host: start with your own data still clears the sample here');
      ok(!hops.some(u => /demo\.vault-it\.co/.test(u)), t + 'app host: nothing sends the visitor to the demo address');
      ok(errs.length === 0, t + 'app host: no page errors ' + errs.slice(0, 2));
      await ctx.close(); }
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
function location_host(u) { try { return new URL(u).hostname; } catch (e) { return ''; } }
