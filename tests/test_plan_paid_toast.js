// A paid account is not sold a plan again (Back Vault-It hidden), and XP / badge toasts never sit on the card wall.
// Run: node tests/test_plan_paid_toast.js
const vi = require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000);
  await p.goto(vi.FILE_URL);
  await p.waitForFunction(() => document.readyState === 'complete' && typeof viPaidChrome === 'function' && typeof checkAchievements === 'function');
  const vis = () => p.evaluate(() => { const e = document.getElementById('vi-back-us-btn'); return !!e && getComputedStyle(e).display !== 'none'; });
  await p.evaluate(() => { localStorage.removeItem('vi_pioneer'); localStorage.removeItem('vi_founder'); const u = JSON.parse(localStorage.getItem('vi_user') || 'null'); if (u) { u.pro = false; localStorage.setItem('vi_user', JSON.stringify(u)); } viPaidChrome(); });
  ok(await vis(), 'no plan: Back Vault-It is in the top bar');
  await p.evaluate(() => { localStorage.setItem('vi_pioneer', 'true'); viPaidChrome(); });
  ok(!(await vis()), 'Pioneer (paid or hand-set): Back Vault-It is hidden');
  await p.evaluate(() => { localStorage.removeItem('vi_pioneer'); localStorage.setItem('vi_founder', 'true'); viPaidChrome(); });
  ok(!(await vis()), 'Lifetime: Back Vault-It is hidden');
  await p.evaluate(() => { localStorage.removeItem('vi_founder'); viPaidChrome(); });
  ok(await vis(), 'back to no plan: button returns');
  // toasts on the wall
  const toastShown = () => p.evaluate(() => document.getElementById('toast').classList.contains('show'));
  const trigger = () => p.evaluate(() => { window._viActed = true; const t = document.getElementById('toast'); t.classList.remove('show'); achState.unlocked = (achState.unlocked || []).filter(x => x !== 'snap1'); window.__snap = 1; try { tryUnlock('snap1'); } catch (e) {} checkAchievements(); return document.getElementById('toast').classList.contains('show'); });
  await p.evaluate(() => { document.documentElement.classList.add('vi-walled'); });
  const walled = await p.evaluate(() => { window._viActed = true; const t = document.getElementById('toast'); t.classList.remove('show'); achState.unlocked = []; achState.xp = 0; checkAchievements(); return t.classList.contains('show'); });
  ok(!walled, 'card wall open: no badge or XP toast');
  await p.evaluate(() => { document.documentElement.classList.remove('vi-walled'); document.getElementById('toast').classList.remove('show'); achState.unlocked = []; achState.xp = 0; checkAchievements(); });
  ok(await toastShown(), 'wall closed: the badge toast shows again');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
