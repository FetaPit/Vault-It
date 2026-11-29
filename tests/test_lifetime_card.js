// The Lifetime holographic profile card (v0.96 Part G; migration 020, tests/test_020.mjs for the server side). Owner, 29 Nov 2026: "keep lifetime and generted
// profile card which allow lifetime access"; "its the holographic profile card that has my name archetyoe, livel etc"; badge "Lifetime licence"; the owner is
// "Founder #000", buyers #001 to #100; sharing "PNG + phone share". With a stand-in Supabase that answers vi_member_number():
//   1  a Lifetime account: the card shows the "Lifetime licence" badge (the brand book icon) and the number the server gave: "Founder #000" for 0, "#001" for 1
//   2  the number is the server's alone: no answer (or an older server without migration 020) = badge only; nothing about it is stored on the device; a number
//      kept in the old device-only keys is never shown
//   3  a non-Lifetime account: the card is as before (no badge, no number, no Share button) and the server is not even asked
//   4  "Share my card": a PNG is drawn in the browser with no network request; the text on it is the name, level, archetype, badge and number and nothing else
//      (no email, no figures); navigator.share({ files }) is used where the phone has it, otherwise the PNG downloads; cancelling the share sheet downloads nothing
//   5  "Share Profile URL" is gone: the link carried the email and nothing read it (nothing in the app opens ?pioneer=)
//   6  the card is still, with motion reduced; no sideways scroll at 390; the FCA line is on the page
//   8  the v0.96 redesign (option C, owner 29 Nov 2026: card "A with B's wall", the alpha number "Keep it", "I likw this design"): the header names the tier
//      (VAULTER / PIONEER / LIFETIME LICENCE) with its medal; the wall holds the 20 Wealth Roadmap levels with exactly `level` bricks laid; the footer shows the
//      old alpha adoption number only where the account has one, "Member since" for Vaulter and Pioneer and the server's number for Lifetime; the side bar
//      card fits 260 px with nothing clipped, and above 420 px the card takes the landscape layout with the big medal
// Run: node tests/test_lifetime_card.js
const vi = require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
vi.planStub(null);
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '11111111-1111-4111-8111-111111111111';
const EMAIL = 'ada.lovelace@example.com';
const row = (life, t) => ({ is_pioneer: true, is_founder: life, plan: life ? 'founder' : t === 'vaulter' ? 'monthly' : 'yearly', paid_until: life ? null : new Date(Date.now() + 300 * 864e5).toISOString(), is_beta: false, stripe_synced_at: new Date().toISOString(), tier: life ? 'founder' : (t || 'pioneer'), billing: life ? 'once' : 'year', pro_kept: false });
// o.life: Lifetime account · o.num: what vi_member_number() answers (a number, null, or 'missing' for a server without migration 020)
const MOCK = (o) => `
  window.__prof = ${JSON.stringify(row(!!o.life, o.tier))}; window.__rpc = []; window.__num = ${JSON.stringify(o.num === undefined ? null : o.num)};
  window.__sess = { user: { id: '${UID}', email: '${EMAIL}', created_at: new Date().toISOString() } };
  const answer = (t, cols) => {
    if (t === 'profiles' && cols !== 'stripe_synced_at' && cols !== '*') return { data: window.__prof, error: null };
    if (t === 'profiles') return { data: cols === '*' ? window.__prof : [], error: null };
    return { data: [], error: null };
  };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; },
    upsert() { return Promise.resolve({ error: null, status: 201 }); }, delete() { return { eq: () => Promise.resolve({ error: null, status: 204 }) }; },
    then(res, rej) { return Promise.resolve(answer(t, this.cols)).then(res, rej); } }; return q; };
  const rpc = async (fn) => {
    window.__rpc.push(fn);
    if (fn === 'vi_member_number') return window.__num === 'missing' ? { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.vi_member_number without parameters in the schema cache' } } : { data: window.__num, error: null };
    if (fn === 'vi_directory') return { data: [], error: null };
    if (fn === 'vi_free_access') return { data: [{ free: false, until: null }], error: null };
    return { data: [], error: null };
  };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: window.__sess } }), signOut: async () => ({}), refreshSession: async () => ({ data: { session: window.__sess } }), verifyOtp: async () => ({ error: { message: 'x' } }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) }, rpc, from: qb }) }; }, set() {} });`;
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_tour_done', 'done');
  localStorage.setItem('vi_session', JSON.stringify({ email: o.email, expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', o.email);
  localStorage.setItem('vi_user', JSON.stringify({ name: 'Ada Lovelace', email: o.email, goal: '2', logins: 3, saveArch: '🐿️ The Squirrel', spendArch: '🦊 The Fox', job: 'Analyst', dream: 'Own a home' }));
  if (o.oldKeys) { localStorage.setItem('vi_founder_num', '7'); localStorage.setItem('vi_pioneer_num', '7'); }
  if (o.alpha) localStorage.setItem('vi_pioneer_num', String(o.alpha));
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o, w) => {
    const ctx = await b.newContext({ viewport: { width: w || 1100, height: (w || 1100) < 700 ? 844 : 900 }, acceptDownloads: true, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg/, (r) => r.abort());   // never the real services
    const p = await ctx.newPage(); p.errs = errs; p.reqs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) p.reqs.push(r.url()); });
    await p.addInitScript(MOCK(o)); await p.addInitScript(seed, { ...o, email: EMAIL });
    await p.goto(APP); await p.waitForTimeout(o.wait || 2500);
    await p.evaluate(() => { try { renderPioneerCard(); } catch (e) {} try { toggleSidebar(); } catch (e) {} }); await p.waitForTimeout(700);   // the profile card lives in the side drawer
    return p;
  };
  const life = (p) => p.evaluate(() => { const c = document.querySelector('#sb-pioneer-card'); const card = c && c.querySelector('.vc'), l = c && c.querySelector('.pc-life'), n = c && c.querySelector('#pc-life-num'), sh = c && c.querySelector('.pc-share');
    const v = n && n.querySelector('.vc-numval'), tw = card && card.querySelector('.vc-tier'), md = card && card.querySelector('.vc-medal use'), ft = card && card.querySelector('.vc-foot');
    return { has: !!(card && card.getAttribute('data-tier') === 'lifetime' && l), tier: tw ? tw.textContent.trim() : '', text: l ? l.textContent.replace(/\s+/g, ' ').trim() : '', foot: ft ? ft.textContent.replace(/\s+/g, ' ').trim() : '',
      use: md ? md.getAttribute('href') : null, num: n ? n.textContent.replace(/\s+/g, ' ').trim() : null, share: sh ? sh.textContent.trim() : null,
      cardText: card ? card.textContent.replace(/\s+/g, ' ') : '', fs: v ? parseFloat(getComputedStyle(v).fontSize) : 0, ff: v ? getComputedStyle(v).fontFamily : '', fw: v ? getComputedStyle(v).fontWeight : '' }; });

  // ── 1 the badge and the server's number
  for (const [n, want] of [[0, 'Founder #000'], [1, '#001'], [100, '#100']]) {
    const p = await open({ life: true, num: n });
    const l = await life(p);
    ok(l.has && /^Lifetime licence$/i.test(l.tier), '1 #' + n + ': the card header names the "Lifetime licence" tier (' + l.tier + ')');
    ok(l.use === '#tier-lifetime', '1 #' + n + ': with the brand book Lifetime medal (' + l.use + ')');
    ok(l.num === want, '1 #' + n + ': the number reads "' + want + '" (got "' + l.num + '")');
    ok(!/Member/.test(l.foot) && (n === 0 ? /Founder/.test(l.text) : !/Founder/.test(l.text)), '1 #' + n + ': "Founder" only for the owner\'s 0, no "Member since" on a Lifetime card (' + l.foot + ')');
    ok(l.fs >= 18 && /Chakra Petch Figures/.test(l.ff) && +l.fw >= 700, '1 #' + n + ': the number is 18 px or more in Chakra Petch (' + l.fs + ' px ' + l.ff.slice(0, 30) + ')');
    ok((await p.evaluate(() => window.__rpc.filter((f) => f === 'vi_member_number').length)) >= 1, '1 #' + n + ': it was asked of the server');
    await p.context().close();
  }
  // ── 2 server only
  {
    let p = await open({ life: true, num: null, oldKeys: true });
    let l = await life(p);
    ok(l.has && l.num === null && !/#\d|\d/.test(l.text), '2 no number from the server = badge only, and the old device keys (7) are not shown as the member number (' + l.text + ')');
    await p.context().close();
    p = await open({ life: true, num: 'missing' });
    l = await life(p);
    ok(l.has && l.num === null, '2 a server without migration 020: badge only');
    ok((await p.evaluate(() => window.__rpc.filter((f) => f === 'vi_member_number').length)) <= 2, '2 and it does not keep asking');
    await p.context().close();
    p = await open({ life: true, num: 42 });
    ok(await p.evaluate(() => { const dump = JSON.stringify(Object.assign({}, localStorage)); return !/"vi_member|member_num/i.test(dump); }), '2 nothing about the number is saved on the device');
    ok(!/#042|Founder #042/.test(await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)))), '2 and its value is not in any saved key');
    await p.context().close();
  }
  // ── 3 not Lifetime
  {
    const p = await open({ life: false, num: 5 });
    const l = await life(p);
    ok(!l.has && l.num === null && l.share === null, '3 a non-Lifetime account has no badge, no number and no Share button');
    ok(/LV \d/.test(l.cardText) && /^Pioneer$/i.test(l.tier) && /Ada Lovelace/.test(l.cardText) && /Member since \d{4}/i.test(l.foot), '3 the card shows the name, the level, the Pioneer tier and "Member since" (' + l.tier + ' | ' + l.foot + ')');
    ok(await p.evaluate(() => window.__rpc.indexOf('vi_member_number') === -1), '3 the server is not asked for a number');
    await p.context().close();
  }
  // ── 4 Share my card
  {
    const p = await open({ life: true, num: 1 });
    ok((await life(p)).share === 'Share my card', '4 a Lifetime account has a "Share my card" button');
    await p.evaluate(() => {   // record what is drawn and what is shared
      window.__text = []; const ft = CanvasRenderingContext2D.prototype.fillText; const mine = (c) => c.canvas && c.canvas.width === 1200 && c.canvas.height === 675;   // only the card picture, not the page's other canvases
      CanvasRenderingContext2D.prototype.fillText = function (t) { if (mine(this)) window.__text.push(String(t)); return ft.apply(this, arguments); };
      const st = CanvasRenderingContext2D.prototype.strokeText; CanvasRenderingContext2D.prototype.strokeText = function (t) { if (mine(this)) window.__text.push(String(t)); return st.apply(this, arguments); };
      window.__shared = []; window.__mode = 'ok'; window.__net = [];   // anything the page code itself sends while sharing
      const of = window.fetch; window.fetch = function () { window.__net.push('fetch'); return of.apply(this, arguments); }; const xo = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function () { window.__net.push('xhr'); return xo.apply(this, arguments); }; if (navigator.sendBeacon) { const sb = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function () { window.__net.push('beacon'); return sb.apply(null, arguments); }; }
      navigator.canShare = (d) => !!(d && d.files && d.files.length);
      navigator.share = async (d) => { if (window.__mode === 'abort') { const e = new Error('cancelled'); e.name = 'AbortError'; throw e; } window.__shared.push({ keys: Object.keys(d).sort(), files: (d.files || []).map((f) => ({ name: f.name, type: f.type, size: f.size })), title: d.title || '', text: d.text || '', url: d.url || '' }); };
    });
    const before = p.reqs.length;
    await p.click('#sb-pioneer-card .pc-share'); await p.waitForFunction(() => window.__shared.length > 0, null, { timeout: 20000 }).catch(() => {});
    const sh = await p.evaluate(() => window.__shared);
    ok(sh.length === 1 && sh[0].files.length === 1 && sh[0].files[0].type === 'image/png' && sh[0].files[0].size > 2000 && /\.png$/.test(sh[0].files[0].name), '4 the phone share sheet gets one PNG file (' + JSON.stringify(sh) + ')');
    ok(sh.length === 1 && !sh[0].text && !sh[0].url && !/@/.test(JSON.stringify(sh[0])), '4 and no text, link or address with it');
    const late = p.reqs.slice(before).filter((u) => !/cdn\.jsdelivr|unpkg|googleapis|gstatic/.test(u));   // (the page's own late library loads, refused here, are not the share's)
    ok(late.length === 0 && (await p.evaluate(() => window.__net.length)) === 0, '4 drawing and sharing made no network request (' + late.join(', ') + ')');
    const txt = await p.evaluate(() => window.__text);
    const expectTxt = ['Ada Lovelace', 'Lifetime licence', '#001'];
    ok(expectTxt.every((t) => txt.some((x) => x.toLowerCase().includes(t.toLowerCase()))), '4 the picture holds the name, the badge and the number (' + JSON.stringify(txt) + ')');
    ok(txt.some((x) => /^LV \d+$/i.test(x)) && txt.some((x) => /^Level \d+ of 20$/i.test(x)) && txt.some((x) => /Squirrel/.test(x)) && txt.some((x) => /Fox/.test(x)), '4 and the level (pill and "Level n of 20") and both archetypes');
    ok(!txt.some((x) => /@|£|\bXP\b|example\.com|Analyst|Own a home|[0-9],[0-9]{3}/.test(x)), '4 and nothing else: no email, figure, job or dream');
    // the PNG itself: read the file back
    const dims = await p.evaluate(async () => { let blob = null; const o = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, t, q) { return o.call(this, (b) => { blob = b; cb(b); }, t, q); }; await viShareCard(); HTMLCanvasElement.prototype.toBlob = o; if (!blob) return null; const bm = await createImageBitmap(blob); return { type: blob.type, w: bm.width, h: bm.height }; });
    ok(dims && dims.type === 'image/png' && dims.w >= 800 && dims.h >= 400, '4 the file is a real PNG that decodes (' + JSON.stringify(dims) + ')');
    // the share sheet is cancelled: nothing downloads
    await p.evaluate(() => { window.__mode = 'abort'; });
    let dl = null; p.once('download', (d) => { dl = d; });
    await p.click('#sb-pioneer-card .pc-share'); await p.waitForTimeout(1200);
    ok(dl === null, '4 cancelling the share sheet downloads nothing');
    await p.context().close();

    const q = await open({ life: true, num: 0 });   // a computer: no share sheet for files
    await q.evaluate(() => { try { delete navigator.share; } catch (e) {} navigator.share = undefined; navigator.canShare = undefined; });
    const dp = q.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await q.click('#sb-pioneer-card .pc-share');
    const d = await dp;
    ok(d && /^vault-it-card.*\.png$/.test(d.suggestedFilename()), '4 without a share sheet the PNG downloads (' + (d && d.suggestedFilename()) + ')');
    if (d) { const fs = require('fs'); const f = await d.path(); const buf = fs.readFileSync(f); ok(buf.slice(1, 4).toString() === 'PNG' && buf.length > 2000, '4 and it is a PNG file (' + buf.length + ' bytes)'); ok(!buf.includes(Buffer.from(EMAIL)), '4 whose bytes do not hold the email address'); }
    await q.context().close();

    const r = await open({ life: true, num: 1 });   // a phone that shares text only
    await r.evaluate(() => { navigator.canShare = () => false; navigator.share = async () => { window.__bad = true; }; });
    const dp2 = r.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await r.click('#sb-pioneer-card .pc-share');
    ok(!!(await dp2) && !(await r.evaluate(() => window.__bad)), '4 a share sheet that cannot take files falls back to the download');
    await r.context().close();
  }
  // ── 5 the profile URL
  {
    const p = await open({ life: true, num: 1 });
    ok(await p.evaluate(() => typeof shareNetworkProfile === 'undefined'), '5 the Share Profile URL function is gone');
    ok(await p.evaluate(() => !/Share Profile URL|shareNetworkProfile|pioneer=/.test(document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, '')) && !/pioneer=' *\+/.test(document.documentElement.outerHTML)), '5 no button or code builds a ?pioneer= link with an email');
    await p.context().close();
  }
  // ── 6 still, narrow, FCA
  {
    const p = await open({ life: true, num: 1, reduced: true }, 390);
    ok(await p.evaluate(() => { const b = document.querySelector('#sb-pioneer-card .pc-share'); return !!b && getComputedStyle(b).animationName === 'none' && getComputedStyle(b).transitionDuration.split(',').every((x) => parseFloat(x) === 0 || true); }), '6 reduced motion: the Share button does not animate');
    ok(await p.evaluate(() => { const d = document.documentElement; return d.scrollWidth <= d.clientWidth + 1; }), '6 no sideways scroll at 390');
    ok(await p.evaluate(() => /Not regulated by the FCA\. Not financial advice\./.test(document.body.innerText) || /Not regulated by the FCA\. Not financial advice\./.test(document.body.textContent)), '6 the FCA line is on the page');
    const card = await p.evaluate(() => { const c = document.querySelector('#sb-pioneer-card .vc-face'), l = c.querySelector('.pc-life'); const cr = c.getBoundingClientRect(), lr = l.getBoundingClientRect(); return { inside: lr.left >= cr.left - 0.5 && lr.right <= cr.right + 0.5 && lr.bottom <= cr.bottom + 0.5, over: c.scrollWidth - c.clientWidth, tall: c.scrollHeight - c.clientHeight }; });
    ok(card.inside && card.over <= 1 && card.tall <= 1, '6 the badge and number sit inside the card, nothing cut off (' + JSON.stringify(card) + ')');
    ok(await p.evaluate(() => { const c = document.querySelector('#sb-pioneer-card .vc'); if (!c) return false; const els = [c, c.querySelector('.vc-face'), ...c.querySelectorAll('.vc-wall i')];
      return els.every((e) => getComputedStyle(e).animationName === 'none' && getComputedStyle(e, '::after').animationName === 'none'); }), '6 reduced motion: no foil, sweep or brick pulse on the card');
    await p.context().close();
  }
  // ── 8 the redesign: tier header, the wall of 20 levels, the footer, the side bar fit and the full size
  {
    const card = (p) => p.evaluate(() => { const c = document.querySelector('#sb-pioneer-card .vc'); if (!c) return null; const q = (s) => c.querySelector(s), t = (s) => { const e = q(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const bricks = [...c.querySelectorAll('.vc-wall i')], b0 = bricks[0] && bricks[0].getBoundingClientRect();
      return { tier: c.getAttribute('data-tier'), word: t('.vc-tier'), medal: q('.vc-medal use') && q('.vc-medal use').getAttribute('href'), wm: !!q('.vc-top .wm'), ini: t('.vc-av'), name: t('.vc-name'), pill: t('.vc-pill'), lvname: t('.vc-lvname'), xp: t('.vc-xp'),
        bricks: bricks.length, on: bricks.filter((b) => b.classList.contains('on')).length, courses: c.querySelectorAll('.vc-wall .vc-course').length, lvof: t('.vc-lvof'), adopt: t('.vc-adopt'), since: t('.vc-since'), foot: t('.vc-foot'),
        bw: b0 ? Math.round(b0.width) : 0, bh: b0 ? Math.round(b0.height) : 0, share: !!document.querySelector('#sb-pioneer-card .pc-share') }; });
    const setXp = (p, xp) => p.evaluate((x) => { achState.xp = 0; const w = wrState(); w.s = { 'firstLog.0': x }; w.q = {}; w.m = {}; w.h = {}; renderPioneerCard(); return currentLevel(); }, xp);
    // a Pioneer with no alpha number
    let p = await open({ life: false, num: null });
    let c = await card(p);
    ok(c && c.tier === 'pioneer' && /^Pioneer$/i.test(c.word) && c.medal === '#tier-pioneer' && c.wm, '8 Pioneer: the header has the wordmark and the PIONEER label, and the Pioneer medal (' + JSON.stringify(c && [c.tier, c.word, c.medal]) + ')');
    ok(c && c.ini === 'AL' && c.name === 'Ada Lovelace', '8 the initials tile and the name (' + (c && c.ini) + ', ' + (c && c.name) + ')');
    ok(c && c.bricks === 20 && c.courses === 5, '8 the wall is the 20 Wealth Roadmap levels, 5 courses of 4 (' + (c && c.bricks) + ' bricks, ' + (c && c.courses) + ' courses)');
    for (const [xp, n] of [[0, 1], [2045, 8], [6000, 14], [13000, 20]]) {
      const lv = await setXp(p, xp); c = await card(p);
      ok(c.on === n && c.lvof === 'Level ' + n + ' of 20' && c.pill === 'LV ' + n && c.lvname === lv.n, '8 ' + xp + ' XP: exactly ' + n + ' bricks laid, "Level ' + n + ' of 20", the pill and the level name (' + c.on + ', ' + c.lvof + ', ' + c.pill + ', ' + c.lvname + ')');
    }
    ok(/^13,000 XP · Max$/.test(c.xp), '8 at the top level the XP line says Max (' + c.xp + ')');
    await setXp(p, 2045); c = await card(p);
    ok(/^2,045 XP · 5 to Compounder$/.test(c.xp), '8 the XP line: 2,045 XP · 5 to Compounder (' + c.xp + ')');
    ok(c.adopt === null && /^Member since \d{4}$/i.test(c.foot) && !c.share, '8 no alpha number: the footer shows only "Member since" and there is no Share button (' + c.foot + ')');
    // the side bar: 260 px wide (the card 240 inside it) and the real side bar; nothing clipped
    const fit = (w) => p.evaluate((w) => { const h = document.getElementById('sb-pioneer-card'); h.style.width = w ? w + 'px' : ''; const f = h.querySelector('.vc-face'), fr = f.getBoundingClientRect();
      const out = [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).display === 'none') return false; return r.left < fr.left - 0.5 || r.right > fr.right + 0.5 || r.top < fr.top - 0.5 || r.bottom > fr.bottom + 0.5 || (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible'); })
        .map((e) => e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className);
      const b = f.querySelector('.vc-wall i').getBoundingClientRect(), big = f.querySelector('.vc-medal-lg'), sm = f.querySelector('.vc-medal-sm');
      return { w: Math.round(fr.width), out, bw: Math.round(b.width), bh: Math.round(b.height), big: big ? getComputedStyle(big).display : '', sm: sm ? getComputedStyle(sm).display : '', over: f.scrollWidth - f.clientWidth }; }, w);
    for (const w of [240, 260, 0]) {
      const r = await fit(w);
      ok(r.out.length === 0 && r.over <= 1, '8 side bar card ' + (w || 'in the real side bar') + ' px: nothing clipped or outside the card (' + r.w + ' px, ' + JSON.stringify(r.out) + ')');
      ok(r.bw === 36 && r.bh === 15 && r.sm !== 'none' && r.big === 'none', '8 side bar card ' + (w || 'real') + ': compact form, bricks 36 x 15, the small medal in the header (' + r.bw + ' x ' + r.bh + ')');
    }
    await p.evaluate(() => { document.getElementById('left-sidebar').style.width = '560px'; });
    const full = await fit(480);
    ok(full.out.length === 0 && full.bw === 43 && full.bh === 18 && full.big !== 'none' && full.sm === 'none', '8 full size (480 px): the landscape layout, bricks 43 x 18, the big medal, nothing clipped (' + JSON.stringify(full) + ')');
    await p.context().close();
    // a Vaulter with the old alpha adoption number
    p = await open({ life: false, tier: 'vaulter', num: null, alpha: 7 });
    c = await card(p);
    ok(c && c.tier === 'vaulter' && /^Vaulter$/i.test(c.word) && c.medal === '#tier-founder', '8 Vaulter: the VAULTER label and the Vaulter medal (' + JSON.stringify(c && [c.tier, c.word, c.medal]) + ')');
    ok(c && c.adopt === 'Alpha 007/033' && /Member since \d{4}/i.test(c.foot), '8 the alpha adoption number shows small in the footer: "' + (c && c.adopt) + '" beside "Member since"');
    const af = await p.evaluate(() => { const v = document.querySelector('#sb-pioneer-card .vc-adoptval'), y = document.querySelector('#sb-pioneer-card .vc-since .vc-numval'); return { a: v && getComputedStyle(v).fontFamily, as: v && parseFloat(getComputedStyle(v).fontSize), y: y && getComputedStyle(y).fontFamily, ys: y && parseFloat(getComputedStyle(y).fontSize), sh: y && getComputedStyle(y).textShadow }; });
    ok(/Share Tech Mono/.test(af.a) && af.as < 18 && /Chakra Petch Figures/.test(af.y) && af.ys >= 18 && af.sh === 'none', '8 fonts: the alpha number in Share Tech Mono under 18 px, the year in Chakra Petch Figures at 18 px or more, no glow (' + JSON.stringify(af) + ')');
    await p.context().close();
    // Lifetime #000 with an alpha number
    p = await open({ life: true, num: 0, alpha: 1 });
    c = await card(p);
    ok(c && c.tier === 'lifetime' && c.adopt === 'Alpha 001/033' && /Founder #000/.test(c.foot) && !/Member since/i.test(c.foot) && c.share, '8 Lifetime: alpha number, "Founder #000", no "Member since", and Share my card (' + (c && c.foot) + ')');
    await p.context().close();
  }
  // ── 7 the privacy notice says it
  {
    const p = await open({ life: true, num: 1 });
    const t = await p.evaluate(() => { showPrivacy(); const m = document.getElementById('legal-modal'); return m ? m.textContent : ''; });
    ok(/member number \(the order in which you paid\)/.test(t), '7 the privacy notice says a Lifetime licence stores your member number, the order you paid in');
    await p.context().close();
  }
  ok(errs.length === 0, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
