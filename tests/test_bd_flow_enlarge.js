// v0.96 (owner, 29 Nov 2026): "add a hover over state or click to enlarge for where your income flows diagram".
// Budget tab, "Where your income flows": hover or keyboard focus lights a flow and what it connects to and shows a tooltip (name, monthly amount,
// percentage of income, the same figures as the chips); a click (mouse) or the Enlarge button opens a full-screen view with bigger labels; Escape, the
// Close button or a tap outside closes it; on a phone a tap shows the details and Enlarge opens the big view; the page never scrolls sideways.
// Run: node tests/test_bd_flow_enlarge.js   (VI_APP=file:///path/to/index.html to test another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = () => {
  if (localStorage.getItem('pos_debt1')) return;
  localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  const ex = [['Council tax', 147, 'ce'], ['Electricity', 75, 'ce'], ['Rent', 347, 've'], ['Monthly groceries', 220, 've'], ['Gym', 50, 'cn'], ['Car insurance', 33, 'cn'], ['Petrol', 70, 'vn'], ['Eating out', 30, 'vn'], ['Emergency fund', 100, 'sv'], ['ISA', 50, 'iv']].map((e, i) => ({ id: 100 + i, name: e[0], amount: e[1], type: e[2] }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Universal Credit', amount: 381, cat: 'benefits' }, { id: 2, name: 'PIP', amount: 778, cat: 'benefits' }, { id: 8, name: 'UC Housing Element', amount: 347, cat: 'benefits' }, { id: 9, name: 'Salary', amount: 400, cat: 'salary' }], expenses: ex }));
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Card', original: 2500, balance: 2000, rate: 20, min: 60, type: 'credit' }] }));
};
// WCAG contrast of an element's text on its own background
const contrast = (sel) => {
  const el = document.querySelector(sel); if (!el) return 0;
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] == null ? 1 : m[3] }; };
  const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const bg = parse(getComputedStyle(el).backgroundColor), fg = parse(getComputedStyle(el).color);
  const L1 = lum(fg), L2 = lum(bg); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [theme, w, rm] of [['dark', 1100, false], ['light', 1100, true], ['dark', 390, false], ['light', 390, true]]) {
    const mob = w < 700, T = theme + ' ' + w + (rm ? ' (reduced motion)' : '') + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob, reducedMotion: rm ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(T + e.message));
    await p.addInitScript(seed); await p.addInitScript(t => localStorage.setItem('vi-theme', t), theme);
    await p.goto(APP); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}' });
    await p.evaluate(() => showTab('budget')); await p.waitForTimeout(800);
    // bring a node's bar to the middle of the screen (the card scrolls sideways on a phone), then tap it with a finger
    const tapBar = async (hostSel, nm) => {
      const c = await p.evaluate(([h, n]) => { const host = document.querySelector(h), bar = host.querySelector('.cf-nd[data-nm="' + n + '"] .cf-bar');
        bar.scrollIntoView({ block: 'center', inline: 'center' }); const r = bar.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [hostSel, nm]);
      await p.waitForTimeout(200);
      const c2 = await p.evaluate(([h, n]) => { const r = document.querySelector(h + ' .cf-nd[data-nm="' + n + '"] .cf-bar').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [hostSel, nm]);
      await p.touchscreen.tap(c2[0], c2[1]);
    };
    const side = () => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    // the figures the budget itself uses
    const exp = await p.evaluate(() => { const m = cfModel(), T = m.total, rent = m.by.ve.find(r => r.name === 'Rent'); return { rent: cfMoney(rent.amount), pct: (rent.amount / T * 100).toFixed(1) + '%', inc: cfMoney(m.tIn), incPct: (m.tIn / T * 100).toFixed(1) + '%' }; });
    const nodes = await p.evaluate(() => [...document.querySelectorAll('#bd-sankey .cf-nd')].map(n => ({ id: n.dataset.id, tab: n.getAttribute('tabindex'), label: n.getAttribute('aria-label') })));
    ok(nodes.length >= 14, T + 'every node can take focus (' + nodes.length + ' nodes)');
    ok(nodes.filter(n => n.tab === '0').length === 1 && nodes.every(n => /£/.test(n.label || '') && /%/.test(n.label || '')), T + 'one tab stop, each node has a spoken name with amount and percentage');
    ok(await p.evaluate(() => !!document.querySelector('#bd-fz button[data-fz="big"]') && !!document.querySelector('#bd-fz button[data-fz="fit"]')), T + 'Enlarge sits beside the Fit zoom controls');
    ok(await p.evaluate(() => { const t = document.getElementById('cf-tip'); return !t || t.hidden; }), T + 'no tooltip until you point at something');
    await p.evaluate(() => document.getElementById('bd-sankey').scrollIntoView({ block: 'start' })); await p.waitForTimeout(200);

    if (!mob) {
      // ---- hover
      const rentNode = p.locator('#bd-sankey .cf-nd[data-nm="Rent"] .cf-bar');
      await rentNode.hover(); await p.waitForFunction(() => { const o = document.querySelector('#bd-sankey .cf-nd:not(.cf-on)'); return o && +getComputedStyle(o).opacity < 1; }, null, { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(150);
      let r = await p.evaluate(() => { const t = document.getElementById('cf-tip'), svg = document.querySelector('#bd-sankey svg'), on = [...svg.querySelectorAll('.cf-on')], off = [...svg.querySelectorAll('.cf-nd:not(.cf-on)')];
        return { vis: !!t && !t.hidden && t.getBoundingClientRect().width > 0, text: t ? t.textContent : '', hov: svg.classList.contains('cf-hov'), on: on.length, off: off.length, offOp: off[0] ? +getComputedStyle(off[0]).opacity : 1, onOp: +getComputedStyle(svg.querySelector('.cf-nd.cf-on')).opacity, fs: t ? parseFloat(getComputedStyle(t.querySelector('b,strong,.cf-tip-nm')||t).fontSize) : 0 }; });
      ok(r.vis, T + 'hover shows the tooltip');
      ok(r.text.includes('Rent') && r.text.includes(exp.rent) && r.text.includes(exp.pct), T + 'tooltip carries the name, amount and share of income, as the budget has them (' + r.text.replace(/\s+/g, ' ').trim() + ' vs ' + exp.rent + ' ' + exp.pct + ')');
      ok(r.hov && r.on >= 3 && r.off >= 3 && r.offOp < r.onOp, T + 'the hovered flow and its links stay lit, the rest dims (' + r.on + ' lit, ' + r.off + ' dimmed, opacity ' + r.offOp + ' vs ' + r.onOp + ')');
      ok(r.fs >= 10.5, T + 'tooltip text is at least 10.5 px (' + r.fs + ')');
      ok(await p.evaluate(() => [...document.querySelectorAll('#bd-sankey .cf-nd.cf-on')].some(n => n.dataset.nm === 'Rent') && [...document.querySelectorAll('#bd-sankey .cf-nd.cf-on')].some(n => n.dataset.nm === 'INCOME' || n.dataset.ent === 'inc')), T + 'lit set includes the node, its category and the income block');
      // hovering a flow band (not just a node)
      await p.evaluate(() => { const l = document.querySelector('#bd-sankey path.cf-ln[data-nm="Petrol"]'), r = l.getBoundingClientRect(); window.__lp = [r.left + r.width / 2, r.top + r.height / 2]; });
      const lp = await p.evaluate(() => window.__lp); await p.mouse.move(lp[0], lp[1]); await p.waitForTimeout(250);
      r = await p.evaluate(() => { const t = document.getElementById('cf-tip'); return { vis: !t.hidden, text: t.textContent }; });
      ok(r.vis && /Petrol|Variable non-essential|Income/.test(r.text) && /£/.test(r.text) && /%/.test(r.text), T + 'hovering a flow band shows a tooltip too (' + r.text.replace(/\s+/g, ' ').trim() + ')');
      ok((await p.evaluate(contrast, '#cf-tip')) >= 4.5, T + 'tooltip text passes AA on its own background (' + (await p.evaluate(contrast, '#cf-tip')).toFixed(1) + ':1)');
      await p.mouse.move(5, 5); await p.waitForTimeout(250);
      ok(await p.evaluate(() => document.getElementById('cf-tip').hidden && !document.querySelector('#bd-sankey svg.cf-hov')), T + 'moving away clears the tooltip and the dimming');
      // ---- keyboard
      await p.evaluate(() => document.querySelector('#bd-sankey .cf-nd[tabindex="0"]').focus()); await p.waitForTimeout(200);
      r = await p.evaluate(() => ({ vis: !document.getElementById('cf-tip').hidden, text: document.getElementById('cf-tip').textContent, ent: document.activeElement.dataset.ent }));
      ok(r.ent === 'inc' && r.vis && r.text.includes(exp.inc) && r.text.includes(exp.incPct), T + 'focusing the income block shows its tooltip (' + r.text.replace(/\s+/g, ' ').trim() + ')');
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
      const g1 = await p.evaluate(() => document.activeElement.dataset.ent);
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
      const i1 = await p.evaluate(() => document.activeElement.dataset.ent);
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
      const i2 = await p.evaluate(() => document.activeElement.dataset.ent);
      ok(/^g/.test(g1) && /^i/.test(i1) && /^i/.test(i2) && i1 !== i2, T + 'arrow keys walk income, category, line (' + g1 + ', ' + i1 + ', ' + i2 + ')');
      await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(100);
      ok(await p.evaluate(() => document.activeElement.dataset.ent) === 'inc', T + 'arrow left walks back to income');
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => document.getElementById('cf-tip').hidden), T + 'Escape hides the tooltip');
      // ---- click to enlarge (mouse)
      const before = await p.evaluate(() => { const s = document.querySelector('#bd-sankey svg'), vb = s.viewBox.baseVal; return s.getBoundingClientRect().width / vb.width * 11; });
      await p.evaluate(() => document.querySelector('#bd-sankey svg').scrollIntoView({ block: 'center' }));
      await p.locator('#bd-sankey .cf-nd[data-nm="Rent"] .cf-bar').click(); await p.waitForTimeout(400);
    } else {
      // ---- phone: tap shows details, Enlarge opens
      await tapBar('#bd-sankey', 'Rent'); await p.waitForTimeout(300);
      let r = await p.evaluate(() => { const t = document.getElementById('cf-tip'); return { vis: !!t && !t.hidden, text: t ? t.textContent : '', big: !!document.getElementById('cf-big') && !document.getElementById('cf-big').hidden, lit: document.querySelectorAll('#bd-sankey .cf-on').length }; });
      ok(r.vis && r.text.includes('Rent') && r.text.includes(exp.rent) && r.text.includes(exp.pct), T + 'a tap shows the details (' + r.text.replace(/\s+/g, ' ').trim() + ')');
      ok(!r.big && r.lit >= 3, T + 'a tap does not enlarge, it lights the flow');
      ok(!(await side()), T + 'no sideways page scroll with the tooltip open');
      ok((await p.evaluate(contrast, '#cf-tip')) >= 4.5, T + 'tooltip text passes AA (' + (await p.evaluate(contrast, '#cf-tip')).toFixed(1) + ':1)');
      const tr = await p.evaluate(() => { const r = document.getElementById('cf-tip').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
      ok(tr[0] >= 0 && tr[1] <= tr[2], T + 'the tooltip stays inside the screen');
      const hd = await p.evaluate(() => { const e = document.querySelector('#tab-budget .bd-page > div'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + 200, r.top + r.height / 2]; });
      await p.waitForTimeout(150); const hd2 = await p.evaluate(() => { const r = document.querySelector('#tab-budget .bd-page > div').getBoundingClientRect(); return [r.left + 200, r.top + r.height / 2]; });
      await p.touchscreen.tap(hd2[0], hd2[1]); await p.waitForTimeout(200);
      ok(await p.evaluate(() => document.getElementById('cf-tip').hidden && !document.querySelector('#bd-sankey .cf-on')), T + 'tapping elsewhere clears it');
    }
    const before2 = await p.evaluate(() => { const s = document.querySelector('#bd-sankey svg'), vb = s.viewBox.baseVal; return s.getBoundingClientRect().width / vb.width * 11; });
    if (mob) {
      const c = await p.evaluate(() => { const b = document.querySelector('#bd-fz button[data-fz="big"]'); b.scrollIntoView({ block: 'center' }); return 0; }); await p.waitForTimeout(250);
      const q = await p.evaluate(() => { const r = document.querySelector('#bd-fz button[data-fz="big"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(400);
    }
    // ---- the big view
    let r = await p.evaluate(() => { const d = document.getElementById('cf-big'); if (!d) return { open: false }; const s = d.querySelector('svg.cf-big-svg'), vb = s && s.viewBox.baseVal, cr = d.getBoundingClientRect();
      return { open: !d.hidden && cr.width > 0, role: d.getAttribute('role'), modal: d.getAttribute('aria-modal'), eff: s ? s.getBoundingClientRect().width / vb.width * 11 : 0, w: cr.width, h: cr.height, vw: innerWidth, vh: innerHeight, focus: document.activeElement && (document.activeElement.className || ''), nodes: d.querySelectorAll('.cf-nd').length, locked: getComputedStyle(document.documentElement).overflow }; });
    ok(r.open, T + (mob ? 'Enlarge opens' : 'a click opens') + ' the big view');
    ok(r.role === 'dialog' && r.modal === 'true', T + 'it is a modal dialog');
    ok(Math.abs(r.w - r.vw) < 2 && Math.abs(r.h - r.vh) < 2, T + 'it fills the viewport (' + r.w + 'x' + r.h + ')');
    ok(r.eff >= 13 && r.eff > before2 + .5, T + 'labels are bigger there: ' + r.eff.toFixed(1) + ' px against ' + before2.toFixed(1) + ' px in the card');
    ok(/cf-big-x/.test(r.focus), T + 'focus lands on Close');
    ok(r.nodes >= 14, T + 'the big view has the same nodes (' + r.nodes + ')');
    ok(!(await side()), T + 'no sideways page scroll with the big view open');
    // hover or tap inside the big view
    if (mob) await tapBar('#cf-big', 'Rent'); else { await p.locator('#cf-big .cf-nd[data-nm="Rent"] .cf-bar').hover(); }
    await p.waitForTimeout(300);
    r = await p.evaluate(() => { const t = document.getElementById('cf-tip'), z = n => +getComputedStyle(n).zIndex; return { vis: !t.hidden, text: t.textContent, above: z(t) > z(document.getElementById('cf-big')), lit: document.querySelectorAll('#cf-big .cf-on').length }; });
    ok(r.vis && r.text.includes('Rent') && r.text.includes(exp.rent) && r.text.includes(exp.pct) && r.above && r.lit >= 3, T + 'the big view has the same hover or tap details, above the overlay');
    ok((await p.evaluate(contrast, '#cf-tip')) >= 4.5, T + 'tooltip passes AA in the big view (' + (await p.evaluate(contrast, '#cf-tip')).toFixed(1) + ':1)');
    if (rm) ok(await p.evaluate(() => { const d = document.getElementById('cf-big'); return getComputedStyle(d).animationName === 'none' && getComputedStyle(d).transitionDuration.split(',').every(x => parseFloat(x) === 0); }), T + 'reduced motion: no open animation');
    // keyboard focus inside the big view
    await p.evaluate(() => document.querySelector('#cf-big .cf-nd[tabindex="0"]').focus()); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !document.getElementById('cf-tip').hidden && document.activeElement.closest('#cf-big') !== null), T + 'keyboard focus works in the big view');
    // Escape closes, focus back on Enlarge
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    r = await p.evaluate(() => ({ hidden: document.getElementById('cf-big').hidden, tip: document.getElementById('cf-tip').hidden, f: document.activeElement && document.activeElement.dataset.fz, ov: getComputedStyle(document.documentElement).overflow }));
    ok(r.hidden && r.tip, T + 'Escape closes the big view');
    ok(r.f === 'big', T + 'focus returns to Enlarge (' + r.f + ')');
    // the Close button
    await p.evaluate(() => document.querySelector('#bd-fz button[data-fz="big"]').click()); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.getElementById('cf-big').hidden), T + 'the Enlarge button opens it');
    await p.evaluate(() => document.querySelector('#cf-big .cf-big-x').click()); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.getElementById('cf-big').hidden), T + 'the Close button closes it');
    // a tap outside (the dimmed edge) closes
    await p.evaluate(() => document.querySelector('#bd-fz button[data-fz="big"]').click()); await p.waitForTimeout(250);
    await p.evaluate(() => document.getElementById('cf-big').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.getElementById('cf-big').hidden), T + 'a tap outside the card closes it');
    ok(!(await side()), T + 'no sideways page scroll afterwards');
    // Fit / zoom and the 3D switch still work
    const z0 = await p.evaluate(() => document.querySelector('#bd-sankey svg').getBoundingClientRect().width);
    await p.evaluate(() => document.querySelector('#bd-fz button[data-fz="out"]').click()); await p.waitForTimeout(150);
    const z1 = await p.evaluate(() => document.querySelector('#bd-sankey svg').getBoundingClientRect().width);
    await p.evaluate(() => document.querySelector('#bd-fz button[data-fz="fit"]').click()); await p.waitForTimeout(150);
    ok(z1 < z0 - 1, T + 'the zoom controls still work (' + Math.round(z0) + ' to ' + Math.round(z1) + ')');
    await p.evaluate(() => document.querySelector('#bd-view button[data-v="3d"]').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const e = document.querySelector('#bd-fz button[data-fz="big"]'); return !e.offsetParent; }), T + 'Enlarge is hidden in the 3D view');
    await p.evaluate(() => document.querySelector('#bd-view button[data-v="flow"]').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('#bd-fz button[data-fz="big"]').offsetParent), T + 'and back with Flow');
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
