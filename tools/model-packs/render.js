// Model packs step 3: a 709x418 WebP thumbnail of every .glb, drawn with three r128 and its GLTFLoader (the build the app loads).
// Doubles as the load test: a model that fails here would fail in the app.
//
//   NODE_PATH=<work>/node_modules node tools/model-packs/render.js <glbDir> <thumbDir>
//
// Packages in <work>: three@0.128.0 sharp, plus Playwright (cloud sessions have it; nothing is fetched from the network).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { chromium } = require('playwright');

const [glbDir, outDir] = process.argv.slice(2);
if (!glbDir || !outDir) { console.error('usage: node render.js <glbDir> <thumbDir>'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const three = path.dirname(require.resolve('three/package.json'));
const BG = [['#3f7fd0', '#1f4f96'], ['#58a84c', '#2f6e2c'], ['#8f9a2e', '#5d6a17'], ['#3d4fb0', '#232d78'], ['#2fa59f', '#17635f'], ['#b0703a', '#74431c']];
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 709, height: 418 }, deviceScaleFactor: 1 });
  await page.route(u => !/^(about|data|blob):/.test(u.protocol), r => r.abort());   // local only
  const logs = [];
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/GPU stall/.test(m.text())) logs.push(m.text()); });
  await page.setContent('<!doctype html><html><body style="margin:0;overflow:hidden"><canvas id="c" width="709" height="418" style="display:block"></canvas></body></html>');
  await page.addScriptTag({ path: path.join(three, 'build', 'three.min.js') });
  await page.addScriptTag({ path: path.join(three, 'examples', 'js', 'loaders', 'GLTFLoader.js') });
  await page.evaluate(() => {
    const canvas = document.getElementById('c');
    const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.setSize(709, 418, false); R.outputEncoding = THREE.sRGBEncoding;
    window.__show = (b64, bg) => new Promise((res, rej) => {
      const bin = atob(b64), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', g => {
        try {
          const scene = new THREE.Scene(), obj = g.scene || g.scenes[0];
          scene.add(obj);
          scene.add(new THREE.HemisphereLight(0xffffff, 0x777788, 0.95));
          const d = new THREE.DirectionalLight(0xffffff, 1.0); d.position.set(3, 6, 4); scene.add(d);
          const d2 = new THREE.DirectionalLight(0xffffff, 0.35); d2.position.set(-4, 2, -3); scene.add(d2);
          const box = new THREE.Box3().setFromObject(obj), s = new THREE.Sphere(); box.getBoundingSphere(s);
          const size = box.getSize(new THREE.Vector3());
          const cam = new THREE.PerspectiveCamera(30, 709 / 418, s.radius / 100, s.radius * 100);
          const dist = s.radius / Math.sin(15 * Math.PI / 180) * 1.02, phi = 1.25, theta = 0.75;
          cam.position.set(s.center.x + dist * Math.sin(phi) * Math.sin(theta), s.center.y + dist * Math.cos(phi), s.center.z + dist * Math.sin(phi) * Math.cos(theta));
          cam.lookAt(s.center);
          canvas.style.background = 'radial-gradient(circle at 50% 45%, ' + bg[0] + ', ' + bg[1] + ')';
          let meshes = 0, tris = 0;
          obj.traverse(o => { if (o.isMesh) { meshes++; const gm = o.geometry; tris += (gm.index ? gm.index.count : gm.attributes.position.count) / 3; } });
          setTimeout(() => { R.render(scene, cam); res({ meshes, tris: Math.round(tris), size: [size.x, size.y, size.z].map(v => +v.toFixed(3)) }); }, 350);   // let embedded textures decode
        } catch (e) { rej(String(e)); }
      }, e => rej(String(e && e.message || e)));
    });
  });
  const rp = path.join(outDir, 'report.json');
  const report = fs.existsSync(rp) ? JSON.parse(fs.readFileSync(rp, 'utf8')) : {};
  for (const f of fs.readdirSync(glbDir).filter(f => f.endsWith('.glb')).sort()) {
    const id = f.replace(/\.glb$/, ''), out = path.join(outDir, id + '.webp');
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(path.join(glbDir, f)).mtimeMs) continue;
    logs.length = 0;
    try {
      const info = await page.evaluate(([b, bg]) => window.__show(b, bg), [fs.readFileSync(path.join(glbDir, f)).toString('base64'), BG[hash(id) % BG.length]]);
      await sharp(await page.locator('#c').screenshot({ type: 'png' })).webp({ quality: 82 }).toFile(out);
      report[id] = Object.assign(info, logs.length ? { warn: logs.slice(0, 3) } : {});
      if (!info.meshes || !info.tris) { report[id].error = 'nothing to draw'; console.log(id, 'FAILED nothing to draw'); }
    } catch (e) { report[id] = { error: String(e).slice(0, 300), warn: logs.slice(0, 3) }; console.log(id, 'FAILED', report[id].error); }
  }
  await browser.close();
  fs.writeFileSync(rp, JSON.stringify(report, null, 1));
  const v = Object.values(report);
  console.log('thumbnails:', v.filter(x => !x.error).length, 'ok,', v.filter(x => x.error).length, 'failed,', v.filter(x => x.warn).length, 'with loader warnings');
})();
