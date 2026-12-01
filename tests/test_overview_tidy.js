// Overview tiles tidy (owner, 30 Nov 2026, dictated; docs/QUEUE.md). Three Overview tiles lose their duplicated lines and tighten up:
//  Net worth in 3D: no "Own, Owe, Net worth" line under the viewport; History, Goals and Snapshots sit on one line straight under the viewport
//    with brand icons for the goals; a "Key" (not "What each column is") under them, two columns on phone and tablet, credit cards as
//    colours only, "1 block = £1,000" and "1 cube = £100" inside it, no "Nine cubes, then a block".
//  Net worth progress: no month / net worth / debt / income line under the viewport; the paragraph is bullets with small teal diamonds;
//    monthly income is a vibrant green (teal stays net worth) in Night and Daylight, in the blocks and their key.
//  Financial Freedom Roadmap: the key under the roadmap, Locked beside Skipped, Standard / Big milestone / Graduation on one line, the
//    heading's subtitle on one line, "Stage 1/30 · Foundation" on one line, no "Current stage" button. The Pioneer-only gate is covered by tests/test_pro_split.js.
// Run: node tests/test_overview_tidy.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi-flag-nw', '1'); localStorage.setItem('vi_view', 'advanced');
  if (localStorage.getItem('pos_debt1')) return;
  localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  if (a.pro) localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 700, type: 'ce' }],
    snapshots: [{ month: '2026-03', nw: 4200, debt: 9800, income: 2300 }, { month: '2026-06', nw: 6900, debt: 9000, income: 2300 }, { month: '2026-08', nw: 9100, debt: 8100, income: 2400 }] }));
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Barclaycard', original: 2500, balance: 2000, rate: 20, min: 60, type: 'credit' }, { id: 2, name: 'Amex Gold', original: 1800, balance: 1500, rate: 22, min: 45, type: 'credit' }, { id: 3, name: 'Car loan', original: 6000, balance: 3100, rate: 7, min: 150, type: 'loan' }] }));
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 6420, rate: 4 }], otherAssets: [], liabilities: [] }));
  localStorage.setItem('ht3', JSON.stringify({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (w, theme, pro) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' });
    await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(w + ' ' + theme + ': ' + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme, pro })})`);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('overview'); }); await p.waitForTimeout(900);
    return p;
  };
  for (const [w, theme] of [[390, 'dark'], [820, 'light'], [1100, 'dark'], [390, 'light']]) {
    const t = w + 'px ' + theme + ': ';
    const p = await open(w, theme, true);
    const info = await p.evaluate(() => {
      const $ = s => document.querySelector(s), r = e => e && e.getBoundingClientRect();
      const stage = $('#nw3d-hero-stage'), more = $('#nw-more'), det = $('.nw3d-legend-wrap'), read = $('#nw3d-hero-read');
      const btns = [...document.querySelectorAll('#nw-more .nw-more-btns button')];
      const goalUse = $('#nw-more button[data-p="goals"] use');
      const rowIcons = [...document.querySelectorAll('#ms-list .ms-ic')];
      det.open = true;
      const leg = $('#nw3d-hero-legend'), legSpans = [...leg.querySelectorAll(':scope > span')];
      const trkSub = $('#nw3d-trk-card .nw3d-sub'), trkRead = $('#nw3d-trk-read'), tkey = $('#nw3d-trk-key');
      const incSw = [...tkey.querySelectorAll(':scope > span')].find(s => /income/i.test(s.textContent));
      const lbl = $('#fire-current-label'), sub = $('.fire-rm-header .fr-sub'), lg = $('.fr-legend');
      const lab = t => [...lg.querySelectorAll(':scope span')].find(s => s.textContent.trim().indexOf(t) === 0);
      const oneLine = e => e && e.getClientRects().length && r(e).height < parseFloat(getComputedStyle(e).lineHeight === 'normal' ? parseFloat(getComputedStyle(e).fontSize) * 1.4 : getComputedStyle(e).lineHeight) * 1.6;
      return {
        readTxt: read.textContent, order: [stage, det, more].map(e => r(e).top), stageBottom: r(stage).bottom,
        btnTops: btns.map(x => Math.round(r(x).top)), btnTexts: btns.map(x => x.textContent.trim()), goalHref: goalUse && goalUse.getAttribute('href'),
        rowEmoji: rowIcons.some(i => /[^\u0000-\u007f]/.test(i.textContent) || !i.querySelector('svg use')),
        summary: det.querySelector('summary').textContent.trim(),
        legText: leg.textContent, legCols: getComputedStyle(leg).gridTemplateColumns.split(' ').length, legDisplay: getComputedStyle(leg).display,
        legSwatches: legSpans.length, legEm: leg.querySelectorAll('em').length,
        keyInside: !!det.querySelector('#nw3d-hero-key'), keyTxt: $('#nw3d-hero-key').textContent,
        trkBullets: [...document.querySelectorAll('#nw3d-trk-card ul li')].length, trkSubIsP: !!trkSub && trkSub.tagName === 'P',
        bulletColour: (() => { const li = $('#nw3d-trk-card ul li'); if (!li) return ''; const cs = getComputedStyle(li, '::before'), pr = document.createElement('i'); pr.style.color = 'var(--teal)'; li.appendChild(pr); const teal = getComputedStyle(pr).color; pr.remove();
          return (cs.backgroundColor === teal && cs.transform !== 'none' ? 'teal diamond' : 'bg ' + cs.backgroundColor + ' tr ' + cs.transform + ' want ' + teal); })(),
        trkReadVisible: trkRead && r(trkRead).height > 2 && getComputedStyle(trkRead).clip !== 'rect(0px, 0px, 0px, 0px)',
        incTop: incSw && (incSw.querySelector('svg polygon:last-child').getAttribute('fill')), nwTop: tkey.querySelector(':scope > span svg polygon:last-child').getAttribute('fill'),
        jumpBtn: !!$('#fire-jump-btn'), lblOne: oneLine(lbl), lblTxt: lbl.textContent, subOne: sub ? (r(sub).height < 22 && sub.scrollWidth <= sub.clientWidth + 1) : null, subW: sub && [sub.scrollWidth, sub.clientWidth, Math.round(r(sub).height)],
        legendAfterRoadmap: r(lg).top >= r($('#fire-timeline-scroll')).bottom - 1,
        skipLock: [lab('Skipped'), lab('Locked')].map(e => e && Math.round(r(e).top)), sizes: [lab('Standard'), lab('Big milestone'), lab('Graduation')].map(e => e && Math.round(r(e).top)),
        lockTxt: lab('Locked') && lab('Locked').innerText.trim(), scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    });
    ok(!/Own\s*£|Owe\s*£/.test(info.readTxt), t + 'no "Own, Owe, Net worth" line under the viewport (' + JSON.stringify(info.readTxt) + ')');
    ok(info.order[0] < info.order[1] && info.order[1] < info.order[2] && info.order[1] >= info.stageBottom - 1 && info.order[1] - info.stageBottom < 80, t + 'the Key straight under the viewport, then History, Goals, Snapshots (owner, 1 Dec 2026: the Key moves above them) (' + info.order.map(Math.round) + ')');
    ok(info.btnTexts.join() === 'History,Goals,Snapshots' && new Set(info.btnTops).size === 1, t + 'the three buttons share one line (' + info.btnTops + ')');
    ok(/#vi-milestone$/.test(info.goalHref || '') && !info.rowEmoji, t + 'Goals take brand icons (button ' + info.goalHref + '), no emoji in the goal rows');
    ok(info.summary === 'Key', t + 'the heading is "Key" (' + info.summary + ')');
    ok(/Credit cards/.test(info.legText) && !/Barclaycard|Amex/.test(info.legText) && info.legEm === 0, t + 'credit cards are colours only, no card names (' + info.legText.slice(0, 120) + ')');
    ok(info.keyInside && /1 block = £1,000/.test(info.keyTxt) && /1 cube = £100/.test(info.keyTxt) && !/Nine cubes/.test(info.keyTxt), t + 'the Key holds 1 block = £1,000 and 1 cube = £100, no "Nine cubes" (' + info.keyTxt + ')');
    if (w <= 900) ok(info.legDisplay === 'grid' && info.legCols === 2, t + 'the Key colours sit in two columns (' + info.legDisplay + ' ' + info.legCols + ')');
    ok(info.trkBullets === 2 && !info.trkSubIsP && info.bulletColour === 'teal diamond', t + 'the progress paragraph is two bullets with small teal diamonds (the tap and drag hint is gone, owner 1 Dec 2026) (' + info.trkBullets + ' ' + info.bulletColour + ')');
    ok(!info.trkReadVisible, t + 'no month / net worth / debt / income line under the progress blocks');
    const hex = s => { const m = String(s).match(/\d+/g).map(Number); return m; };
    const inc = hex(info.incTop), nw = hex(info.nwTop);
    ok(inc[1] > inc[0] + 40 && inc[1] > inc[2] + 40 && Math.abs(inc[1] - nw[1]) + Math.abs(inc[2] - nw[2]) > 60 || (inc[1] > inc[0] + 40 && inc[2] < nw[2] - 40), t + 'monthly income key is green, teal stays net worth (income ' + info.incTop + ', net worth ' + info.nwTop + ')');
    ok(!info.jumpBtn, t + 'no Current stage button');
    ok(info.lblOne && /^STAGE \d+\/\d+ · /i.test(info.lblTxt), t + 'Stage line on one line (' + info.lblTxt + ')');
    ok(info.subOne, t + 'the roadmap subtitle is one line (' + JSON.stringify(info.subW) + ')');
    ok(info.legendAfterRoadmap, t + 'the roadmap key sits under the roadmap');
    if (w <= 900) ok(info.skipLock[0] != null && info.skipLock[0] === info.skipLock[1], t + 'Locked sits beside Skipped (' + info.skipLock + ' ' + info.lockTxt + ')');
    if (w <= 900) ok(info.lockTxt === 'Locked', t + 'the key says just "Locked" on phone and tablet (' + info.lockTxt + ')');
    ok(info.sizes[0] != null && new Set(info.sizes).size === 1, t + 'Standard, Big milestone, Graduation on one line (' + info.sizes + ')');
    ok(!info.scrollX, t + 'no sideways scroll');
    await p.context().close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
