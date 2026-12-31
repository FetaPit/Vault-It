// usage: NODE_PATH=$(npm root -g) node shot.js [quick]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.dirname(__dirname);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  p.on('pageerror', e => { console.error('PAGE', e.message); process.exitCode = 1; });
  await p.setContent('<body></body>');
  await p.addScriptTag({ path: '/home/user/Vault-It/tests/vendor/three.min.js' });
  await p.addScriptTag({ path: __dirname + '/scene.js' });
  const jobs = [['vi-keyring-v3-night', { size: 2400 }, 1200], ['vi-keyring-v3-60', { size: 2400, built: 0.6 }, 1200], ['vi-keyring-v3-key', { size: 768, small: true }, 768]];
  for (const [name, opt, out] of jobs) {
    const r = await p.evaluate(o => window.renderKeyring(o), opt);
    // supersampled, then halved in the page (premultiplied, so edges stay clean)
    const url = await p.evaluate(async ([src, w]) => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = c.height = w;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, w); return c.toDataURL('image/png');
    }, [r.png, out]);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    console.log(name, 'boxes', r.total, 'laid', r.laid);
  }
  await b.close();
})();
