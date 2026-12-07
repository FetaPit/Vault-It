// Pitch decks (matt.html, alternate.html): the Present button (one slide at a time, full screen) and, on Matt's slide 3, the automatic switch to
// the Australian figures after 6 seconds on screen (not under reduced motion; the UK flag is the way back).
require('./lib/vi');
const { chromium } = require('playwright');
const path = require('path'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const URL_ = (n) => pathToFileURL(path.join(__dirname, '..', 'site/pitch-eligent', n + '.html')).href;
(async () => {
  const b = await chromium.launch();
  const open = async (n, w, h, extra) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(extra || {}) });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await p.goto(URL_(n), { waitUntil: 'load' }); await p.waitForTimeout(300); return p;
  };
  const region = (p) => p.evaluate(() => document.getElementById('scale').getAttribute('data-region'));
  const cur = (p) => p.evaluate(() => { const f = [...document.querySelectorAll('.frame:not(.pa)')], n = f.findIndex((x) => x.classList.contains('pcur')); return n; });
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

  // slide 3: auto switch
  let p = await open('matt', 1280, 800);
  await p.locator('#scale').scrollIntoViewIfNeeded(); await p.waitForTimeout(3000);
  ok((await region(p)) === 'uk', 'slide 3 still shows the UK figures at 3 s');
  await p.waitForTimeout(3600);
  ok((await region(p)) === 'au', 'slide 3 switches to the Australian figures after 6 s on screen');
  ok(await p.locator('#scale .cols.au').first().isVisible(), 'the Australian blocks are visible');
  await p.locator('#scale .flag[data-r="uk"]').click();
  ok((await region(p)) === 'uk', 'the UK flag brings the UK view back');
  await p.waitForTimeout(6600);
  ok((await region(p)) === 'uk', 'after a manual choice it does not switch again');
  await p.context().close();

  // not started while slide 3 is off screen
  p = await open('matt', 1280, 800); await p.waitForTimeout(6800);
  ok((await region(p)) === 'uk', 'no switch while slide 3 is not on screen');
  await p.context().close();

  // reduced motion
  p = await open('matt', 1280, 800, { reducedMotion: 'reduce' });
  await p.locator('#scale').scrollIntoViewIfNeeded(); await p.waitForTimeout(7000);
  ok((await region(p)) === 'uk', 'reduced motion: no automatic switch');
  await p.context().close();

  // Present, both decks, both sizes
  for (const n of ['matt', 'alternate']) for (const [w, h] of [[1100, 700], [390, 800]]) {
    p = await open(n, w, h); const tag = n + ' ' + w + 'px: ';
    const total = await p.locator('.frame:not(.pa)').count();
    ok(await p.locator('#present').isVisible(), tag + 'Present button is in the header');
    const bx = await p.locator('#present').boundingBox(); ok(bx && bx.x + bx.width <= w && bx.x >= 0 && bx.height >= 40, tag + 'button fits and is tap sized');
    await p.locator('#present').click(); await p.waitForTimeout(200);
    ok((await cur(p)) === 0 && (await p.locator('.frame.pcur:visible').count()) === 1, tag + 'opens on one slide');
    ok(await noSide(p), tag + 'no sideways scroll in present mode');
    await p.keyboard.press('ArrowRight'); ok((await cur(p)) === 1, tag + 'arrow right = next');
    await p.keyboard.press('ArrowLeft'); ok((await cur(p)) === 0, tag + 'arrow left = previous');
    await p.locator('#pnext').click(); ok((await cur(p)) === 1, tag + 'Next button');
    await p.locator('#pprev').click(); ok((await cur(p)) === 0, tag + 'Back button');
    await p.keyboard.press('End'); ok((await cur(p)) === total - 1, tag + 'End goes to the last slide');
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    ok(!(await p.evaluate(() => document.body.classList.contains('pm'))) && (await p.locator('.frame:visible').count()) >= total, tag + 'Esc exits and the page is back');
    await p.locator('#present').click(); await p.locator('#pclose').click();
    ok(!(await p.evaluate(() => document.body.classList.contains('pm'))), tag + 'Close button exits');
    ok(await noSide(p), tag + 'no sideways scroll after exit');
    ok(p.errs.length === 0, tag + 'no script errors ' + p.errs.join(';'));
    await p.context().close();
  }

  // click / tap and swipe on desktop-size present mode
  p = await open('matt', 1100, 700); await p.locator('#present').click();
  await p.mouse.click(1000, 300); await p.waitForTimeout(100); ok((await cur(p)) === 1, 'click on the right of the slide = next');
  await p.mouse.click(60, 300); await p.waitForTimeout(100); ok((await cur(p)) === 0, 'click on the left of the slide = previous');
  await p.mouse.move(800, 300); await p.mouse.down(); await p.mouse.move(300, 310); await p.mouse.up(); await p.waitForTimeout(100);
  ok((await cur(p)) === 1, 'swipe left = next');
  await p.context().close();

  // present mode on slide 3 starts the 6 s timer too
  p = await open('matt', 1100, 700); await p.locator('#present').click();
  for (let k = 0; k < 2; k++) await p.keyboard.press('ArrowRight');
  ok((await p.evaluate(() => document.querySelector('.frame.pcur > section').id)) === 'scale', 'third slide is the problem slide');
  await p.waitForTimeout(6800); ok((await region(p)) === 'au', 'in present mode slide 3 also switches after 6 s');
  await p.context().close();

  for (const n of ['matt', 'alternate']) { const h = require('fs').readFileSync(path.join(__dirname, '..', 'site/pitch-eligent', n + '.html'), 'utf8'); ok(/name="robots" content="noindex/.test(h), n + ' stays noindex'); ok(!/—/.test(h.match(/<script id="present-js">[\s\S]*?<\/script>/)[0]), n + ' present code has no em dashes'); }
  await b.close(); if (fails) { console.log('FAILURES ' + fails); process.exit(1); }
})().catch((e) => { console.log('FAIL: crashed', e); process.exit(1); });
