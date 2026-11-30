// Version tag (docs/VERSIONING.md): VERSION is the one source; the app footer and the landing footer both show it, small.
// Run: node tests/test_version.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const v = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
ok(/^v0\.\d{2}$/.test(v), 'VERSION is one tag like v0.96 (' + v + ')');
const app = fs.readFileSync(path.join(ROOT, 'src/app/shell/footer.html'), 'utf8');
const m = app.match(/<span class="footer-version">([^<]*)<\/span>/);
ok(m && m[1].trim() === v, 'app footer shows ' + v);
ok(!/footer-version\{display:none\}/.test(fs.readFileSync(path.join(ROOT, 'src/app/shell/head-meta.html'), 'utf8')), 'app footer version is not hidden');
const land = fs.readFileSync(path.join(ROOT, 'landing.html'), 'utf8');
const lf = land.slice(land.indexOf('<footer>'), land.indexOf('</footer>'));
const lm = lf.match(/<span class="ver">([^<]*)<\/span>/);
ok(lm && lm[1].trim() === v, 'landing footer shows ' + v);
ok(lf.includes('Not regulated by the FCA. Not financial advice.'), 'FCA line still in the landing footer');
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok(idx.includes('<span class="footer-version">' + v + '</span>'), 'built index.html carries the version');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
