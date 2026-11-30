// Pro split (owner, 30 Nov 2026: "split is as above but Live stock and portfolio prices and Net worth history and 3D net worth are in vaulter").
//   Every plan: budget, debts, assets and liabilities, net worth now and over time, Net worth in 3D, live prices, house builder Levels 1 and 2, deposit tracker,
//   badges, export, sync, 10 screenshot reads a month.
//   Pro (Pioneer, Lifetime, a tester who keeps Pro, free access): the Entrepreneur tab, the full Wealth Roadmap (roadmap path, next steps, side quests, level ladder),
//   30 screenshot reads a month. Level 3, own design and the AI house model are "coming later"; Household is "coming soon".
// Run: node tests/test_pro_split.js
require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
};
const ROWS = {
  vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
  kept: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: true },
  pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
  lifetime: { is_pioneer: true, is_founder: true, plan: 'founder', tier: 'founder', billing: 'once', pro_kept: false },
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(seed); await p.goto(APP); await p.waitForTimeout(1500);
  const apply = (row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); return true; }, row);

  // ── the screenshot allowance on the device matches the server ──
  const allow = async (k) => { await apply(ROWS[k]); return p.evaluate(() => viShotAllowance()); };
  ok(/^10 screenshot reads a month/.test(await allow('vaulter')), 'Vaulter: 10 screenshot reads a month');
  ok(/^30 screenshot reads a month/.test(await allow('kept')), 'a tester who keeps Pro: 30');
  ok(/^30 screenshot reads a month/.test(await allow('pioneer')), 'Pioneer: 30');
  ok(/^30 screenshot reads a month/.test(await allow('lifetime')), 'Lifetime: 30 (Lifetime is Pro; owner, 30 Nov 2026)');
  await apply({ is_pioneer: false });
  ok(await p.evaluate(() => /^3 screenshot reads a month \(10 on Vaulter, 30 on Pioneer\)/.test(viShotAllowance())), 'no plan: 3 a month, and says 10 on Vaulter, 30 on Pioneer');

  // ── the Wealth Roadmap: Pro parts covered for a Vaulter, rank and badges open ──
  const wr = () => p.evaluate(() => {
    renderAchievements(); viBizGate();
    const vis = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none' && e.offsetParent !== null; };
    const tab = document.getElementById('tab-achievements'); tab.style.display = 'block';
    const r = { locked: tab.classList.contains('vi-wr-locked'), gate: vis('#wr-pro-gate'), rank: vis('#wr-rank'), badges: vis('#wr-collection'), slot: vis('#wr-roadmap-slot'), next: vis('#wr-next'), quests: vis('#wr-quests'), ladder: vis('#wr-ladder'), gateTxt: (document.getElementById('wr-pro-gate') || {}).textContent || '' };
    tab.style.display = 'none'; return r;
  });
  await apply(ROWS.vaulter); let w = await wr();
  ok(w.locked && w.gate && /Part of Pioneer/.test(w.gateTxt), 'Vaulter: the Wealth Roadmap shows the gate, "Part of Pioneer"');
  ok(!w.next && !w.quests && !w.ladder, 'Vaulter: next steps, side quests and the level ladder are covered');
  ok(w.rank && w.badges, 'Vaulter: the level card and the badges stay open (basic achievements are on every plan)');
  for (const k of ['kept', 'pioneer', 'lifetime']) {
    await apply(ROWS[k]); w = await wr();
    ok(!w.locked && !w.gate && w.next && w.quests && w.ladder && w.rank && w.badges, 'the full Wealth Roadmap is open for ' + k);
  }
  await p.evaluate(() => { localStorage.setItem('vi_free', JSON.stringify({ u: null, until: null })); viPaidApply({ is_pioneer: false, is_founder: false, plan: null }); });
  ok(await p.evaluate(() => viFree() && viPro()), 'free access keeps Pro, as today');

  // ── the Overview dashboard roadmap card is Pro too (owner, 30 Nov 2026: lock it, same "Part of Pioneer" treatment) ──
  const ov = (row) => apply(row).then(() => p.evaluate(() => { viBizGate(); showTab('overview'); const card = document.getElementById('fire-roadmap-card'), g = document.getElementById('ov-roadmap-gate');
    const shown = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; return { card: shown(card), gate: shown(g), txt: g ? g.textContent : '' }; }));
  let o = await ov(ROWS.vaulter);
  ok(!o.card && o.gate && /Part of Pioneer/.test(o.txt), 'Vaulter: the dashboard roadmap card is covered by the "Part of Pioneer" gate');
  for (const k of ['kept', 'pioneer', 'lifetime']) { o = await ov(ROWS[k]); ok(o.card && !o.gate, 'the dashboard roadmap card is open for ' + k); }

  // ── net worth history is open on every plan (it used to ask _isPro) ──
  await apply(ROWS.vaulter);
  const h = await p.evaluate(() => { let up = 0; const old = window.showUpgrade; window.showUpgrade = () => { up++; }; openNwHistory(); const m = document.getElementById('nwh-modal'); const open = m && m.style.display === 'flex'; window.showUpgrade = old; if (m) m.style.display = 'none'; return { up, open }; });
  ok(h.up === 0 && h.open, 'Vaulter: Net worth over time opens, no upgrade prompt');

  // ── the plan copy says exactly this, nothing invented ──
  const help0 = require('fs').readFileSync(require('path').join(require('./lib/vi').ROOT, 'src/app/help/help.js'), 'utf8');
  const c = await p.evaluate(() => ({ pts: VI_PLAN_POINTS, set: document.getElementById('set-plan-extras').textContent }));
  ok(c.pts.founder.some((x) => /30 a month/.test(x)) && !c.pts.founder.some((x) => /10 a month/.test(x)), 'Lifetime card: 30 a month');
  ok(c.pts.vaulter.some((t) => /10 a month/.test(t)) && !c.pts.vaulter.some((t) => /30/.test(t)), 'Vaulter card: 10 screenshot reads a month');
  ok(c.pts.pioneer.some((t) => /Entrepreneur tab/.test(t) && /Wealth Roadmap/.test(t)) && c.pts.pioneer.some((t) => /30 a month/.test(t)), 'Pioneer card: Entrepreneur tab, full Wealth Roadmap, 30 a month');
  ok(!c.pts.pioneer.some((t) => /own 3D house design|AI house model|Level 3/.test(t)), 'Pioneer card does not promise own design, the AI house model or Level 3 (coming later)');
  ok(!/Lifetime[^.]*10 screenshot reads/.test(c.set) && !/Lifetime licence \(10/.test(help0), 'Settings and Help no longer give Lifetime 10 reads');
  ok(/10 screenshot reads/.test(c.set) && /30 screenshot reads/.test(c.set) && /full Wealth Roadmap/.test(c.set) && /coming later/.test(c.set) && /Household[^.]*coming soon/.test(c.set), 'Settings plan text: 10 / 30 reads, full Wealth Roadmap, coming later, Household coming soon');
  ok(/net worth/i.test(c.set) && /live (stock|prices)/i.test(c.set), 'Settings plan text names net worth history and live prices as every-plan features');
  const help = (require('fs').readFileSync(require('path').join(require('./lib/vi').ROOT, 'src/app/help/help.js'), 'utf8').split('\n').find((l) => l.indexOf('What plans are there and what do they cost?') > -1) || '');
  ok(/full Wealth Roadmap/.test(help) && /coming later/.test(help) && /10 screenshot reads/.test(help) && /30 screenshot reads/.test(help), 'Help answer: Pioneer adds the full Wealth Roadmap, own design and AI house model are coming later, reads 10 and 30');
  ok(!/—/.test(JSON.stringify(c.pts) + c.set), 'no em dashes in the new copy');

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
