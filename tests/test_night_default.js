// Owner, 30 Nov 2026: "The app defaults to daylight mode when creating a new account, so it should default to night mode instead".
//   1. no saved vi-theme: Night, even when the device prefers light (before first paint, and in Settings)
//   2. saved Daylight stays Daylight; saved Night stays Night
//   3. Settings "Follow my device" still works when chosen explicitly (saved as 'auto')
// Run: node tests/test_night_default.js
require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || 'file:///home/user/Vault-It/index.html';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  const open = async (scheme, saved) => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: scheme });
    const p = await ctx.newPage();
    await p.addInitScript((v) => { try { localStorage.setItem('vi_declined_demo', 'true'); if (v) localStorage.setItem('vi-theme', v); } catch (e) {} }, saved);
    // record the first theme attribute seen, to catch a Daylight flash
    await p.addInitScript(() => { window.__themes = []; new MutationObserver(() => window.__themes.push(document.documentElement.getAttribute('data-theme'))).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); });
    await p.goto(APP); await p.waitForTimeout(1200); return p;
  };
  const th = p => p.evaluate(() => ({ t: document.documentElement.getAttribute('data-theme'), seen: window.__themes, c: typeof viThemeChoice === 'function' ? viThemeChoice() : null }));
  { const p = await open('light', null); const r = await th(p);
    ok(r.t === 'dark' && !r.seen.includes('light'), 'no saved choice, device prefers light: Night with no Daylight flash (' + JSON.stringify(r) + ')');
    ok(r.c === 'dark', 'Settings reads no saved choice as Night'); await p.context().close(); }
  { const p = await open('dark', null); ok((await th(p)).t === 'dark', 'no saved choice, device dark: Night'); await p.context().close(); }
  { const p = await open('dark', 'light'); ok((await th(p)).t === 'light', 'saved Daylight is kept even on a dark device'); await p.context().close(); }
  { const p = await open('light', 'dark'); ok((await th(p)).t === 'dark', 'saved Night is kept on a light device'); await p.context().close(); }
  { const p = await open('light', 'auto'); const r = await th(p);
    ok(r.t === 'light' && r.c === 'auto', 'explicit Follow my device on a light device: Daylight (' + JSON.stringify(r) + ')'); await p.context().close(); }
  { const p = await open('dark', 'auto'); ok((await th(p)).t === 'dark', 'explicit Follow my device on a dark device: Night'); await p.context().close(); }
  { const p = await open('light', null);
    const r = await p.evaluate(() => { viSetTheme('auto'); return { st: localStorage.getItem('vi-theme'), t: document.documentElement.getAttribute('data-theme'), c: viThemeChoice() }; });
    ok(r.st === 'auto' && r.t === 'light' && r.c === 'auto', 'choosing Follow my device in Settings saves auto and follows a light device (' + JSON.stringify(r) + ')');
    const r2 = await p.evaluate(() => { viSetTheme('dark'); return { st: localStorage.getItem('vi-theme'), t: document.documentElement.getAttribute('data-theme') }; });
    ok(r2.st === 'dark' && r2.t === 'dark', 'then choosing Night saves Night'); await p.context().close(); }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
