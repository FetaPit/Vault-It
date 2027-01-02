// The House builder stills on vault-it.co/house-deposit-calculator: real screenshots of the app's own House builder viewport (sample data, Level 1,
// terraced house) at 0, 25, 50, 75 and 100 per cent of the deposit, Night and Daylight, as small WebP files.
// Output: site/deposit-calculator/house-<pct>-<night|day>.webp. Needs Playwright's Chromium and python3 with Pillow.
// Run: node tools/shot_deposit_stages.js [--theme night|day] [--only 25,50]   (re-run when the House builder's look changes)
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), { pathToFileURL } = require('url');
const routeThree = require('../tests/three_route');   // three.js from the local copy
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'site', 'deposit-calculator');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : ''; };
const themes = (arg('theme') || 'night,day').split(','), stages = (arg('only') || '0,25,50,75,100').split(',').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dep-')), b = await chromium.launch();
  for (const th of themes) {
    const ctx = await b.newContext({ viewport: { width: 820, height: 1300 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce', colorScheme: th === 'day' ? 'light' : 'dark' });
    await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript(t => { localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); }, th === 'day' ? 'light' : 'dark');
    await p.goto(pathToFileURL(path.join(ROOT, 'index.html')).href + '?bypass=websummit'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#hbt-chip,#hud-bar-house,#hb3d-cap,#hb3d-plotlabel span{display:none!important}' });   // no camera buttons or type chip: a still must not look tappable or give instructions
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(2000);
    for (const s of stages) {
      await p.evaluate(q => { state.saved = Math.round(depositTarget() * q / 100); updateUI(); }, s);
      // wait until the app's own tag reads the stage exactly, so the picture never says 99.8%
      const el = p.locator('#house-scene'), want = s === 0 ? 'YOUR PLOT' : s === 100 ? 'KEYS ARE YOURS' : s + '.0% OF DEPOSIT'; let last = '', hit = false;
      for (let i = 0; i < 90 && !hit; i++) { await p.waitForTimeout(500); last = (await el.innerText()).replace(/\s+/g, ' '); hit = last.includes(want); }
      if (!hit) throw new Error(th + ' ' + s + ': the tag never read "' + want + '" (' + last.slice(0, 90) + ')');
      // finished house: leave out the "KEYS ARE YOURS" tag, as the page says the date is the deposit, not the keys
      if (s === 100) await p.addStyleTag({ content: '#hb3d-rowlabel,#hb3d-lead,#hb3d-bpill{display:none!important}' });
      await p.waitForTimeout(1200);
      const png = path.join(tmp, th + s + '.png'), out = path.join(OUT, `house-${s}-${th}.webp`);
      await el.screenshot({ path: png });
      cp.execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");i=i.resize((720,round(i.height*720/i.width)),Image.LANCZOS);i.save(sys.argv[2],quality=62,method=6);print(i.size)', png, out], { stdio: 'inherit' });
      console.log(path.relative(ROOT, out), (fs.statSync(out).size / 1024).toFixed(0) + ' KB', last.slice(0, 90));
    }
    await ctx.close();
  }
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
