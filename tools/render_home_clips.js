// Render the welcome's "Which home are you saving for?" clips (owner, 30 Nov 2026: "Needs to show the buildings in a lighter,
// contrasting a lot more against the background ... instead of circle containers, add them in their own rectangular viewport and just
// show them rotating ever so slightly, and put the ground plane in there. Don't actually have a 3D model, just have a recording of it
// rotating. Doesn't need to be interactable.").
// Each of the six homes is the House builder's own finished model (HB3D.build(type, clean), drawn by the app's own house renderer,
// HB3D.SigninHouse), standing on a ground plate, swaying a few degrees either way. The frames are drawn headless in Chromium (Playwright)
// and encoded with ffmpeg into short muted loops: WebM (VP9) plus an MP4 (H.264) fallback, and a still (poster, WebP) per home, for
// Night and Daylight. The sway is a sine, so the last frame leads into the first and the loop never jumps.
// Output: img/homes/<type>-<night|day>.webm | .mp4 | .webp   (published by tools/build_site.js; read by src/app/welcome/house-tiles.js)
// Run: node tools/render_home_clips.js [--only terraced,flat] [--themes night,day] [--keep] [--preview <folder>: first frame only, as PNG]   (needs ffmpeg and Playwright's Chromium)
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'img', 'homes');
const a = {}; for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i].replace(/^--/, ''); a[k] = (process.argv[i + 1] && !/^--/.test(process.argv[i + 1])) ? process.argv[++i] : '1'; }
const TYPES = (a.only || 'terraced,semi,detached,mansion,flat,apartment').split(',');
const THEMES = (a.themes || 'night,day').split(',');
const W = 320, H = 240;            // 4:3, 2x a phone tile (about 100 to 160 CSS px wide)
const FPS = 20, SECS = 4;          // one sway every 4 s (N must be a multiple of 4)
const SS = 2;                      // drawn at twice the size and scaled down: smooth edges, no brick shimmer (and smaller clips)
const SWAY = 13 * Math.PI / 180;   // +/- 13 degrees: "rotating ever so slightly"
const N = FPS * SECS;

// the engine as the app ships it (generated from src/hb3d by tools/build_hb3d.js)
const engHtml = fs.readFileSync(path.join(ROOT, 'src/app/hb3d/engine.generated.html'), 'utf8');
const ENGINE = engHtml.slice(engHtml.indexOf('>') + 1, engHtml.lastIndexOf('</script>'));

// The look: brighter and with much more contrast than the dark teal of the old circles. Night: a light hologram teal house with lit
// gold windows on a deep teal-black plate. Daylight: the House builder's golden-hour daylight, a step deeper so it stands off the
// cream. Brand colours: teal #44C0B9, gold #E8C56A (src/app/shell/tokens.css), Daylight teal #185550 / #007F7B.
const LOOK = {
  night: {
    pal: { brick: [0.5, 0.9, 0.86], trim: [0.8, 0.97, 0.95], tile: [0.36, 0.8, 0.86], frame: [0.95, 1.0, 0.99], glass: [0.08, 0.3, 0.32], glassLit: [1.0, 0.84, 0.46],
      door: [0.1, 0.38, 0.4], edge: [0.05, 0.25, 0.25], sheen: [0.85, 1.0, 0.98], flash: [0.91, 0.77, 0.42], shMin: 0.72, edgeK: 0.4, front: 0.97, back: 0.06 },
    bg: 'radial-gradient(120% 95% at 50% 88%,#0E3A40 0%,#06222A 42%,#030B10 100%)',
    plate: 'rgba(68,192,185,.16)', plateEdge: 'rgba(120,230,222,.75)', grid: 'rgba(68,192,185,', gridA: 0.42, glow: 'rgba(68,192,185,', glowA: 0.30, shadow: 'rgba(0,8,10,.55)',
    ghost: { trim: [0.42, 0.82, 0.8], edge: [0.85, 1.0, 0.98], edgeK: 0.95, shMin: 0.8, front: 0.34, back: 0.12 }
  },
  day: {
    pal: { brick: [0.24, 0.62, 0.58], trim: [0.5, 0.78, 0.72], tile: [0.13, 0.42, 0.46], frame: [1.0, 0.98, 0.93], glass: [0.42, 0.6, 0.62], glassLit: [0.95, 0.72, 0.3],
      door: [0.09, 0.27, 0.26], edge: [0.08, 0.22, 0.21], sheen: [0.99, 0.88, 0.6], flash: [0.91, 0.77, 0.42], shMin: 0.68, edgeK: 0.45, front: 0.99, back: 0.05 },
    bg: 'radial-gradient(55% 60% at 16% 10%,rgba(232,197,106,.38) 0%,rgba(232,197,106,0) 100%),linear-gradient(180deg,#FFF6DD 0%,#F6EFDD 40%,#E2EEEA 72%,#D3E6E2 100%)',
    plate: 'rgba(255,250,236,.95)', plateEdge: 'rgba(0,107,103,.55)', grid: 'rgba(0,127,123,', gridA: 0.26, glow: 'rgba(232,197,106,', glowA: 0.0, shadow: 'rgba(24,85,80,.28)',
    ghost: { trim: [0.5, 0.72, 0.7], edge: [0.03, 0.3, 0.29], edgeK: 0.95, shMin: 0.8, front: 0.3, back: 0.1 }
  }
};

function sh(cmd) { cp.execSync(cmd, { stdio: ['ignore', 'ignore', 'pipe'] }); }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vi-homes-'));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = [];
  for (const theme of THEMES) {
    const L = LOOK[theme];
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SS });
    await ctx.route(/^https?:/, r => r.abort());   // nothing from outside: the engine is inlined below
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setContent('<!doctype html><html data-theme="' + (theme === 'day' ? 'light' : 'dark') + '"><head><style>html,body{margin:0;background:#000}#st{position:relative;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:' + L.bg + '}</style></head><body><div id="st"></div></body></html>');
    await p.addScriptTag({ content: ENGINE });
    for (const type of TYPES) {
      const dir = path.join(tmp, theme + '-' + type); fs.mkdirSync(dir, { recursive: true });
      await p.evaluate(([type, L, W, H, SS]) => {
        const H3 = window.HB3D, C = H3.BRAND_C;
        Object.keys(L.pal).forEach(k => { C[k] = L.pal[k]; });   // this page only: the brighter look (the app's own palette is untouched)
        if (window.__sh) { try { window.__sh.dispose(); } catch (e) {} }
        const st = document.getElementById('st'); st.innerHTML = '';
        const HG = H3.houseGLData(H3.build(type, { detail: 'clean' }));
        let flat = HG.fy0 != null;
        if (flat) {   // a flat: the user's floor and the faint storeys above it, as the old tiles framed it (house_gl.js TileHouses.load); the apartment keeps three, so it reads as the taller block
          const STRIDE = 16, GROUPS = ['box', 'cyl', 'sph', 'tri', 'box-glass', 'cyl-glass', 'sph-glass', 'tri-glass'];
          const shh = HG.fy1 - HG.fy0, b0 = HG.fy0 - shh - 1, b1 = HG.fy1 + shh * (type === 'apartment' ? 3 : 1) + 1, src = HG.data, keep = new Float32Array(src.length), rg = {}; let at = 0;
          GROUPS.forEach(g => { const r = HG.ranges[g]; if (!r) return; const s0 = at;
            for (let i = r[0]; i < r[0] + r[1]; i++) { const j = i * STRIDE; if (src[j + 9] > 7.5 && (src[j + 1] < b0 || src[j + 1] > b1)) continue; keep.set(src.subarray(j, j + STRIDE), at * STRIDE); at++; }
            if (at > s0) rg[g] = [s0, at - s0]; });
          HG.data = keep.slice(0, at * STRIDE); HG.n = at; HG.ranges = rg; HG.fb0 = b0; HG.fb1 = b1;
        }
        // the faint storeys of a flat (type 8, drawn by the engine at a fixed 6%: dark smudges at this size, Pedro 30 Nov) get a pass of their
        // own on a second canvas under the house's, drawn as light trim with bright edges at L.ghost's opacity
        let GH = null;
        if (flat) {
          const STRIDE = 16, src = HG.data;
          if (HG.n) {
            const pack = (rows) => { const d = new Float32Array(rows.length * STRIDE); rows.forEach((r, i) => d.set(r, i * STRIDE)); return d; };
            // every instance here is a box (ctx massing) or keeps its own group: rebuild the ranges by walking the original groups
            const GROUPS = ['box', 'cyl', 'sph', 'tri', 'box-glass', 'cyl-glass', 'sph-glass', 'tri-glass'], hk = [], rgK = {}, rgG = {}, gg = [];
            GROUPS.forEach(g => { const r = HG.ranges[g]; if (!r) return; const k0 = hk.length, g0 = gg.length;
              for (let i = r[0]; i < r[0] + r[1]; i++) { const row = src.slice(i * STRIDE, (i + 1) * STRIDE); if (row[9] > 7.5) { row[9] = 3; gg.push(row); } else hk.push(row); }
              if (hk.length > k0) rgK[g] = [k0, hk.length - k0]; if (gg.length > g0) rgG[g] = [g0, gg.length - g0]; });
            if (gg.length) { GH = Object.assign({}, HG, { data: pack(gg), n: gg.length, ranges: rgG }); HG.data = pack(hk); HG.n = hk.length; HG.ranges = rgK; }
          }
        }
        const s = new H3.SigninHouse(st, { maxDpr: 2, build: false, turn: 1e9, day: document.documentElement.getAttribute('data-theme') === 'light' });
        s.load(HG); window.__sh = s; window.__gh = null;
        if (GH) { const g2 = new H3.SigninHouse(st, { maxDpr: 2, build: false, turn: 1e9, day: false }); g2.load(GH); g2._ground = function () {}; st.insertBefore(g2.cv, s.cv); window.__gh = g2; }   // under the house's canvas: the user's own floor stays crisp in front
        const Hh = HG.top - HG.y0, w = HG.x1 - HG.x0, d = HG.z1 - HG.z0;
        s.pitch = 20 * Math.PI / 180;
        s.resize = function () {   // a fixed frame: the whole house and its plate inside the 4:3 viewport, seen a little from above
          if (this.cv.width !== W * SS || this.cv.height !== H * SS) { this.w = W; this.h = H; this.dpr = SS; this.cv.width = W * SS; this.cv.height = H * SS; this.under.width = W * SS; this.under.height = H * SS; }
          return true;
        };
        // frame: fit the house's box (and its plate) over the whole sway, by projecting its corners
        const m = Math.max(w, d) * 0.06, Ex = w / 2 + m, Ez = d / 2 + m, cx = (HG.x0 + HG.x1) / 2, cz = (HG.z0 + HG.z1) / 2;   // the plate: the footprint and a margin
        const yTop = flat ? HG.fb1 : HG.top, yBot = flat ? HG.fb0 : HG.y0;
        if (window.__gh) window.__gh.resize = s.resize;
        s.w = W; s.h = H; s.tgt = [cx, (yBot + yTop) / 2, cz]; s.pan = [0, 0, 0];
        const pts = []; [-Ex, Ex].forEach(X => [-Ez, Ez].forEach(Z => { pts.push([cx + X, flat ? yBot : 0, cz + Z]); pts.push([cx + X, yTop, cz + Z]); }));
        const fit = (dist) => { s.dist = dist; let mx = 0; for (const yaw of [s.base - L.sway, s.base, s.base + L.sway]) { s.yawA = yaw; s._cam = null;
          pts.forEach(q => { const r = s._pt(q[0], q[1], q[2]); mx = Math.max(mx, Math.abs(r[0] - W / 2) / (W / 2), Math.abs(r[1] - H / 2) / (H / 2)); }); } return mx; };
        s.base = 34 * Math.PI / 180;
        let lo = 10, hi = 5000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fit(m) > 0.98) lo = m; else hi = m; }
        fit(hi);
        // the ground: a plate under the house with the House builder's grid, a soft contact shadow and (Night) the teal glow
        s._ground = function () {
          const g = this.g2u; g.setTransform(SS, 0, 0, SS, 0, 0); g.clearRect(0, 0, W, H);
          const self = this, pt = (x, y, z) => self._pt(x, y, z), gy = flat ? yBot : 0, sp = Math.max(Ex, Ez) / 4;
          const c0 = pt(cx, gy, cz);
          if (L.glowA > 0) { const rad = Math.max(Ex, Ez) * 1.9 * c0[3]; g.save(); g.translate(c0[0], c0[1]); g.scale(1, Math.max(0.3, Math.sin(this.pitch)));
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, L.glow + L.glowA + ')'); gr.addColorStop(1, L.glow + '0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill(); g.restore(); }
          const cor = [[-Ex, -Ez], [Ex, -Ez], [Ex, Ez], [-Ex, Ez]].map(q => pt(cx + q[0], gy, cz + q[1]));
          g.beginPath(); cor.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = L.plate; g.fill();
          g.lineWidth = 1;
          const line = (a, b, k) => { g.strokeStyle = L.grid + (L.gridA * (1 - Math.min(0.8, k))).toFixed(3) + ')'; const p1 = pt(a[0], gy, a[1]), p2 = pt(b[0], gy, b[1]); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke(); };
          for (let f = -Math.floor(Ex / sp) * sp; f <= Ex; f += sp) line([cx + f, cz - Ez], [cx + f, cz + Ez], Math.abs(f) / Ex / 1.5);
          for (let f = -Math.floor(Ez / sp) * sp; f <= Ez; f += sp) line([cx - Ex, cz + f], [cx + Ex, cz + f], Math.abs(f) / Ez / 1.5);
          const sc = [[HG.x0 - cx, HG.z0 - cz], [HG.x1 - cx, HG.z0 - cz], [HG.x1 - cx, HG.z1 - cz], [HG.x0 - cx, HG.z1 - cz]].map(q => pt(cx + q[0] * 1.04, gy, cz + q[1] * 1.04));
          g.save(); g.filter = 'blur(' + 5 * SS + 'px)'; g.beginPath(); sc.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = L.shadow; g.fill(); g.restore();
          g.beginPath(); cor.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.strokeStyle = L.plateEdge; g.lineWidth = 1.5; g.stroke();
        };
      }, [type, Object.assign({}, L, { sway: SWAY }), W, H, SS]);
      // the sway is a sine, so frame f and frame N/2 - f stand at the same angle: draw the N/2 + 1 different ones, copy the rest
      const fname = f => path.join(dir, 'f' + String(f).padStart(3, '0') + '.png');
      for (let k = -N / 4; k <= N / 4; k++) {
        const f = (k + N) % N;
        if (a.preview && f !== 0) continue;
        await p.evaluate(([f, N, SW, L]) => {
          const s = window.__sh, g = window.__gh, C = window.HB3D.BRAND_C; s.yawA = s.base + SW * Math.sin(2 * Math.PI * f / N); s._t = 0; s._cam = null; s._frame(1000);
          if (g) { ['dist', 'tgt', 'pan', 'pitch', 'yawA', 'w', 'h'].forEach(k => { g[k] = s[k]; }); g._t = 0; g._cam = null;
            const keep = {}; Object.keys(L.ghost).forEach(k => { keep[k] = C[k]; C[k] = L.ghost[k]; }); g._frame(1000); Object.assign(C, keep); }
        }, [f, N, SWAY, L]);
        await p.locator('#st').screenshot({ path: fname(f) });   // W x H at SS x
        const twin = (N / 2 - f + N) % N; if (twin !== f && !a.preview) fs.copyFileSync(fname(f), fname(twin));
      }
      if (a.preview) { fs.copyFileSync(path.join(dir, 'f000.png'), path.join(a.preview, type + '-' + theme + '.png')); continue; }
      const base = path.join(OUT, type + '-' + theme), inp = path.join(dir, 'f%03d.png');
      sh(`ffmpeg -y -loglevel error -framerate ${FPS} -i "${inp}" -vf scale=${W}:${H}:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 33 -pix_fmt yuv420p -row-mt 1 -deadline good -cpu-used 1 -an "${base}.webm"`);
      sh(`ffmpeg -y -loglevel error -framerate ${FPS} -i "${inp}" -vf scale=${W}:${H}:flags=lanczos -c:v libx264 -profile:v main -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -an "${base}.mp4"`);
      sh(`ffmpeg -y -loglevel error -i "${path.join(dir, 'f000.png')}" -vf scale=${W}:${H}:flags=lanczos -c:v libwebp -quality 86 "${base}.webp"`);
      const sz = ext => (fs.statSync(base + '.' + ext).size / 1024).toFixed(1) + ' KB';
      report.push(type + '-' + theme + ': webm ' + sz('webm') + ', mp4 ' + sz('mp4') + ', poster ' + sz('webp'));
      console.log(report[report.length - 1] + (errs.length ? '  page errors: ' + errs.join(' | ') : ''));
    }
    await ctx.close();
  }
  await b.close();
  if (!a.keep) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('frames kept in ' + tmp);
})().catch(e => { console.error(e); process.exit(1); });
