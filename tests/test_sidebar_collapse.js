// v0.96 side bar (owner, 29 Nov 2026: "Move the profile card to the top of the side bar" ... "allow users to collapse sections in side bar"; 14 Nov: "make the
// categories on the side in the sidebar collapsible"). Checks, at 1100 (Night) and 390 (Daylight, the phone drawer):
//   1  the profile card, with its Settings button, is the first block in the side bar, above the ledger and the currency switcher
//   2  every ledger category has a header button (aria-expanded, aria-controls, 44 px tall); click, Enter and Space toggle it and hide its body
//   3  the state is kept per device (vi-sb-collapsed), survives a reload and a re-draw of the ledger; default is all open; bad stored data opens all
//   4  every figure reads the same before, during and after collapse
//   5  prefers-reduced-motion: no transition on the body or the chevron
//   6  no sideways scroll; no page errors
// Run: node tests/test_sidebar_collapse.js   (VI_APP=file:///path/to/index.html to test another copy)
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const src = require('fs').readFileSync(__dirname + '/test_nw3d.js', 'utf8');
const seed = eval('(' + src.slice(src.indexOf('const seed = (o) =>') + 'const seed = '.length, src.indexOf('// WCAG AA')).trim().replace(/;$/, '') + ')');
const KEY = 'vi-sb-collapsed';
// Wait for a category to finish folding or opening (the 0.2 s transition can run long on a loaded machine), up to 5 s, instead of a fixed pause.
// Closing also waits for visibility to flip to hidden: it switches at the end of the transition, a frame or so after the height reaches 0.
const settle = (p, key, exp) => p.waitForFunction(([k, e]) => { const h = document.querySelector('#sb-ledger .sb-lg-h[data-sec="' + k + '"]');
  if (!h || h.getAttribute('aria-expanded') !== e) return false; const body = document.getElementById(h.getAttribute('aria-controls'));
  if (!body) return true; const H = body.getBoundingClientRect().height; return e === 'false' ? H === 0 && getComputedStyle(body).visibility === 'hidden' : H > 0; }, [key, exp], { timeout: 5000 }).catch(() => {});
const heads = () => [...document.querySelectorAll('#sb-ledger .sb-lg-h')].map(h => {
  const body = document.getElementById(h.getAttribute('aria-controls')), r = h.getBoundingClientRect();
  return { tag: h.tagName, text: h.textContent.trim(), exp: h.getAttribute('aria-expanded'), ctl: !!body, bodyH: body ? Math.round(body.getBoundingClientRect().height) : -1,
    bodyVis: body ? getComputedStyle(body).visibility : '', h: Math.round(r.height), key: h.dataset.sec };
});
const figs = () => { const o = {}; document.querySelectorAll('#sb-ledger .sb-lg').forEach(r => { o[r.dataset.k + '|' + r.querySelector('.sb-lg-l').textContent] = r.querySelector('.sb-val').textContent; }); return o; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (theme, w, o) => {
    o = o || {}; const mob = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await ctx.route(/^https?:/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(theme + ' ' + w + ' ' + e.message));
    await p.addInitScript(seed, { theme, flag: true });
    if (o.stored != null) await p.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded-sb')) { localStorage.setItem(k, v); sessionStorage.setItem('seeded-sb', '1'); } }, [KEY, o.stored]);
    await p.goto(APP); await p.waitForTimeout(1600);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('overview'); updateKPIs(); renderSummaryCards(); if (!_sidebarOpen) toggleSidebar(); }); await p.waitForTimeout(600);
    return p;
  };
  for (const [theme, w] of [['dark', 1100], ['light', 390]]) {
    const T = theme + ' ' + w + ': ';
    let p = await open(theme, w);
    // 1 the card is first
    const top = await p.evaluate(() => {
      const sb = document.getElementById('left-sidebar'), first = sb.firstElementChild, card = document.getElementById('sb-pioneer-card'), led = document.getElementById('sb-ledger'),
        cur = sb.querySelector('.vi-currency-switcher'), set = sb.querySelector('button[onclick="showSettings()"]'), r = e => e.getBoundingClientRect();
      return { first: first.id, inFirst: first.contains(card) && first.nextElementSibling.contains(set), cardTop: r(card).top, ledTop: r(led).top, curTop: r(cur).top, setTop: r(set).top, setBot: r(set).bottom, cardBot: r(card).bottom,
        pad: parseFloat(getComputedStyle(card).paddingTop), open: sb.classList.contains('open'), left: Math.round(r(sb).left), hasCard: !!card.querySelector('.vc, .vc-empty') };
    });
    ok(top.open && top.left >= 0, T + 'the side bar (drawer) is open');
    ok(top.first === 'sb-profile-section' && top.inFirst && top.hasCard, T + 'the profile section is the first block, with Settings straight after it (got #' + top.first + ')');
    ok(top.cardTop < top.curTop && top.cardTop < top.ledTop && top.setTop >= top.cardBot - 1 && top.setBot <= top.curTop + 1, T + 'card, then Settings, then the currency switcher and ledger (' + [top.cardTop, top.setTop, top.curTop, top.ledTop].map(Math.round).join(' < ') + ')');
    ok(top.pad === 30, T + 'the card keeps its 30 px room (' + top.pad + ')');
    // 2 headers
    const hs = await p.evaluate(heads);
    const names = hs.map(x => x.text);
    ok(hs.length >= 6 && ['Overview', 'What you own', 'House deposit', 'What you owe', 'Monthly budget'].every(n => names.includes(n)) && names.some(n => /^Liabilit/.test(n)), T + 'every category has a header (' + names.join(', ') + ')');
    ok(hs.every(x => x.tag === 'BUTTON' && x.exp === 'true' && x.ctl && x.bodyH > 0), T + 'default: every category is a button, open, controlling a body');
    ok(hs.every(x => x.h >= 44), T + 'each header is at least 44 px tall (' + Math.min(...hs.map(x => x.h)) + ')');
    ok(await p.evaluate(() => { const c = localStorage.getItem('vi-sb-collapsed'); return c == null || c === '[]'; }), T + 'nothing is stored until the user collapses something');
    const before = await p.evaluate(figs), nBefore = Object.keys(before).length;
    const hdr = (k) => '#sb-ledger .sb-lg-h[data-sec="' + k + '"]';
    await p.click(hdr('owe')); await settle(p, 'owe', 'false');
    let st = await p.evaluate(heads); const owe = st.find(x => x.key === 'owe');
    ok(owe && owe.exp === 'false' && owe.bodyH === 0 && owe.bodyVis === 'hidden', T + 'click closes "What you owe" (aria-expanded false, body hidden) ' + JSON.stringify(owe));
    ok(st.filter(x => x.key !== 'owe').every(x => x.exp === 'true' && x.bodyH > 0), T + 'the other categories stay open');
    ok(JSON.stringify(await p.evaluate(figs)) === JSON.stringify(before), T + 'every figure reads the same with a category collapsed (' + nBefore + ' lines)');
    await p.focus(hdr('owe')); await p.keyboard.press('Enter'); await settle(p, 'owe', 'true');
    st = await p.evaluate(heads); ok(st.find(x => x.key === 'owe').exp === 'true' && st.find(x => x.key === 'owe').bodyH > 0, T + 'Enter opens it again');
    await p.focus(hdr('budget')); await p.keyboard.press('Space'); await settle(p, 'budget', 'false');
    st = await p.evaluate(heads); ok(st.find(x => x.key === 'budget').exp === 'false' && st.find(x => x.key === 'budget').bodyH === 0, T + 'Space closes "Monthly budget"');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.sec) === 'budget', T + 'focus stays on the header after the toggle');
    // 3 remembered
    await p.click(hdr('owe')); await p.waitForTimeout(450);
    const stored = await p.evaluate(k => localStorage.getItem(k), KEY);
    let arr = null; try { arr = JSON.parse(stored); } catch (e) {}
    ok(Array.isArray(arr) && arr.length === 2 && arr.includes('owe') && arr.includes('budget'), T + 'the collapsed set is kept on the device (' + stored + ')');
    await p.evaluate(() => viRenderLedger()); await p.waitForTimeout(100);
    st = await p.evaluate(heads); ok(st.find(x => x.key === 'owe').exp === 'false' && st.find(x => x.key === 'budget').exp === 'false' && st.find(x => x.key === 'own').exp === 'true', T + 'a re-draw of the ledger keeps the state');
    await p.reload(); await p.waitForTimeout(1600);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('overview'); updateKPIs(); renderSummaryCards(); if (!_sidebarOpen) toggleSidebar(); }); await p.waitForTimeout(600);
    st = await p.evaluate(heads);
    ok(st.find(x => x.key === 'owe').exp === 'false' && st.find(x => x.key === 'owe').bodyH === 0 && st.find(x => x.key === 'budget').exp === 'false' && st.filter(x => x.exp === 'true').length === st.length - 2, T + 'after a reload the same two stay closed');
    ok(JSON.stringify(await p.evaluate(figs)) === JSON.stringify(before), T + 'after the reload every figure is unchanged');
    // 4 sideways scroll, with and without
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.getElementById('left-sidebar').scrollWidth <= document.getElementById('left-sidebar').clientWidth + 1), T + 'no sideways scroll');
    await p.context().close();
    // bad stored data opens everything and does not throw
    p = await open(theme, w, { stored: '{not json' });
    st = await p.evaluate(heads); ok(st.length >= 6 && st.every(x => x.exp === 'true' && x.bodyH > 0), T + 'unreadable stored data: everything opens, nothing breaks');
    await p.context().close();
    p = await open(theme, w, { stored: '"owe"' });
    st = await p.evaluate(heads); ok(st.length >= 6 && st.every(x => x.exp === 'true'), T + 'stored data of the wrong shape: everything opens');
    await p.context().close();
    p = await open(theme, w, { stored: JSON.stringify(['house', 'nonsense']) });
    st = await p.evaluate(heads); ok(st.find(x => x.key === 'deposit') && st.filter(x => x.exp === 'false').length === 0, T + 'unknown names in the stored data are ignored');
    await p.context().close();
  }
  // 5 reduced motion (and, without it, a short transition on the body)
  {
    const g = () => { const h = document.querySelector('#sb-ledger .sb-lg-h'), body = document.getElementById(h.getAttribute('aria-controls')), c = h.querySelector('svg');
      const d = s => String(s).split(',').every(x => parseFloat(x) === 0); return { bodyNone: d(getComputedStyle(body).transitionDuration), chevNone: d(getComputedStyle(c).transitionDuration), bodyDur: getComputedStyle(body).transitionDuration }; };
    let p = await open('dark', 1100, { reduce: true }); const r = await p.evaluate(g);
    ok(r.bodyNone && r.chevNone, 'reduced motion: no transition on the body or the chevron (' + r.bodyDur + ')');
    await p.context().close();
    p = await open('dark', 1100); const m = await p.evaluate(g);
    ok(!m.bodyNone && parseFloat(m.bodyDur) <= 0.3, 'motion welcome: a short height transition (' + m.bodyDur + ')');
    await p.context().close();
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
