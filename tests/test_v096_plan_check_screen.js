// "Checking your plan" screen (owner, 1 Dec 2026: "utilize the Vault-It icon as a rotating loading icon, like the wheel. So use the icon in detail, large,
// and then centrally align the page text and stuff ... Add days since last logged in. With a streak counter. So with like the dots and the lines, to
// encourage the users to log in more often"). Read back: (1) a large brand mark whose tick dial rotates (the V stays upright); reduced motion pulses;
// (2) everything centred, FCA line still visible; (3) "Last here N days ago"; (4) a track of the last 7 days as dots joined by lines.
// The open days are kept on the device only (vi_visit_days, written by checkStreak).
// Run: node tests/test_v096_plan_check_screen.js
const vi = require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  const b = await chromium.launch();
  // pure model: BST and GMT change over the dates (calendar days, never 24 h blocks)
  {
    const p = await (await b.newContext()).newPage(); await p.goto(vi.FILE_URL);
    const m = await p.evaluate(() => {
      const a = viVisitModel(['2026-10-22', '2026-10-24', '2026-10-25', '2026-10-26'], '2026-10-26');   // the clocks go back on 25 Oct 2026
      const f = viVisitModel(['2026-03-27', '2026-03-28', '2026-03-29'], '2026-03-30');                 // the clocks go forward on 29 Mar 2026
      const n = viVisitModel([], '2026-12-01'), one = viVisitModel(['2026-12-01'], '2026-12-01');
      return { a, f, n, one };
    });
    ok(m.a.run === 3 && m.a.last === 1 && m.a.track.length === 7 && m.a.track[6].today && m.a.track[6].on && !m.a.track[3].on && m.a.track[4].on, 'across the October change: run of 3, last here yesterday, 7 days, today on the right, the gap shows');
    ok(m.f.run === 3 && m.f.last === 1 && !m.f.track[6].on, 'across the March change: 3 days in a row ending yesterday, today not opened yet');
    ok(m.n.run === 0 && m.n.last === null && m.n.first === true, 'no history: first visit, nothing to show');
    ok(m.one.run === 1 && m.one.last === null && m.one.first === true, 'only today in the log: still the first visit');
    await p.context().close();
  }
  for (const th of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w === 390 ? 780 : 900 } }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const today = new Date(), day = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
    await p.addInitScript(([t, days]) => { localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_visit_days', JSON.stringify(days)); localStorage.setItem('vi_last_visit', new Date().toDateString()); },
      [th, [day(6), day(4), day(3), day(2), day(1)]]);
    await p.goto(vi.FILE_URL); await p.waitForTimeout(1200);
    await p.evaluate(() => { document.documentElement.classList.add('vi-walled'); document.getElementById('plan-wall').setAttribute('data-state', 'checking'); viWallPaint(); });
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const wall = document.getElementById('plan-wall'), v = wall.querySelector('[data-view="checking"]');
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const mark = wall.querySelector('.wall-mark'), svgs = [].filter.call(wall.querySelectorAll('.wall-mark svg'), vis);
      const rect = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const mid = (e) => { const x = rect(e); return (x.l + x.r) / 2; };
      const cx = innerWidth / 2;
      const ticks = svgs[0] && svgs[0].querySelector('.ticks');
      const dots = [].slice.call(wall.querySelectorAll('#wall-streak .wall-dot')), lines = [].slice.call(wall.querySelectorAll('#wall-streak .wall-seg'));
      const fca = wall.querySelector('.wall-fca'), who = document.getElementById('wall-who'), links = [].slice.call(wall.querySelectorAll('.wall-foot .wall-link'));
      const small = [].slice.call(wall.querySelectorAll('[data-view="checking"] *, .wall-foot *, .wall-fca')).filter((e) => vis(e) && e.children.length === 0 && (e.textContent || '').trim() && parseFloat(getComputedStyle(e).fontSize) < 10.5).map((e) => e.textContent.trim().slice(0, 20));
      return {
        old: !!v.querySelector('.wall-spin'), eyebrow: vis(v.querySelector('.wall-eyebrow')),
        markVisible: svgs.length === 1, markW: svgs[0] ? rect(svgs[0]).w : 0, markMid: svgs[0] ? mid(svgs[0]) : 0, cx,
        anim: ticks ? getComputedStyle(ticks).animationName : '', animDur: ticks ? getComputedStyle(ticks).animationDuration : '', tickTrans: ticks ? getComputedStyle(ticks).transitionDuration : '',
        h1Mid: mid(v.querySelector('h1')), leadAlign: getComputedStyle(v.querySelector('.wall-lead')).textAlign,
        last: (document.getElementById('wall-last') || {}).textContent || '', streakTxt: (document.getElementById('wall-run') || {}).textContent || '',
        nDots: dots.length, on: dots.filter((d) => d.classList.contains('on')).length, todayDot: dots.filter((d) => d.classList.contains('today')).length, nLines: lines.length, solid: lines.filter((l) => l.classList.contains('on')).length,
        aria: (document.getElementById('wall-streak') || { getAttribute() { return ''; } }).getAttribute('aria-label'),
        trackW: document.getElementById('wall-streak') ? rect(document.getElementById('wall-streak')).w : 0,
        whoMid: vis(who) ? mid(who) : null, whoAlign: getComputedStyle(who).textAlign, fcaVisible: vis(fca) && /Not regulated by the FCA\. Not financial advice\./.test(fca.textContent), fcaAlign: getComputedStyle(fca).textAlign,
        linkRows: [...new Set(links.map((l) => Math.round(rect(l).t)))].length, linkMin: Math.min.apply(null, links.map((l) => rect(l).h)), linksMid: (Math.min.apply(null, links.map((l) => rect(l).l)) + Math.max.apply(null, links.map((l) => rect(l).r))) / 2,
        sideways: document.documentElement.scrollWidth > innerWidth + 1 || wall.scrollWidth > wall.clientWidth + 1, small,
        plansLeft: getComputedStyle(wall.querySelector('[data-view="plans"] .wall-title')).textAlign
      };
    });
    const t = th + ' ' + w + 'px';
    ok(!r.old && !r.eyebrow, t + ': the small ring spinner and the eyebrow are gone from the checking state');
    ok(r.markVisible && r.markW >= (w === 390 ? 150 : 190), t + ': one large brand mark (' + Math.round(r.markW) + ' px) for ' + th);
    ok(Math.abs(r.markMid - r.cx) < 2 && Math.abs(r.h1Mid - r.cx) < 2 && r.leadAlign === 'center', t + ': mark, heading and line are centred');
    ok(r.anim !== 'none' && r.anim !== '' && /^4s$/.test(r.animDur) && /^0s$/.test(r.tickTrans), t + ': the tick dial rotates (' + r.anim + ' ' + r.animDur + ')');
    ok(/^Last here yesterday$/.test(r.last), t + ': "' + r.last + '"');
    ok(r.nDots === 7 && r.nLines === 6 && r.on === 6 && r.todayDot === 1 && /Opened on 6 of the last 7 days/.test(r.aria || ''), t + ': 7 dots, 6 lines, 4 opened, today marked, label "' + r.aria + '"');
    ok(r.solid === 4, t + ': a solid line only between two opened days (' + r.solid + ')');
    ok(/^5 days in a row$/.test(r.streakTxt || ''), t + ': "' + r.streakTxt + '" (today, which the app logs at boot, and the four days before)');
    ok(r.trackW <= 360 + 1 && r.trackW > 0, t + ': the track fits (' + Math.round(r.trackW) + ' px)');
    ok(r.whoAlign === 'center' && r.fcaAlign === 'center' && r.fcaVisible && r.linkMin >= 44 && Math.abs(r.linksMid - r.cx) < 4, t + ': footer, links and FCA line centred, FCA visible, links 44 px tall');
    ok(!r.sideways && r.small.length === 0, t + ': no sideways scroll, no text under 10.5 px' + (r.small.length ? ' ' + r.small.join('|') : ''));
    ok(r.plansLeft !== 'center', t + ': the plans view is left as it was');
    ok(errs.length === 0, t + ': no page errors ' + errs.join(' '));
    await ctx.close();
  }
  // reduced motion: a gentle pulse, no turning; and a first-time device shows no streak or last-here line
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
    await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); });
    await p.goto(vi.FILE_URL); await p.waitForTimeout(1200);
    await p.evaluate(() => { document.documentElement.classList.add('vi-walled'); document.getElementById('plan-wall').setAttribute('data-state', 'checking'); viWallPaint(); });
    const r = await p.evaluate(() => { const t = document.querySelector('.wall-mark .ticks'), vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      return { name: getComputedStyle(t).animationName, streak: vis(document.getElementById('wall-streak')), last: vis(document.getElementById('wall-last')), fca: vis(document.querySelector('.wall-fca')) }; });
    ok(/pulse/i.test(r.name) && !/spin/i.test(r.name), 'reduced motion: the dial pulses, it does not turn (' + r.name + ')');
    ok(!r.streak && !r.last && r.fca, 'first visit on a device: no streak card and no "Last here" line, FCA line still visible');
    await ctx.close();
  }
  // the log is written by the app itself, once a day, kept to 30 days, and never clears anything
  {
    const ctx = await b.newContext(), p = await ctx.newPage();
    await p.addInitScript(() => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_streak', '3'); const d = new Date(Date.now() - 86400000); localStorage.setItem('vi_last_visit', d.toDateString()); localStorage.setItem('keepme', 'yes'); } });
    await p.goto(vi.FILE_URL); await p.waitForTimeout(1200);
    const first = await p.evaluate(() => JSON.parse(localStorage.getItem('vi_visit_days') || '[]'));
    await p.reload(); await p.waitForTimeout(1200);
    const second = await p.evaluate(() => ({ days: JSON.parse(localStorage.getItem('vi_visit_days') || '[]'), keep: localStorage.getItem('keepme') }));
    const today = iso(new Date());
    ok(first.includes(today) && first.length === 4 && second.days.length === first.length && second.keep === 'yes', 'an existing user is backfilled from the streak (3 days), today is added once, reloading adds nothing, nothing is cleared: ' + JSON.stringify(first));
    const exp = await p.evaluate(() => typeof _VI_EXPORT_KEYS !== 'undefined' && _VI_EXPORT_KEYS.indexOf('vi_visit_days') >= 0);
    ok(exp, 'vi_visit_days is in the data export list');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
