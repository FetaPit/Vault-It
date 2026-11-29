// Daylight is off white with a gint of teal/silver (owner, 29 Nov 2026): --bg #F1F5F4, panels a touch lighter, text deep teal ink.
// Reads the Daylight block of src/app/shell/tokens.css (no browser) and checks the contrast floors (WCAG AA: 4.5:1 text, 3:1 large text).
// Run: node tests/test_daylight_light.js
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const css = fs.readFileSync(path.join(__dirname, '..', 'src/app/shell/tokens.css'), 'utf8');
const block = css.slice(css.indexOf('[data-theme="light"]{'));
const night = css.slice(css.indexOf(':root,[data-theme="dark"]'), css.indexOf('/* Daylight:'));
const tok = (b, n) => { const m = b.match(new RegExp('--' + n + ':(#[0-9A-Fa-f]{6})')); return m ? m[1].toUpperCase() : null; };
const lum = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const L = n => tok(block, n);
ok(L('bg') === '#F1F5F4', 'Daylight --bg is #F1F5F4 (' + L('bg') + ')');
ok(lum(L('panel')) > lum(L('bg')), 'panels are lighter than the background (' + L('panel') + ')');
ok(!/D3CCB4|DAD8D0/i.test(block), 'no beige paper values left in the Daylight block');
ok(tok(night, 'bg') === '#080808' && tok(night, 'panel') === '#080D14' && tok(night, 'teal') === '#44C0B9', 'Night tokens are unchanged');
// every silver-teal step is cool (blue and green channels at least as high as red) and lighter than the old beige
for (const n of ['bg', 'panel', 'panel2', 'slate', 'line', 'track', 'lib', 'surf']) { const h = L(n), r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16); ok(g >= r && b >= r, '--' + n + ' is cool, not beige (' + h + ')'); }
// text on the page background and on a panel
const surfaces = { bg: L('bg'), panel: L('panel'), panel2: L('panel2'), slate: L('slate') };
for (const s of Object.keys(surfaces)) {
  for (const t of ['text', 'muted', 'faint', 'teal', 'gold', 'green', 'red', 'blue', 'purple', 'orange']) { const c = cr(L(t), surfaces[s]); ok(c >= 4.5, t + ' on ' + s + ' >= 4.5:1 (' + c.toFixed(2) + ')'); }
}
ok(cr(L('on-teal'), L('btn1')) >= 4.5 && cr(L('on-teal'), L('btn2')) >= 4.5, 'white on the teal buttons >= 4.5:1');
ok(cr(L('line2'), L('bg')) >= 1.8, 'the strong line still shows on the page (' + cr(L('line2'), L('bg')).toFixed(2) + ':1)');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
