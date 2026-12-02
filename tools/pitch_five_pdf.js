// Make the PDF copy of the five-minute pitch: node tools/pitch_five_pdf.js  (ten 1920 x 1080 pages, from site/pitch-eligent/five.html)
const { chromium } = require('playwright'); const path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route('**/img/founder.jpg', (r) => r.fulfill({ path: path.join(ROOT, 'site/founder.jpg') })); // published at /img/founder.jpg; not beside the source file
  await p.goto(pathToFileURL(path.join(ROOT, 'site/pitch-eligent/five.html')).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => { try { window.__printStill(); } catch (e) {} }); await p.waitForTimeout(600); await p.evaluate(() => Promise.all([...document.querySelectorAll('video.vid')].map((v) => new Promise((r) => { v.pause(); const done = () => r(); v.addEventListener('seeked', done, { once: true }); v.currentTime = 7.2; setTimeout(done, 1500); })))); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(500);
  const out = path.join(ROOT, 'site/pitch-eligent/pitch/Vault-It-five-minute-pitch-Dec-2026.pdf');
  await p.pdf({ path: out, width: '1920px', height: '1080px', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await b.close(); console.log('wrote ' + out);
})();
