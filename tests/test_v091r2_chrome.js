// v0.9.1 round 2, chunk A (chrome): R1 wordmark in proportion + swinging dial, R23/R24 profile card (nothing cut off, the photo, no foil on the photo; the credit-card ratio went with the v0.96 redesign),
// R25 Daylight page background off white with a faint teal (was: more saturated beige), R26 Night header in Daylight (?hdr=paper keeps the paper one), R27 animated Night/Daylight switch.
// Run: node tests/test_v091r2_chrome.js   (VI_INDEX points the test at another checkout, as in test_v091_chrome.js)
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const seed = ({ t, png, user }) => {
  if (t && !localStorage.getItem('vi-theme')) localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi-tour-done', '1');
  if (user) localStorage.setItem('vi_user', JSON.stringify({ name: 'Pete Thickett', job: 'Founder', dream: 'Architect', saveArch: 'The Investor', spendArch: 'Impulse Reactor', avatar: png, joined: '2026-01-05' }));
};
const HIDE = '#welcome-overlay,#login-overlay,#sync-banner,#pro-offer-modal,#trial-banner,#tester-welcome,#vi-fb-nudge,#demo-chip,#pwa-install-banner{display:none!important}';
const open = async (b, w, h, theme, o = {}) => {
  const phone = w < 600;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, colorScheme: theme === 'light' ? 'light' : 'dark', reducedMotion: o.rm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/rest/v1/rpc/campaign_counts', r => r.abort());
  await p.addInitScript(seed, { t: o.noTheme ? '' : theme, png: PNG, user: o.user !== false });
  await p.goto(INDEX + (o.q || '')); await p.waitForTimeout(1400);
  await p.addStyleTag({ content: HIDE });
  return p;
};
// WCAG contrast of two computed colours (rgb / rgba strings)
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hsl = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; return { s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l }; };

(async () => {
  const b = await chromium.launch();
  for (const theme of ['dark', 'light']) for (const [w, h] of [[1440, 900], [1100, 900], [768, 900], [390, 844], [360, 740]]) {
    const p = await open(b, w, h, theme); const T = w + ' ' + theme + ': ';

    // ── R1: wordmark in proportion with the icon; the dial swings left and right by varying degrees ──
    const m = await p.evaluate(() => {
      const mk = [...document.querySelectorAll('#topnav .vi-mark svg')].find(s => s.getBoundingClientRect().width > 0), lg = document.querySelector('#topnav .logo.wm');
      const mr = mk.getBoundingClientRect(), lr = lg.getBoundingClientRect(), fs = parseFloat(getComputedStyle(lg).fontSize);
      const angs = []; for (let i = 0; i < 8; i++) { viMarkTurn(); angs.push(window.viMarkDial); }
      return { mark: Math.round(mr.width), fs, lw: Math.round(lr.width), lh: lr.height, vis: lr.width > 0, angs };
    });
    ok(m.vis && m.fs >= m.mark * 0.5, T + 'wordmark is in proportion with the icon: font ' + m.fs + ' px for a ' + m.mark + ' px mark (at least half)');
    ok(m.angs.some(a => a > 0) && m.angs.some(a => a < 0), T + 'the dial turns both ways (' + m.angs.join(', ') + ')');
    ok(new Set(m.angs.map(Math.abs)).size >= 3 && m.angs.every(a => Math.abs(a) <= 60), T + 'by varying degrees, never more than 60 (' + m.angs.join(', ') + ')');
    ok(await p.evaluate(() => { const d = document.documentElement; return d.scrollWidth <= d.clientWidth + 1; }), T + 'no sideways scroll with the bigger wordmark');

    // ── R23/R24, as redesigned in v0.96 (option C, owner 29 Nov 2026: "I likw this design"): the side bar profile card. The credit-card ratio went with the
    //    redesign (the card is now as tall as its wall needs); still checked: nothing cut off with any rank name, the photo shows, no foil on the photo, the edge keeps it
    if (w >= 1024 || w === 390) {
      const opened = await p.evaluate(() => { const sb = document.getElementById('left-sidebar'); if (sb && !sb.classList.contains('open')) { try { toggleSidebar(); return true; } catch (e) {} } return false; });
      await p.waitForTimeout(500);
      const c = await p.evaluate(() => {
        renderPioneerCard(); const f = document.querySelector('#sb-pioneer-card .vc-face'), av = f.querySelector('.vc-av'), img = av.querySelector('img'), ar = av.getBoundingClientRect();
        return { over: f.scrollHeight - f.clientHeight, overW: f.scrollWidth - f.clientWidth, photo: Math.round(ar.width), photoH: Math.round(ar.height), img: !!img,
          anim: getComputedStyle(av).animationName, filter: getComputedStyle(av).filter, imgFilter: img ? getComputedStyle(img).filter : 'none', imgAnim: img ? getComputedStyle(img).animationName : 'none' };
      });
      const lv = await p.evaluate(() => { const out = []; for (const n of [0, 745, 4000, 20000, 90000]) { try { const w = wrState(); w.s = { 'firstLog.0': n }; w.q = {}; w.m = {}; w.h = {}; } catch (e) {} renderPioneerCard();
        const f = document.querySelector('#sb-pioneer-card .vc-face'), fr = f.getBoundingClientRect();
        const cut = [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < fr.left - 0.5 || r.right > fr.right + 0.5 || r.bottom > fr.bottom + 0.5 || (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible')); }).length;
        out.push({ n, name: f.querySelector('.vc-lvname').textContent, over: f.scrollHeight - f.clientHeight + f.scrollWidth - f.clientWidth + cut * 99 }); } return out; });
      ok(lv.every(r => r.over <= 1), T + 'with every rank name the card holds and nothing is cut off (' + lv.map(r => r.name + ' ' + r.over).join('; ') + ')');
      ok(c.over <= 1 && c.overW <= 1, T + 'nothing is cut off inside the card (overflow ' + c.over + ' / ' + c.overW + ' px)');
      ok(c.img && c.photo >= 48 && c.photoH >= 48, T + 'the profile photo shows in the tile (' + c.photo + ' x ' + c.photoH + ')');
      ok(c.anim === 'none' && c.filter === 'none' && c.imgFilter === 'none' && c.imgAnim === 'none', T + 'no holographic effect on the photo (animation ' + c.anim + ', filter ' + c.filter + ')');
      await p.evaluate(() => document.querySelector('#sb-pioneer-card .vc').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);   // the foil runs while the card is in view
      ok(await p.evaluate(() => getComputedStyle(document.querySelector('#sb-pioneer-card .vc')).animationName !== 'none'), T + 'the card itself keeps its holographic edge while it is on screen');
      if (opened && w >= 1024) { await p.evaluate(() => { try { toggleSidebar(); } catch (e) {} }); await p.waitForTimeout(300); }
    }

    // ── R25 / R26: Daylight page background, header ──
    const d = await p.evaluate(() => { const nav = getComputedStyle(document.getElementById('topnav')), body = getComputedStyle(document.body);
      const q = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect().width ? getComputedStyle(e).color : null; };
      return { navBg: nav.backgroundColor, body: body.backgroundColor, tab: q('#topnav .tab-btn .nav-tab-label') || q('#topnav .tab-btn'), nw: q('#nav-nw'), wm: q('#topnav .logo.wm'), hdr: document.documentElement.getAttribute('data-hdr') , icons: [...document.querySelectorAll('#vi-tabs .tab-btn:not([hidden])')].map(t => { let e = t.parentElement, bg = null; while (e && !bg) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)/.test(c)) bg = c; e = e.parentElement; } return [t.dataset.tab, getComputedStyle(t.querySelector('.vi-ic')).color, bg]; }), wmB: getComputedStyle(document.querySelector('#topnav .logo.wm')).color, wmIt: getComputedStyle(document.querySelector('#topnav .logo.wm b')).color }; });
    if (theme === 'light') {
      const s = hsl(d.body);
      ok(s.s >= 0.1 && s.s <= 0.25 && s.l >= 0.93 && s.l <= 0.97, T + 'Daylight page background is off white with a faint teal (owner, 29 Nov: #F1F5F4) (' + d.body + ', S ' + s.s.toFixed(2) + ', L ' + s.l.toFixed(2) + ')');
      // owner, 30 Nov 2026: "the icons on the top, the menu tab, create a daylight version of those" (replaces R26, the Night header in Daylight)
      ok(d.navBg !== 'rgb(8, 8, 8)' && hsl(d.navBg).l > 0.9, T + 'the Daylight header is light (' + d.navBg + ')');
      ok(d.tab && contrast(d.tab, d.navBg) >= 4.5 && contrast(d.nw, d.navBg) >= 4.5 && contrast(d.wm, d.navBg) >= 4.5, T + 'header text reads on the light bar (tab ' + d.tab + ', net worth ' + d.nw + ', wordmark ' + d.wm + ')');
      ok(d.icons.length >= 7 && d.icons.every(x => contrast(x[1], x[2]) >= 3), T + 'every tab icon keeps its colour role and reads on the light tab bar, AA 3:1 (' + d.icons.map(x => x[0] + ' ' + contrast(x[1], x[2]).toFixed(1)).join(', ') + ')');
      ok(d.wmB === 'rgb(11, 31, 34)' && (([r, g, bl]) => g > r * 2 && bl > r * 2)(d.wmIt.match(/[\d.]+/g).map(Number)) && contrast(d.wmIt, d.navBg) >= 4.5, T + 'wordmark: Vault in ink, It in teal (' + d.wmB + ', ' + d.wmIt + ')');
    } else ok(d.navBg === 'rgb(8, 8, 8)' && !d.hdr, T + 'Night header is unchanged (' + d.navBg + ')');
    ok(p.errs.length === 0, T + 'no page errors ' + p.errs.slice(0, 1));

    // ── R27: the animated switch ──
    const s = await p.evaluate(() => { const bt = document.getElementById('vi-theme-btn'), r = bt.getBoundingClientRect(), tr = bt.querySelector('.vi-sw-track'), kn = bt.querySelector('.vi-sw-knob');
      const tk = tr && tr.getBoundingClientRect(), kk = kn && kn.getBoundingClientRect();
      return { role: bt.getAttribute('role'), checked: bt.getAttribute('aria-checked'), pressed: bt.getAttribute('aria-pressed'), label: bt.getAttribute('aria-label'), theme: document.documentElement.getAttribute('data-theme'), w: r.width, h: r.height,
        tw: tk && Math.round(tk.width), th: tk && Math.round(tk.height), kw: kk && Math.round(kk.width), lbl: !!bt.querySelector('.vi-th-lbl'), title: bt.title, anim: bt.classList.contains('vi-th-anim') }; });
    ok(s.role === 'switch' && s.checked === (s.theme === 'dark' ? 'true' : 'false') && s.pressed === null && s.label === 'Night mode', T + 'role=switch, aria-checked matches the theme, fixed label (' + s.role + '/' + s.checked + '/' + s.label + ')');
    ok(s.w >= 44 && s.h >= 44, T + 'hit area at least 44 x 44 (' + Math.round(s.w) + ' x ' + Math.round(s.h) + ')');
    const want = w >= 1024 ? [64, 32, 26] : w >= 600 ? [56, 30, 24] : [48, 26, 20];
    ok(s.tw === want[0] && s.th === want[1] && s.kw === want[2], T + 'track ' + want[0] + ' x ' + want[1] + ', knob ' + want[2] + ' (got ' + s.tw + ' x ' + s.th + ', knob ' + s.kw + ')');
    ok(!s.lbl && /^Switch to (Night|Daylight)$/.test(s.title) && s.title.includes(theme === 'light' ? 'Night' : 'Daylight'), T + 'no text label, hover tip says where it goes (' + s.title + ')');
    ok(await p.evaluate(() => { const d = document.documentElement; return d.scrollWidth <= d.clientWidth + 1; }), T + 'no sideways scroll with the switch');
    // Space and Enter toggle; the choice is stored
    await p.focus('#vi-theme-btn'); await p.keyboard.press('Space'); await p.waitForTimeout(250);
    let t2 = await p.evaluate(() => [document.documentElement.getAttribute('data-theme'), localStorage.getItem('vi-theme'), document.getElementById('vi-theme-btn').getAttribute('aria-checked')]);
    const flip = theme === 'dark' ? 'light' : 'dark';
    ok(t2[0] === flip && t2[1] === flip && t2[2] === (flip === 'dark' ? 'true' : 'false'), T + 'Space switches to ' + flip + ' and stores it (' + t2 + ')');
    await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    t2 = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
    ok(t2 === theme, T + 'Enter switches back (' + t2 + ')');
    // knob contrast against its sky, both scenes (knob fill vs sky fill, from the computed styles)
    for (const th of ['dark', 'light']) {
      await p.evaluate(t => { if (document.documentElement.getAttribute('data-theme') !== t) viToggleTheme(); }, th); await p.waitForTimeout(700);
      const k = await p.evaluate(() => { const bt = document.getElementById('vi-theme-btn'); const kn = getComputedStyle(bt.querySelector('.vi-sw-knob')).backgroundColor, tr = getComputedStyle(bt.querySelector('.vi-sw-track')), hd = getComputedStyle(document.getElementById('topnav')).backgroundColor;
        return { kn, sky: tr.backgroundColor, edge: tr.borderTopColor, hd, kx: bt.querySelector('.vi-sw-knob').getBoundingClientRect().x - bt.querySelector('.vi-sw-track').getBoundingClientRect().x }; });
      ok(contrast(k.kn, k.sky) >= 3, T + th + ' scene: knob against its sky at least 3:1 (' + k.kn + ' on ' + k.sky + ' = ' + contrast(k.kn, k.sky).toFixed(2) + ')');
      ok(contrast(k.edge, k.hd) >= 3, T + th + ' scene: track edge against the header at least 3:1 (' + k.edge + ' on ' + k.hd + ' = ' + contrast(k.edge, k.hd).toFixed(2) + ')');
      ok(th === 'dark' ? k.kx + want[2] / 2 > want[0] / 2 + 6 : k.kx + want[2] / 2 < want[0] / 2 - 6, T + th + ' scene: the knob is on the ' + (th === 'dark' ? 'right' : 'left') + ' (' + Math.round(k.kx) + ')');
    }
    // the stored choice wins after a reload
    await p.evaluate(() => { localStorage.setItem('vi-theme', 'light'); }); await p.reload(); await p.waitForTimeout(900);
    const rl = await p.evaluate(() => [document.documentElement.getAttribute('data-theme'), document.getElementById('vi-theme-btn').getAttribute('aria-checked'), document.getElementById('vi-theme-btn').classList.contains('vi-th-anim')]);
    ok(rl[0] === 'light' && rl[1] === 'false', T + 'after a reload the stored theme wins and the switch matches (' + rl + ')');
    await p.context().close();
  }

  // first visit is Night whatever the device says (owner, 30 Nov 2026; before that it followed the device); the stored choice beats the device
  for (const [scheme, want] of [['light', 'dark'], ['dark', 'dark']]) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: scheme }); const p = await ctx.newPage();
    await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); }); await p.goto(INDEX); await p.waitForTimeout(700);
    const got = await p.evaluate(() => [document.documentElement.getAttribute('data-theme'), document.getElementById('vi-theme-btn').getAttribute('aria-checked')]);
    ok(got[0] === want && got[1] === (want === 'dark' ? 'true' : 'false'), 'first visit (no saved choice) on a ' + scheme + ' device starts in ' + want + ' with the switch to match (' + got + ')');
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: 'light' }); const p = await ctx.newPage();
    await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi-theme', 'dark'); }); await p.goto(INDEX); await p.waitForTimeout(700);
    ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', 'a stored Night choice beats a light device');
    await ctx.close();
  }

  // ?hdr=night shows the old Night header in Daylight (R26), so the owner can compare
  { const p = await open(b, 1100, 900, 'light', { q: '?hdr=night' });
    const nb = await p.evaluate(() => getComputedStyle(document.getElementById('topnav')).backgroundColor);
    ok(nb === 'rgb(8, 8, 8)', '?hdr=night shows the Night header in Daylight (' + nb + ')');
    await p.context().close(); }

  // reduced motion: the dial stays still, the switch has no transition, the card has no animation on the photo
  for (const [w, h] of [[1100, 900], [390, 844]]) {
    const p = await open(b, w, h, 'dark', { rm: true });
    const r = await p.evaluate(() => { const a0 = window.viMarkDial; viMarkTurn(); viMarkTurn(); const bt = document.getElementById('vi-theme-btn'), kn = bt.querySelector('.vi-sw-knob'), sc = [...bt.querySelectorAll('*')].map(e => getComputedStyle(e)).concat(getComputedStyle(kn));
      return { a0, a1: window.viMarkDial, tr: sc.map(c => c.transitionDuration.split(',').map(x => parseFloat(x)).reduce((a, x) => Math.max(a, x), 0)).reduce((a, x) => Math.max(a, x), 0), an: sc.map(c => c.animationName).filter(n => n !== 'none') }; });
    ok(r.a0 === 0 && r.a1 === 0, w + ' reduced motion: the dial stays still (' + r.a0 + ', ' + r.a1 + ')');
    ok(r.tr === 0 && r.an.length === 0, w + ' reduced motion: the switch has no transition or animation (' + r.tr + 's, ' + r.an + ')');
    await p.context().close();
  }

  // the switch has a visible focus ring
  { const p = await open(b, 1100, 900, 'dark'); await p.keyboard.press('Tab');
    await p.focus('#vi-theme-btn'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    const f = await p.evaluate(() => { const c = getComputedStyle(document.getElementById('vi-theme-btn')); return [document.activeElement.id, c.outlineStyle, c.outlineWidth, c.outlineOffset]; });
    ok(f[0] === 'vi-theme-btn' && f[1] !== 'none' && parseFloat(f[2]) >= 2 && parseFloat(f[3]) >= 2, 'keyboard focus shows a 2 px ring, 2 px out (' + f + ')');
    await p.context().close(); }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
