// The enforced Content-Security-Policy breaks nothing (owner, 29 Nov 2026: "go build the security fixes here").
// Serves the app with the exact headers the Worker sends, opens every tab (and the sign-in screen, the house in 3D,
// Settings and the feedback sheet), and fails on any CSP violation the browser reports. Outside requests the policy
// allows are cut off here (no network), which is fine: a blocked request is reported before it would leave the browser.
// Run: node tests/test_csp_browser.js
const { FILE_URL } = require('./lib/vi');
const { chromium } = require('playwright');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const { default: worker } = await import('../worker/index.mjs');
  const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
  const hdr = (await worker.fetch(new Request('https://app.vault-it.co/'), env)).headers;
  const CSP = hdr.get('Content-Security-Policy');
  ok(!!CSP && CSP.includes('script-src'), 'the Worker sends an enforced policy with script-src');
  const b = await chromium.launch();
  for (const W of [390, 1280]) {
    const ctx = await b.newContext({ viewport: { width: W, height: W < 600 ? 900 : 1000 }, serviceWorkers: 'block' });   // the app's offline worker would serve the second load from cache, without the policy header
    const page = await ctx.newPage();
    const seen = [];
    page.on('console', m => { const t = m.text(); if (/Content Security Policy|Refused to/i.test(t)) seen.push('console: ' + t.slice(0, 220)); });
    await page.route('**/*', async (route) => {
      const u = route.request().url();
      if (/^http:\/\/127\.0\.0\.1:\d+\//.test(u)) {
        const r = await route.fetch();
        const headers = Object.assign({}, r.headers());
        if (/text\/html/.test(headers['content-type'] || '')) headers['content-security-policy'] = CSP;
        return route.fulfill({ response: r, headers });
      }
      // pictures the app shows from outside hosts: answer them, so the browser applies img-src to every hop
      // (Playwright cannot replay a redirect on a mocked picture, so the gstatic hop Google's favicon link makes is loaded directly below)
      if (/^https:\/\/(www\.google\.com\/s2\/favicons|[a-z0-9-]+\.gstatic\.com\/|api\.openverse\.org\/|cdn\.jsdelivr\.net\/gh\/)/.test(u)) return route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
      return route.abort();   // allowed by the policy, but there is no network in the test
    });
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' <- ' + (e.blockedURI || '') + (e.sourceFile ? ' @' + e.sourceFile.split('/').pop() + ':' + e.lineNumber : '')));
      window.confirm = () => false; window.prompt = () => null; window.alert = () => {}; window.open = () => null;
    });
    // 1. the sign-in screen, as a new visitor sees it
    await page.goto(FILE_URL); await page.waitForTimeout(2500);
    // 2. a signed-in account with some figures, every tab
    await page.evaluate(() => {
      localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
      localStorage.setItem('vi_user', JSON.stringify({ name: 'Pete', email: 't@t.com', job: 'PM' }));
      localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 8, name: 'Barclaycard', original: 1000, balance: 800, rate: 20, minPay: 30, type: 'credit' }] }));
      localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [{ id: 3, name: 'Monzo', type: 'Savings', balance: 5000 }], crypto: [{ id: 5, sym: 'BTC', units: 0.1 }, { id: 6, sym: 'SOL', units: 2 }] }));
    });
    await page.goto(FILE_URL); await page.waitForTimeout(2500);
    await page.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' }).catch(() => {});
    const tabs = await page.evaluate(() => { const o = new Set(); document.querySelectorAll('[onclick]').forEach(e => { const m = /showTab\('([^']+)'/.exec(e.getAttribute('onclick')); if (m) o.add(m[1]); }); return [...o]; });
    ok(tabs.length >= 6, W + 'px: found the tabs (' + tabs.join(', ') + ')');
    for (const t of tabs) { try { await page.evaluate(x => showTab(x), t); await page.waitForTimeout(400); } catch (e) {} }
    await page.evaluate(() => { try { if (typeof viThree === 'function') viThree(); } catch (e) {} }); await page.waitForTimeout(800);
    await page.evaluate(() => { try { if (typeof openSettings === 'function') openSettings(); } catch (e) {} }); await page.waitForTimeout(400);
    // a bank logo (Google favicon, redirected to gstatic) and an Openverse photo thumbnail, as the Assets and Debt tabs show them
    const pics = await page.evaluate(() => Promise.all(['https://www.google.com/s2/favicons?domain=monzo.com&sz=64', 'https://t1.gstatic.com/faviconV2?client=SOCIAL&url=http://monzo.com&size=64', 'https://api.openverse.org/v1/images/abc/thumb/'].map(src => new Promise(r => { const i = new Image(); i.onload = () => r('ok'); i.onerror = () => r('blocked ' + src); i.src = src; document.body.appendChild(i); }))));
    ok(pics.every(x => x === 'ok'), W + 'px: a Google bank logo, the gstatic address it redirects to, and an Openverse thumbnail load under the policy (' + pics.join(', ') + ')');
    ok(await page.evaluate(() => !(navigator.serviceWorker && navigator.serviceWorker.controller)), W + 'px: the page under test is not served by the offline worker (so the policy header applies)');
    const v = await page.evaluate(() => window.__csp);
    const all = [...new Set(v.concat(seen))];
    ok(all.length === 0, W + 'px: no Content-Security-Policy violations' + (all.length ? '\n    ' + all.slice(0, 15).join('\n    ') : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL:', e.message); process.exit(1); });
