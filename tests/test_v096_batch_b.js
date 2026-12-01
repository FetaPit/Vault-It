// Owner's batch B, 1 Dec 2026 (voice-dictated; docs/QUEUE.md batch B line): the House Builder tab. Checked at 390, 820 and 1100 in Night and Daylight.
//  B1 "Powered by Vault-It's Laymora engine" a smaller size (10.5 px, the floor)      B2 the L is four bricks: three stacked and a foot
//  B3 the L after the words, "Laymora" in teal                                         B4 a subtle gold stroke on the left-facing faces of the L only
//  B5 the house type control top left, close to the top, the whole name (no ellipsis)  B6 its pictogram 25% bigger (38 to 48 px, 34 to 42 on a phone)
//  B8 the guide panel is gone                                                          B9 bar: eye, minus, plus, drag mode, expand; no reset; expand icon 15% smaller; 44 px targets; the eye hides the labels
//  B10 no controls hint under the viewport                                             B11 "What your Budget could do for this deposit" in gold, on one line
//  B12 expanded: the expand icon flips to the inward arrows
// Run: node tests/test_v096_batch_b.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const t = th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => {
      const R = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const pw = document.querySelector('.hb-powered'), sp = pw.querySelector('span'), nm = pw.querySelector('.hb-lay-name'), ic = pw.querySelector('svg');
      const probe = (v) => { const d = document.createElement('i'); d.style.color = v; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const sym = document.getElementById('vi-laymora'), lm = sym ? [...sym.querySelectorAll('.lm-l')] : [];
      const scene = document.getElementById('house-scene'), chip = document.getElementById('hbt-chip'), nmB = chip.querySelector('.hbt-chip-txt b'), tok = chip.querySelector('.hbt-chip-tok');
      const bar = document.getElementById('hud-bar-house'), btns = [...bar.querySelectorAll('button')];
      const full = document.getElementById('hud-full'), small = [...document.querySelectorAll('.hb-powered *, .hb-powered')].map((e) => parseFloat(getComputedStyle(e).fontSize));
      return {
        powFs: parseFloat(getComputedStyle(pw).fontSize), txt: sp.textContent.trim(), nm: nm && nm.textContent, nmCol: nm && getComputedStyle(nm).color, teal: probe('var(--teal)'),
        order: ic && sp ? R(ic).l >= R(sp).r - 1 : false, icW: ic ? R(ic).w : 0,
        nBricks: lm.length, gold: lm.map((e) => getComputedStyle(e).stroke), nPaths: sym ? sym.querySelectorAll('path').length : 0,
        chipL: R(chip).l - R(scene).l, chipT: R(chip).t - R(scene).t, chipR: R(chip).r, sceneR: R(scene).r, nmTrunc: nmB.scrollWidth > nmB.clientWidth + 1 || getComputedStyle(nmB).textOverflow === 'ellipsis', nmTxt: nmB.textContent, tokW: R(tok).w,
        guide: !!document.getElementById('vp-guide-house') || !!document.querySelector('#house-scene .vp-guide-tab'),
        ids: btns.map((x) => x.id), sizes: btns.map((x) => [Math.round(R(x).w), Math.round(R(x).h)]), fullIc: R(full.querySelector('svg')).w, bigIc: R(btns[1].querySelector('svg')).w,
        hint: !!document.querySelector('#tab-house .vp-key') || /RIGHT-DRAG/.test(document.getElementById('tab-house').innerText),
        small: small.filter((x) => x < 10.5).length
      };
    });
    ok(r.powFs === 10.5 && /^Powered by Vault-It's Laymora engine$/.test(r.txt) && r.small === 0, t + ': the Laymora line is 10.5 px, the smallest allowed (' + r.powFs + ')');
    ok(r.nm === 'Laymora' && r.nmCol === r.teal, t + ': "Laymora" is teal');
    ok(r.order && r.icW >= 18, t + ': the L mark sits after the words (' + Math.round(r.icW) + ' px)');
    ok(r.nBricks === 4 && r.nPaths === 12 && r.gold.every((g) => /^rgb/.test(g) && g !== 'none'), t + ': the L is four bricks, the left-facing face of each with a gold stroke (' + r.nBricks + ' bricks, ' + r.nPaths + ' faces)');
    ok(r.chipL >= 0 && r.chipL <= 14 && r.chipT >= 0 && r.chipT <= 8, t + ': the house type control is top left, close to the top (' + Math.round(r.chipL) + ', ' + Math.round(r.chipT) + ')');
    ok(!r.nmTrunc && r.nmTxt === 'Terraced', t + ': the whole name shows, no ellipsis ("' + r.nmTxt + '")');
    ok(Math.abs(r.tokW - (w < 600 ? 42 : 48)) < 1.5, t + ': the house pictogram is 25% bigger (' + Math.round(r.tokW) + ' px)');
    ok(!r.guide, t + ': the guide panel is gone');
    ok(r.ids.join(',') === 'hud-eye,hud-zoom-out,hud-zoom-in,hud-orbit-toggle,hud-full' && r.sizes.every((s) => s[0] >= 44 && s[1] >= 44), t + ': the bar is eye, minus, plus, drag mode, expand, no reset, 44 px targets (' + r.ids.join(',') + ')');
    ok(Math.abs(r.fullIc - 15.3) < .6 && r.bigIc > 17, t + ': only the expand icon is 15% smaller (' + r.fullIc.toFixed(1) + ' vs ' + r.bigIc.toFixed(1) + ' px)');
    ok(!r.hint, t + ': no controls hint under the viewport');
    // the eye hides and shows the labels
    const e1 = await p.evaluate(() => { const sc = document.getElementById('house-scene'), e = document.getElementById('hud-eye'); const pops = document.getElementById('hb-pops'); const a = getComputedStyle(pops).display; e.click(); const off = getComputedStyle(pops).display; const pr = e.getAttribute('aria-pressed'), ic = e.querySelector('use').getAttribute('href'); e.click(); return { a, off, pr, ic, back: getComputedStyle(pops).display, pr2: e.getAttribute('aria-pressed'), ic2: e.querySelector('use').getAttribute('href') }; });
    ok(e1.off === 'none' && e1.pr === 'false' && e1.ic === '#vi-eye-off' && e1.back === e1.a && e1.pr2 === 'true' && e1.ic2 === '#vi-eye', t + ': the eye hides the labels and shows them again');
    // expand: the icon flips to the inward arrows
    const f = await p.evaluate(() => { const bn = document.getElementById('hud-full'), g = () => bn.querySelector('use').getAttribute('href'); const a = g(); bn.click(); const b2 = g(), l = bn.getAttribute('aria-label'); bn.click(); return { a, b2, l, c: g() }; });
    ok(f.a === '#vi-fullscreen' && f.b2 === '#vi-collapse' && /Close/.test(f.l) && f.c === '#vi-fullscreen', t + ': expanded shows the collapse icon (' + f.a + ' > ' + f.b2 + ' > ' + f.c + ')');
    // the Budget tip title: gold, one line
    const tip = await p.evaluate(() => {
      window.hbBudget = function () { return { unassigned: 300, saving: 100, income: 2000 }; }; window.hbView = function () { return 1; }; try { state.saved = 0; hbRenderHUD(); } catch (e) { return { err: e.message }; }
      const x = document.querySelector('.hb-tip .hb-tip-ttl'); if (!x) return { none: true };
      const probe = (v) => { const d = document.createElement('i'); d.style.color = v; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const cs = getComputedStyle(x), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
      return { txt: x.textContent, col: cs.color, gold: probe('var(--gold)'), h: x.getBoundingClientRect().height, lh, fs: parseFloat(cs.fontSize), trunc: x.scrollWidth > x.clientWidth + 1 };
    });
    ok(!tip.none && !tip.err && /^What your Budget could do for this deposit$/.test(tip.txt), t + ': the tip is there to test (' + JSON.stringify(tip).slice(0, 80) + ')');
    if (!tip.none && !tip.err) ok(tip.h < tip.lh * 1.6 && !tip.trunc && tip.fs >= 10.5 && (th === 'light' || tip.col === tip.gold), t + ': "What your Budget could do for this deposit" is gold on one line (' + Math.round(tip.h) + ' px high, ' + tip.fs.toFixed(1) + ' px)');
    ok(errs.length === 0, t + ': no page errors ' + errs.slice(0, 2).join(' '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
