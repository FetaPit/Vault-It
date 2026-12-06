// Element shots of the built pages at 390 and 1100 px, Night and Daylight, plus the data-room PDF. Run: node trust-center/shots.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const DIST = path.join(__dirname, 'dist'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const theme of ['dark', 'light']) for (const w of [390, 1100]) for (const f of ['index', 'subprocessors']) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());   // offline-safe: fall back to system fonts for the check
    await pg.addInitScript((t) => { try { localStorage.setItem('vi-theme', t); } catch (e) {} }, theme);
    await pg.goto('file://' + path.join(DIST, f + '.html'));
    const sw = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw > 0) { bad++; console.log('SIDEWAYS SCROLL', f, theme, w, sw); }
    await pg.screenshot({ path: path.join(OUT, `${f}-${theme}-${w}.png`), fullPage: true });
    await ctx.close();
  }
  console.log(bad ? 'FAILURES ' + bad : 'no sideways scroll at 390 or 1100, Night and Daylight');
  await b.close();
})();
