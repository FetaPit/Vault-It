// vault-it.co/chrisbowser: Chris Bowser's digital business card, hosted on the Vault-It domain (owner, 26 Nov 2026).
// Built from the real build and served through the real Worker routing. Checks: it serves, it is his card (details exactly as he sent
// them) and none of Pete's or Vault-It's, it flips, it fits a phone, Save contact gives a real contact file, no new outside hosts.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-chris-'));
(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.vcf': 'text/vcard; charset=utf-8' };
  const srv = http.createServer((req, res) => {
    const r = route('vault-it.co', new URL(req.url, 'http://x').pathname); const f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const get = (u) => new Promise((r) => http.get(BASE + u, (x) => { const c = []; x.on('data', (d) => c.push(d)); x.on('end', () => r({ s: x.statusCode, t: x.headers['content-type'], b: Buffer.concat(c) })); }));
  for (const f of ['/chrisbowser', '/chrisbowser/logo.png', '/chrisbowser/chris-cutout.webp']) ok((await get(f)).s === 200, f + ' is served');
  const vc = await get('/chrisbowser/chris-bowser.vcf'); const v = vc.b.toString();
  ok(vc.s === 200 && /text\/vcard/.test(vc.t), 'the contact file is served as text/vcard');
  ok(/^BEGIN:VCARD/.test(v) && /FN:Chris Bowser/.test(v) && /ORG:ChrisBowserCopy/.test(v) && /TITLE:Copywriter/.test(v) && /chrisbowsercopy@gmail\.com/.test(v) && /\+447349889590/.test(v) && /linkedin\.com\/in\/chrisbowser/.test(v) && /chrisbowsercopy\.com/.test(v), 'the contact file carries his name, role, email, WhatsApp, LinkedIn and website');
  const html = (await get('/chrisbowser')).b.toString();
  ok(!/pete|thickett|ptlive|7470|vault[·.\-]it(?!\.co\/chrisbowser)|FCA|house/i.test(html.replace(/<footer class="pc-foot">[\s\S]*?<\/footer>/, '').replace(/<symbol[\s\S]*?<\/symbol>/g, '').replace(/<path d="[^"]*"/g, '')) , "none of Pete's or Vault-It's details or marks are on his card (the owner-approved PT Live Design footer credit is the one exception)");
  ok(!/—/.test(html), 'no em dashes');
  const b = await chromium.launch();
  const open = async (w, h, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ...opts }); const p = await ctx.newPage(); p.errs = []; p.hosts = new Set();
    p.on('pageerror', (e) => p.errs.push(e.message)); p.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') p.hosts.add(u.hostname); });
    await p.goto(BASE + '/chrisbowser', { waitUntil: 'load' }); await p.waitForTimeout(500); return p;
  };
  const facing = (p) => p.evaluate(() => { const y = parseFloat(getComputedStyle(document.querySelector('.pc-body')).getPropertyValue('--ry')) || 0; const a = ((y % 360) + 360) % 360; return a > 90 && a < 270 ? 'back' : 'front'; });
  for (const [w, h, name] of [[390, 844, 'phone'], [1100, 800, 'laptop']]) {
    const p = await open(w, h, name === 'phone' ? { hasTouch: true, isMobile: true } : {});
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on the ' + name);
    const cb = await p.locator('.pc').boundingBox();
    ok(cb && Math.abs(cb.width / cb.height - 85 / 55) < 0.03 && cb.width <= w - 32, 'the card is business-card shaped and fits the ' + name);
    ok(await facing(p) === 'front', 'starts on the front');
    { const nb = await p.evaluate(() => { const f = getComputedStyle(document.querySelector('.pc-front')).backgroundImage, nums = (f.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map((c) => c.match(/\d+/g).slice(0, 3).map(Number)), g = getComputedStyle(document.querySelector('.pc-front .pc-gloss')).backgroundImage, glow = getComputedStyle(document.querySelector('.pc'), '::before');
        return { maxChan: Math.max(...nums.flat()), stops: nums.length, gloss: (g.match(/rgba\(255, 238, 170/g) || []).length > 0 && /rgba\(201, 162, 74/.test(g), glowBg: /rgba\(201, 162, 74/.test(glow.backgroundColor) && parseFloat(glow.left) < 0 && parseFloat(glow.right) < 0, z: glow.zIndex, blur: /blur/.test(glow.filter) }; });
      ok(nb.stops >= 3 && nb.maxChan <= 20, 'the card face is close to black: brightest base colour channel ' + nb.maxChan);
      ok(nb.gloss, 'a high-contrast gold reflection runs across it');
      ok(nb.glowBg && nb.z === '-1' && nb.blur, 'a soft gold glow sits behind the card'); }
    { const sub = await p.evaluate(() => { const g = getComputedStyle(document.querySelector('.pc-front .pc-gloss')).backgroundImage, peak = Math.max(...[...g.matchAll(/rgba\(\d+, \d+, \d+, ([\d.]+)\)/g)].map((m) => parseFloat(m[1]))), gl = getComputedStyle(document.querySelector('.pc'), '::before').backgroundColor, ga = (gl.match(/rgba\(201, 162, 74, ([\d.]+)\)/) || [])[1];
        return { peak, ga: parseFloat(ga) }; });
      ok(sub.peak <= 0.3, 'the reflection is subtle: brightest layer alpha ' + sub.peak);
      ok(sub.ga >= 0.16 && sub.ga <= 0.2, 'the gold glow is 25% softer than before (.24 to .18): alpha ' + sub.ga); }

    // black theme, gold script signature, a draw-on animation and a shine that follows the card
    { const t = await p.evaluate(() => { const f = getComputedStyle(document.querySelector('.pc-front')), s = document.querySelector('.pc-sig'), cs = getComputedStyle(s);
        const m = (c) => (c.match(/\d+/g) || []).map(Number); const bg = m(f.backgroundColor).slice(0, 3);
        return { dark: getComputedStyle(document.documentElement).backgroundColor, grad: /gradient/.test(cs.backgroundImage), gold: /(201, 162, 74|#C9A24A)/i.test(cs.backgroundImage) || /rgb\(201, 162, 74\)/.test(cs.backgroundImage), mask: /logo-letters\.png/.test(cs.webkitMaskImage || cs.maskImage), anim: cs.animationName, face: f.backgroundImage }; });
      ok(t.grad && t.gold && t.mask, 'the signature is a gold gradient cut out by his logo: ' + JSON.stringify({ grad: t.grad, gold: t.gold, mask: t.mask }));
      ok(Math.max(...(t.dark.match(/\d+/g).slice(0, 3).map(Number))) < 30 && Math.max(...(t.face.match(/rgb\((\d+), (\d+), (\d+)\)/g) || ['rgb(255, 255, 255)']).flatMap((c) => c.match(/\d+/g).map(Number))) <= 20, 'the theme is black (page ' + t.dark + ', card ' + t.face.slice(0, 60) + ')');
      ok(await p.evaluate(() => !!window.__pcSig && !!document.querySelector('.pc-front .pc-quill') && /quill\.png/.test(getComputedStyle(document.querySelector('.pc-quill')).webkitMaskImage || getComputedStyle(document.querySelector('.pc-quill')).maskImage)), 'a separate gold quill is there to write the signature'); }
    // the glow follows the card as it turns: it is as wide as the card seen from the front, and narrows with it
    { const g = await p.evaluate(() => new Promise((res) => { const card = document.querySelector('.pc'), body = card.querySelector('.pc-body'), out = []; document.getElementById('pc-flip').click(); const t0 = performance.now(); (function f() { const m = new DOMMatrix(getComputedStyle(card, '::before').transform), r = body.getBoundingClientRect().width / card.offsetWidth; out.push([r, m.a]); if (performance.now() - t0 < 750) requestAnimationFrame(f); else res(out); })(); }));
      const minG = Math.min(...g.map((x) => x[1])), worst = Math.max(...g.map((x) => Math.abs(x[0] - x[1])));
      ok(minG < 0.3 && worst < 0.12 && Math.abs(g[g.length - 1][1] - 1) < 0.1, 'the glow narrows to the card edge-on and back: min ' + minG.toFixed(2) + ', worst gap ' + worst.toFixed(2) + ', end ' + g[g.length - 1][1].toFixed(2));
      await p.evaluate(() => document.getElementById('pc-flip').click()); await p.waitForTimeout(800); }
    { const bp = () => p.evaluate(() => getComputedStyle(document.querySelector('.pc-front .pc-gloss')).backgroundPosition + '|' + getComputedStyle(document.querySelector('.pc-sig')).backgroundPosition);
      const before = await bp(); const bb = await p.locator('.pc').boundingBox();
      await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 + 40, bb.y + bb.height / 2, { steps: 4 });
      const during = await bp(); await p.mouse.up(); await p.waitForTimeout(900);
      ok(before !== during, 'the gold shine moves when the card is dragged: ' + before + ' -> ' + during); }
    { await p.waitForTimeout(700);
      const get2 = () => p.evaluate(() => { const m = getComputedStyle(document.querySelector('.pc-subj')).transform, pr = parseFloat(getComputedStyle(document.querySelector('.pc-body')).getPropertyValue('--pr')) || 0, wall = getComputedStyle(document.querySelector('.pc-wall')).transform;
        const a = m === 'none' ? [] : m.replace(/matrix3d\(|matrix\(|\)/g, '').split(',').map(Number); return { m, pr, wall, sinY: a.length === 16 ? a[8] : 0 }; });
      const bb2 = await p.locator('.pc').boundingBox(); await p.mouse.move(bb2.x + bb2.width / 2, bb2.y + bb2.height / 2); await p.mouse.down(); await p.mouse.move(bb2.x + bb2.width / 2 + 90, bb2.y + bb2.height / 2, { steps: 6 });
      const g = await get2(); await p.mouse.up(); await p.waitForTimeout(700);
      const cardAngle = Math.abs(g.pr), subjAngle = Math.abs(Math.asin(Math.max(-1, Math.min(1, g.sinY))) * 180 / Math.PI);
      ok(g.pr !== 0 && subjAngle > 0.5 && subjAngle < cardAngle && Math.sign(Math.asin(g.sinY)) !== Math.sign(g.pr), 'his portrait turns the other way and less than the card: card ' + g.pr.toFixed(1) + ' deg, portrait ' + subjAngle.toFixed(1) + ' deg');
      ok(g.wall !== 'none', 'the wall behind him drifts as the card turns'); }
    const front = await p.evaluate(() => document.querySelector('.pc-front').innerText);
    ok(/Chris Bowser/.test(front) && /Copywriter/i.test(front) && !/ChrisBowserCopy/i.test(front) && !/Converting website/.test(front), 'the front is clean: logo, name, role and portrait, with the line kept off it');
    ok(await p.evaluate(() => [...document.querySelectorAll('.pc-front img')].every((i) => i.complete && i.naturalWidth > 100)) && (await get('/chrisbowser/logo.png')).b.length > 1000, 'his logo and photo load');
    ok(await p.evaluate(() => { const c = document.querySelector('.pc-front').getBoundingClientRect(), r = document.querySelector('.pc-role').getBoundingClientRect(), ph = document.querySelector('.pc-photo').getBoundingClientRect(); return ph.bottom <= c.bottom - 2 && ph.right <= c.right - 2 && r.right <= ph.left + 2; }), 'his portrait sits inside the front and clear of the name and role');
    ok(await p.evaluate(() => document.querySelector('.pc-role').textContent.trim() === 'Copywriter' && document.querySelector('.pc-name').textContent.trim() === 'Chris Bowser'), 'the front says Chris Bowser and Copywriter, nothing after it (owner, 26 Nov)');
    ok(await p.evaluate(() => { const r = document.querySelector('.pc-role').getBoundingClientRect(), ph = document.querySelector('.pc-photo').getBoundingClientRect(), n = document.querySelector('.pc-name').getBoundingClientRect(), c = document.querySelector('.pc-front').getBoundingClientRect(); const up = (ph.bottom - r.bottom) / c.height; return up >= 0.03 && up <= 0.08 && n.bottom <= r.top && n.left - c.left < c.width * 0.15; }), 'name and role sit bottom left, Copywriter about 5% of the card height above the bottom of the portrait circle (round 23)');
    ok(await p.evaluate(() => document.querySelector('.pc-tap').textContent.trim() === 'SCAN' && !/tap/i.test(document.querySelector('.pc-back').innerText) && !document.querySelector('.pc-tap svg')), 'the back says just SCAN with no scan symbol (owner, 26 Nov, round 23)');
    ok(await p.evaluate(() => document.querySelector('.pc-brole').textContent.trim() === 'Copywriter' && !/ChrisBowserCopy/i.test(document.querySelector('.pc-bname').innerText + document.querySelector('.pc-brole').innerText) && !/vault-it/i.test(document.querySelector('.pc-back').innerText) && !document.querySelector('.pc-url')), 'the back keeps Chris Bowser and Copywriter only: no ChrisBowserCopy, no vault-it.co link (round 23)');
    ok(await p.evaluate(() => { const w = getComputedStyle(document.querySelector('.pc-wall')).backgroundImage, sc = getComputedStyle(document.querySelector('.pc-scene')).backgroundImage, sj = getComputedStyle(document.querySelector('.pc-subj')).filter, nums = (sc.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map((x) => Math.max(...x.match(/\d+/g).map(Number))); return (w === 'none' || !/gradient/.test(w)) && nums.length > 0 && Math.max(...nums) <= 14 && !/243, 220, 138|rgba\(2[0-9]{2}, 2[0-9]{2}/.test(sj); }), 'the portrait background is near black with no glow: no wall light, no gold halo round him (round 23)');
    ok(await p.evaluate(() => { const sc = document.querySelector('.pc-scene').getBoundingClientRect(), im = document.querySelector('.pc-subj').getBoundingClientRect(); const FACE = 0.455; const faceX = im.left + im.width * FACE; return Math.abs(faceX - (sc.left + sc.width / 2)) <= sc.width * 0.03; }), 'his face (measured at 45.5% across the cut-out) sits in the middle of the circle, within 3% (round 23)');
    ok(await p.evaluate(() => { const g = document.querySelector('.pc-sig').getBoundingClientRect(), c = document.querySelector('.pc').getBoundingClientRect(); return Math.abs(g.width / c.width - 0.638) < 0.01; }), 'the logo is 10% bigger than before (58% to 63.8% of the card width)');
    ok(await p.evaluate(() => { const b = document.getElementById('pc-flip'), c = document.querySelector('.pc').getBoundingClientRect(), r = b.getBoundingClientRect(), ring = b.querySelector('.pc-fi').getBoundingClientRect(); return !/flip card/i.test(b.innerText) && b.getAttribute('aria-label') === 'Flip card' && !!b.querySelector('svg') && r.top >= c.bottom - 1 && r.top - c.bottom < 24 && Math.abs(r.right - c.right) <= 12 && r.width >= 44 && r.height >= 44 && ring.width <= 36 && Math.abs(ring.width - ring.height) < 1 && getComputedStyle(b.querySelector('.pc-fi')).borderRadius !== '0px'; }), 'the FLIP CARD button is gone: a small circular flip icon sits just under the card at its right (owner, 26 Nov), still a 44px target');
    ok(await p.evaluate(() => window.__pcSig.total <= 5000 && window.__pcSig.write <= 1850), 'the quill writes 25% faster (was 2300 ms writing, 6100 ms in all): ' + await p.evaluate(() => window.__pcSig.write + ' / ' + window.__pcSig.total));
    await p.locator('.pc').click(); await p.waitForTimeout(800);
    ok(await facing(p) === 'back', 'clicking the card flips it');
    const back = await p.evaluate(() => document.querySelector('.pc-back').innerText);
    ok(/chrisbowsercopy@gmail\.com/.test(back) && /\+44 7349 889590/.test(back) && /linkedin\.com\/in\/chrisbowser/.test(back) && /chrisbowsercopy\.com/.test(back), 'the back shows email, WhatsApp number, LinkedIn and website');
    ok(await p.locator('.pc-back svg.pc-qr').count() === 1 && !/vault-it/i.test(back) && /vault-it\.co\/chrisbowser/.test(await p.locator('.pc-back svg.pc-qr').getAttribute('aria-label')), 'the back carries a QR code for his address (the link itself is no longer printed)');
    ok(await p.evaluate(() => { const q = document.querySelector('.pc-qrbox'), cs = getComputedStyle(q), path = document.querySelector('.pc-qr path'); return cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none' && parseFloat(cs.borderTopWidth) === 0 && /^#0[0-9A-Fa-f]{5}$|^#[01][0-9A-Fa-f]{2}$|rgb\((\d|1\d), ?(\d|1\d), ?(\d|1\d)\)/.test(getComputedStyle(path).fill.startsWith('rgb') ? getComputedStyle(path).fill : path.getAttribute('fill')); }), 'the QR is drawn in black straight on the gold, no box or colour behind it (round 24)');
    ok(await p.evaluate(() => { const c = document.querySelector('.pc-back').getBoundingClientRect(), q = document.querySelector('.pc-qr').getBoundingClientRect(); return q.right <= c.right - c.width * 0.06 && q.right >= c.right - c.width * 0.12 && q.bottom <= c.bottom - c.width * 0.06 && q.bottom >= c.bottom - c.width * 0.12 && q.width >= c.width * 0.29 && q.width <= c.width * 0.32; }), 'the QR sits bottom right and is 30.6% of the card width (36%, less the 15% the owner asked for, round 24)');
    for (const vw of [320, 360, 390, 430, 1100]) { const cx = await b.newContext({ viewport: { width: vw, height: 800 } }); const pg = await cx.newPage(); await pg.goto(BASE + '/chrisbowser', { waitUntil: 'load' }); const qz = await pg.evaluate(() => { const rows = document.querySelector('.pc-rows'), qb = document.querySelector('.pc-qrbox'), mod = qb.offsetWidth / 29; return { gap: (qb.offsetLeft - (rows.offsetLeft + rows.offsetWidth)) / mod, over: rows.scrollWidth - rows.clientWidth }; }); ok(qz.gap >= 4 && qz.over <= 1, `the QR keeps a quiet zone of at least 4 modules from the contact details at ${vw}px: ${qz.gap.toFixed(1)}`); await cx.close(); }
    ok(await p.evaluate(() => { const px = (el) => { const m = getComputedStyle(el).color.match(/[\d.]+/g).map(Number); return m; }, dark = (m) => m[0] <= 30 && m[1] <= 30 && m[2] <= 30; const b = getComputedStyle(document.querySelector('.pc-back')).backgroundImage, cols = (b.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map((x) => x.match(/\d+/g).map(Number)); const goldy = cols.length >= 2 && cols.every((m) => m[0] >= 170 && m[1] >= 130 && m[2] <= 170 && m[0] > m[2] + 40); const els = ['.pc-bname', '.pc-brole', '.pc-tap', '.pc-rows a', '.pc-rows .pc-ic']; return goldy && els.every((s) => [...document.querySelectorAll(s)].every((e) => dark(px(e)))); }), 'the reverse is gold with black text and icons, no gold on dark left (round 24)');
    ok(await p.evaluate(() => { const b = getComputedStyle(document.querySelector('.pc-back')).backgroundImage, stops = new Set((b.match(/rgb\((\d+), (\d+), (\d+)\)/g) || [])); return /repeating-linear-gradient/.test(b) && /data:image\/svg\+xml/.test(b) && /feTurbulence/i.test(b) && (b.match(/linear-gradient/g) || []).length >= 4 && stops.size >= 5; }), 'the reverse is brushed metal: banded gold of five or more tones, fine brushing lines and a streak texture, all in CSS and an inline data image (round 25)');
    ok(await p.evaluate(() => { const bg = getComputedStyle(document.querySelector('.pc-back')).backgroundImage, lum = (m) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }; const base = (bg.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map((x) => x.match(/\d+/g).map(Number)); const darkest = Math.min(...base.map(lum)); return (darkest + .05) / (lum([10, 10, 10]) + .05) >= 5.5; }), 'the darkest gold in the metal still gives black type and the QR a contrast of at least 5.5 to 1 (round 25)');
    ok(await p.evaluate(() => { const c = document.querySelector('.pc-back').getBoundingClientRect(), f = parseFloat(getComputedStyle(document.querySelector('.pc-rows a')).fontSize); return f >= 10.4 && f <= c.width * 0.031; }), 'the contact details are smaller than before (3.25% of the card width) but not under 10.5px (round 24)');
    const rowsFit = await p.evaluate(() => { const c = document.querySelector('.pc-back').getBoundingClientRect(), r = document.querySelector('.pc-rows').getBoundingClientRect(), q = document.querySelector('.pc-qrbox').getBoundingClientRect(); return r.right <= q.left - 2 && r.bottom <= c.bottom && r.top >= document.querySelector('.pc-brole').getBoundingClientRect().bottom; });
    ok(rowsFit, 'the contact rows fit beside the QR code and do not collide');
    await p.locator('#pc-flip').click(); await p.waitForTimeout(800);
    ok(await facing(p) === 'front', 'the Flip button turns it back');
    const hrefs = await p.$$eval('.pc-acts a', (a) => a.map((x) => x.getAttribute('href')));
    ok(hrefs.includes('chrisbowser/chris-bowser.vcf') && hrefs.includes('https://wa.me/447349889590') && hrefs.includes('mailto:chrisbowsercopy@gmail.com') && hrefs.includes('https://www.linkedin.com/in/chrisbowser') && hrefs.includes('https://www.chrisbowsercopy.com'), 'the buttons: Save contact, WhatsApp, LinkedIn DM, Email, Website');
    { const bt = await p.evaluate(() => [...document.querySelectorAll('.pc-acts .pc-btn')].map((a) => { const r = a.getBoundingClientRect(), ic = a.querySelector('.pc-ic').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents([...a.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || a); const t = rg.getBoundingClientRect(), cs = getComputedStyle(a);
        return { iconLeft: ic.left - r.left, textMid: Math.abs((t.left + t.width / 2) - (r.left + r.width / 2)), grads: (cs.backgroundImage.match(/gradient/g) || []).length, clip: cs.backgroundClip, border: parseFloat(cs.borderTopWidth), bc: cs.borderTopColor, dark: /rgb\(10, 10, 10\)/.test(cs.backgroundImage), gold: /rgb\(233, 203, 116\)/.test(cs.backgroundImage) }; }));
      ok(bt.length === 5 && bt.every((b) => b.iconLeft >= 8 && b.iconLeft <= 24), 'the button icons sit at the left edge: ' + bt.map((b) => Math.round(b.iconLeft)).join(','));
      ok(bt.every((b) => b.textMid <= 6), 'the button copy is centred: ' + bt.map((b) => Math.round(b.textMid)).join(','));
      ok(await p.evaluate(() => { const u = document.querySelector('#pc-wa .pc-ic use').getAttribute('href'), sym = document.querySelector(u), paths = sym ? sym.querySelectorAll('path') : [], g = sym && sym.querySelector('g'); return u === '#vi-whatsapp' && paths.length >= 2 && !!g && g.getAttribute('fill') === 'none' && /currentColor/.test(g.getAttribute('stroke')); }), 'the WhatsApp button carries a traced (outlined) WhatsApp logo');
      ok(bt.every((b) => b.grads === 2 && /padding-box, border-box/.test(b.clip) && b.border >= 1 && b.dark && b.gold), 'every button is black with a gold gradient outline'); }
    ok([...p.hosts].every((h) => /^fonts\.(googleapis|gstatic)\.com$/.test(h)), 'no new outside hosts, only Google Fonts: ' + ([...p.hosts].join(' ') || 'none'));
    ok(p.errs.length === 0, 'no page errors ' + p.errs.join(';'));
    await p.close();
  }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { window.__ticks = 0; window.__maxGain = 0; const A = function () { this.state = 'running'; this.sampleRate = 44100; this.currentTime = 0; this.destination = {};
        this.createBuffer = (c, n) => ({ getChannelData: () => new Float32Array(n) }); this.createBufferSource = () => { window.__ticks++; return { connect() {}, start() {} }; };
        this.createBiquadFilter = () => ({ frequency: {}, Q: {}, connect() {} }); this.createGain = () => ({ gain: { set value(v) { window.__maxGain = Math.max(window.__maxGain || 0, v); } }, connect() {} }); this.resume = () => Promise.resolve(); };
      window.AudioContext = A; });
    const q = await ctx.newPage(); await q.goto(BASE + '/chrisbowser', { waitUntil: 'load' });
    const LINE = 'Converting website traffic into\npaying subscribers for FinTech,\nTax & Compliance tools.';
    await q.waitForTimeout(1500);
    ok(await q.evaluate(() => document.getElementById('pc-typed').innerText.trim() === '' && window.__pcSig.t() < window.__pcSig.total), 'the signature is still being written first and nothing is typed yet');
    await q.waitForFunction(() => window.__pcSig.t() >= window.__pcSig.total, null, { timeout: 12000 }); const tDone = Date.now();
    for (let i = 0; i < 60 && (await q.evaluate(() => document.getElementById('pc-typed').innerText)) === ''; i++) await q.waitForTimeout(50); const lag = Date.now() - tDone;
    ok(lag < 1500, 'typing starts right after the signature is done, not on the fallback timer: ' + lag + 'ms'); await q.waitForTimeout(700); const part = await q.evaluate(() => document.getElementById('pc-typed').innerText);
    ok(part.length > 0 && part.length < LINE.length && LINE.startsWith(part), 'the line is typed live, not shown at once: "' + part + '"');
    ok(await q.evaluate(() => { const c = document.querySelector('.pc-cursor'); return c.classList.contains('typing') && getComputedStyle(c).opacity === '1' && c.getBoundingClientRect().width > 4; }), 'a solid block cursor follows the typing');
    ok(await q.evaluate(() => /Courier Prime/.test(getComputedStyle(document.getElementById('pc-line')).fontFamily)), 'the copy is set in a typewriter face (Courier Prime)');
    for (let i = 0; i < 30 && (await q.evaluate(() => document.getElementById('pc-typed').innerText)) !== LINE; i++) await q.waitForTimeout(500);
    ok((await q.evaluate(() => document.getElementById('pc-typed').innerText)) === LINE, 'the whole line gets typed (three lines)');
    await q.waitForFunction(() => { const c = document.querySelector('.pc-cursor'); return !c.classList.contains('typing') && getComputedStyle(c).animationName === 'pc-blink'; }, null, { timeout: 3000 }).catch(() => {});
    ok(await q.evaluate(() => { const c = document.querySelector('.pc-cursor'); return !c.classList.contains('typing') && getComputedStyle(c).animationName === 'pc-blink'; }), 'when the writing is done the cursor goes back to blinking');
    ok((await q.evaluate(() => window.__ticks)) >= LINE.length - 4, 'every key makes a typing sound: ' + await q.evaluate(() => window.__ticks) + ' clicks');
    ok(await q.evaluate(() => { const l = document.getElementById('pc-line').getBoundingClientRect(), c = document.querySelector('.pc').getBoundingClientRect(); return l.top >= c.bottom - 1 && document.getElementById('pc-line').getAttribute('aria-label') === 'Converting website traffic into paying subscribers for FinTech, Tax & Compliance tools.'; }), 'the line sits under the card and screen readers get all of it at once');
    ok(await q.evaluate(() => { const l = document.getElementById('pc-line').getBoundingClientRect(), f = document.querySelector('.pc-fi').getBoundingClientRect(), c = document.querySelector('.pc').getBoundingClientRect(); return l.top >= f.bottom - 2 && l.top - f.bottom <= 10; }), 'the typed line sits closer to the card (round 23): just clear of the flip icon, within 10px of it (it was 38px)');
    { const fr = await q.evaluate(() => { const l = document.getElementById('pc-line'), cs = getComputedStyle(l), lh = parseFloat(cs.lineHeight);
        return { lines: Math.round(l.getBoundingClientRect().height / lh), over: l.scrollWidth - l.clientWidth - (l.querySelector('.pc-cursor') ? l.querySelector('.pc-cursor').getBoundingClientRect().width + 2 : 0), frame: !!document.querySelector('.pc-frame'), fs: parseFloat(cs.fontSize), bd: getComputedStyle(document.querySelector('.pc-type')).borderTopWidth }; });
      ok(fr.lines === 3, 'the copy sits on exactly three lines: ' + fr.lines);
      ok(fr.over <= 1, 'neither line runs past the edge');
      ok(!fr.frame && fr.bd === '0px', 'there is no border round the copy');
      ok(fr.fs >= 16 && fr.fs <= 18.1, 'the copy is two points smaller than round 21 (cap 18px): ' + fr.fs.toFixed(1) + 'px at 390'); }
    { const fl = await q.evaluate(() => Object.fromEntries(['.pc-role','.pc-brole','.pc-tap'].map((s) => [s, parseFloat(getComputedStyle(document.querySelector(s)).fontSize)]))); for (const k in fl) ok(fl[k] >= 10.4, k + ' is at least 10.5px at 390: ' + fl[k].toFixed(1)); }
    ok(await q.evaluate(() => !!document.getElementById('pc-l1').querySelector('.pc-cursor') || !!document.getElementById('pc-l2').querySelector('.pc-cursor') || !!document.getElementById('pc-l3').querySelector('.pc-cursor')), 'the cursor sits inside the copy so typing does not shift the layout');
    { const ft = await q.evaluate(() => { const f = document.querySelector('.pc-foot'); if (!f) return null; const img = f.querySelector('img'), btn = f.querySelector('a.pc-get'), pub = f.querySelector('.pc-pub'), cs = btn && getComputedStyle(btn), rb = btn && btn.getBoundingClientRect(), rp = pub.getBoundingClientRect(), ri = img.getBoundingClientRect();
        return { logo: !!img && /ptlive/.test(img.getAttribute('src')) && img.getAttribute('alt') === '' && img.naturalWidth > 0, logoH: ri.height, pubText: pub.textContent.trim(), pubFs: parseFloat(getComputedStyle(pub).fontSize), pubW: getComputedStyle(pub).fontWeight, href: btn && btn.getAttribute('href'), label: btn && btn.textContent.trim(), bg: cs && cs.backgroundColor, bd: cs && cs.borderTopColor, bdw: cs && parseFloat(cs.borderTopWidth), btnH: rb && rb.height, btnFs: cs && parseFloat(cs.fontSize), full: f.textContent.replace(/\s+/g, ' ').trim(), pubIsLast: f.lastElementChild === pub, pubBelowBtn: rp.top >= rb.bottom, below: f.getBoundingClientRect().top >= document.querySelector('.pc-acts').getBoundingClientRect().bottom, noscroll: document.documentElement.scrollWidth <= innerWidth, emdash: /\u2014/.test(f.textContent) }; });
      ok(ft && ft.logo && ft.logoH <= 18, 'the PT Live Design logo is small: ' + (ft && ft.logoH));
      ok(ft && /^Published by PT Live Design$/.test(ft.pubText.replace(/\s+/g, ' ')) && ft.pubFs >= 10.4 && ft.pubFs <= 12.5 && Number(ft.pubW) <= 400 && ft.pubIsLast && ft.pubBelowBtn, 'it says Published by in small normal text at the very bottom: ' + (ft && (ft.pubText + ' ' + ft.pubFs + 'px w' + ft.pubW)));
      ok(ft && ft.href === 'https://ptlive.design/digital-business-card' && ft.label === 'Get yours' && /virtual business card for your business\?/i.test(ft.full), 'above it a Get yours button asks about a virtual business card: ' + (ft && ft.label));
      ok(ft && ft.bg === 'rgb(0, 0, 0)' && ft.bd === 'rgb(0, 103, 128)' && ft.bdw >= 1 && ft.btnH <= 40 && ft.btnFs >= 10.4, 'the button is a teal outline on a black fill, small: ' + (ft && (ft.bg + ' / ' + ft.bd + ' ' + ft.bdw + 'px / ' + ft.btnH + 'px')));
      ok(ft && ft.below && ft.noscroll && !ft.emdash, 'the footer sits below the buttons and does not scroll sideways'); }
    { const ed = await q.evaluate(() => { const box = document.getElementById('pc-line').getBoundingClientRect(); return ['pc-l1', 'pc-l2', 'pc-l3'].map((id) => { const el = document.getElementById(id), rects = []; [...el.childNodes].filter((n) => n.nodeType === 3).forEach((n) => { const r = document.createRange(); r.selectNodeContents(n); rects.push(...[...r.getClientRects()].filter((x) => x.width > 0)); });
          const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0, left = Math.min(...rects.map((x) => x.left)), right = Math.max(...rects.map((x) => x.right)) - ls; return { l: left - box.left, r: box.right - right }; }); });
      ok(ed.length === 3 && ed.every((e) => Math.abs(e.l - e.r) <= 4), 'all three lines are centred (equal space each side): ' + ed.map((e) => e.l.toFixed(1) + '/' + e.r.toFixed(1)).join(' and ')); }
    ok(!(await q.evaluate(() => !!document.getElementById('pc-snd'))), 'there is no tap-for-sound switch: sound is simply on');
    ok(await q.evaluate(() => window.__maxGain > 0 && window.__maxGain <= 0.06), 'the typing sound is low volume: peak ' + await q.evaluate(() => window.__maxGain));
    { const spy = () => q.evaluate(() => { const sg = document.querySelector('.pc-sig'); return { running: window.__pcSig.t() < window.__pcSig.total, wx: getComputedStyle(sg).getPropertyValue('--wx').trim(), qo: getComputedStyle(document.querySelector('.pc-quill')).opacity, typed: document.getElementById('pc-typed').innerText }; });
      const before = await spy(); await q.click('#pc-flip'); await q.waitForTimeout(900); await q.click('#pc-flip'); await q.waitForTimeout(900);
      const seen = []; for (let i = 0; i < 8; i++) { seen.push(await spy()); await q.waitForTimeout(150); }
      ok(before.running === false && seen.every((x) => !x.running && x.qo === '0' && x.wx === '103%' && x.typed === before.typed), 'flipping the card back to the front does not run the quill or the typing again: ' + JSON.stringify(seen[0])); }
    await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await ctx.newPage(); await q.goto(BASE + '/chrisbowser', { waitUntil: 'load' }); await q.waitForTimeout(150);
    const ink = async () => { const clip = await q.locator('.pc-sig').boundingBox(), buf = await q.screenshot({ clip }); return q.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, lit = (x0, x1, y0, y1) => { let n = 0; for (let y = Math.floor(y0 * H); y < Math.floor(y1 * H); y++) for (let x = Math.floor(x0 * W); x < Math.floor(x1 * W); x++) { const i = (y * W + x) * 4; if (d[i] + d[i + 1] + d[i + 2] > 330) n++; } return n; }; return { quill: lit(.145, .195, 0, .42), rest: lit(.3, 1, 0, 1), early: lit(0, .13, 0, 1), under: lit(.22, .45, .72, 1) }; }, buf.toString('base64')); };
    await q.evaluate(() => { window.__pcSig.pause(); window.__pcSig.seek(0); });
    const f0 = await ink();
    ok(f0.quill > 40 && f0.rest < 15 && f0.early < 15, 'first frame: the quill is there and the rest of the signature is not: quill ' + f0.quill + ', rest ' + f0.rest);
    const box = () => q.evaluate(() => { const r = document.querySelector('.pc-quill').getBoundingClientRect(), o = parseFloat(getComputedStyle(document.querySelector('.pc-quill')).opacity); return { x: r.x, y: r.y, w: r.width, o }; });
    const b0 = await box(); ok(b0.o === 0, 'first frame: only the quill at its place shows, the flying one is hidden');
    const S = await q.evaluate(() => window.__pcSig); const T = await q.evaluate(() => ({ h: window.__pcSig.hold, l: window.__pcSig.lift, w: window.__pcSig.write, hop: window.__pcSig.hop, u: window.__pcSig.under }));
    await q.evaluate((t) => window.__pcSig.seek(t), T.h + T.l * 0.5); const fl = await box(); const fl_ink = await ink();
    ok(fl.o > 0.9 && Math.abs(fl.y - b0.y) > 6 && fl_ink.quill < 15, 'the quill lifts off its place: flying copy shows ' + fl.o + ', moved ' + Math.abs(fl.y - b0.y).toFixed(1) + 'px, the resting quill is gone ' + fl_ink.quill);
    await q.evaluate((t) => window.__pcSig.seek(t), T.h + T.l + T.w * 0.5); const wr = await box(); const mid = await ink();
    ok(wr.o > 0.9 && wr.x > b0.x + 40 && mid.rest > 100 && mid.rest < 900, 'it signs across the logo: quill x moved ' + (wr.x - b0.x).toFixed(0) + 'px, ink so far ' + mid.rest);
    { const nib = (t) => q.evaluate((tt) => { window.__pcSig.seek(tt); const sg = document.querySelector('.pc-sig'), k = sg.clientWidth / 1200, qq = document.querySelector('.pc-quill'); return [200 + parseFloat(qq.style.getPropertyValue('--qx')) / k, 189 + parseFloat(qq.style.getPropertyValue('--qy')) / k]; }, t);
      await q.evaluate((t) => window.__pcSig.seek(t), T.h + T.l + T.w * 0.97); await q.waitForTimeout(60); const lt = await ink();
      ok(lt.under < 15, 'while the letters are being written the underline is not drawn yet: ' + lt.under);
      const mu = T.h + T.l + T.w + T.hop + T.u * 0.5; const nm = await nib(mu); await q.waitForTimeout(60); const mi = await ink();
      ok(nm[0] > 400 && nm[0] < 800 && mi.under < 15, 'the underline is drawn from the right hand end towards the left: nib at ' + nm.map(Math.round) + ', left part still empty ' + mi.under);
      const eu = T.h + T.l + T.w + T.hop + T.u; const ne = await nib(eu); await q.waitForTimeout(60); const ei = await ink();
      ok(Math.abs(ne[0] - 155) < 25 && Math.abs(ne[1] - 397) < 25 && ei.under > 50, 'it finishes at the left tip of the underline: nib at ' + ne.map(Math.round) + ', underline ink ' + ei.under); }
    await q.evaluate((t) => window.__pcSig.seek(t), T.h + T.l + T.w + 10); const ret = await box(); ok(Math.abs(ret.x - b0.x) > 80, 'then it flies back: still travelling ' + Math.abs(ret.x - b0.x).toFixed(0) + 'px from home');
    await q.evaluate(() => window.__pcSig.seek(window.__pcSig.total + 50)); await q.waitForTimeout(200); const f1 = await ink(); const bz = await box();
    ok(f1.rest > 300 && f1.early > 20 && f1.quill > 40 && bz.o === 0, 'at the end the quill is back in its place and the signature is complete: rest ' + f1.rest + ', quill ' + f1.quill);
    { const sm = await q.evaluate(() => { const qq = document.querySelector('.pc-quill'), S = window.__pcSig, pts = []; for (let t = S.hold + 1; t < S.total; t += 20) { S.seek(t); const r = qq.getBoundingClientRect(); pts.push([r.x + r.width * 0.425, r.y + r.height]); } const v = []; for (let i = 1; i < pts.length; i++) v.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]); let mx = 0; for (let i = 1; i < v.length; i++) mx = Math.max(mx, Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1])); return { mx, n: v.length }; });
      ok(sm.n > 100 && sm.mx <= 9.5, 'the quill moves smoothly, no sudden jumps in speed or direction (limit 6px before, scaled by 1.25 squared for the 25% faster quill): biggest change per 20ms ' + sm.mx.toFixed(1) + 'px'); }
    await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.__ticks = 0; });
    const q0 = await ctx.newPage(); await q0.goto(BASE + '/chrisbowser', { waitUntil: 'load' }); await q0.waitForTimeout(300);
    ok((await q0.evaluate(() => document.getElementById('pc-typed').innerText)) === 'Converting website traffic into\npaying subscribers for FinTech,\nTax & Compliance tools.', 'with reduced motion the three lines are simply there: no typing'); await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const q = await ctx.newPage(); await q.goto(BASE + '/chrisbowser', { waitUntil: 'load' }); await q.waitForTimeout(400);
    ok(await q.evaluate(() => getComputedStyle(document.querySelector('.pc-sig')).getPropertyValue('--wx').trim() === '103%' && getComputedStyle(document.querySelector('.pc-quill')).display === 'none' && document.querySelector('.pc-sig').getBoundingClientRect().width > 100), 'with reduced motion the signature simply shows, no flying quill'); await ctx.close(); }
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
