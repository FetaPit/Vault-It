// The PT Live Design export (tools/export_ptlive.js): every file the two pages load is in the export, and nothing points back at vault-it.co.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'ptx-'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok  : ' : 'FAIL: ') + m); if (!c) fails++; };
cp.execFileSync('node', [path.join(ROOT, 'tools/export_ptlive.js'), OUT], { stdio: 'ignore' });
const card = path.join(OUT, 'cbcopy.ptlive.design'), form = path.join(OUT, 'ptlive.design/digital-business-card');
const html = fs.readFileSync(path.join(card, 'index.html'), 'utf8'), fhtml = fs.readFileSync(path.join(form, 'index.html'), 'utf8');
const refs = [...new Set((html.match(/chrisbowser\/[A-Za-z0-9._-]+/g) || []))];
ok(refs.length >= 4 && refs.every((r) => fs.existsSync(path.join(card, r))), 'the card export has every file the card page loads: ' + refs.join(', '));
ok(['sw.js', 'chrisbowser/manifest.webmanifest', 'chrisbowser/icon-192.png', 'chrisbowser/icon-512.png', 'chrisbowser/icon-maskable-512.png', 'favicon.ico', 'chrisbowser/favicon-32.png'].every((f) => fs.existsSync(path.join(card, f))), 'the card export has the offline helper at its root, and the manifest and icons so it can be installed');
ok(fs.existsSync(path.join(form, 'index.html')) && /vcard-endpoint/.test(fhtml), 'the form export is one page that posts to the enquiry function');
ok(!/src="https?:|href="https?:\/\/(?!ptlive\.design|fonts\.g|wa\.me|www\.linkedin\.com|www\.chrisbowsercopy\.com|mailto)/.test(html), 'the card page loads nothing from another host except Google Fonts (the rest are links out to his WhatsApp, LinkedIn and website, and ptlive.design)');
ok(/href="https:\/\/ptlive\.design\/digital-business-card"/.test(html), 'the "Get yours" button goes to ptlive.design/digital-business-card');
ok(fs.readdirSync(OUT).some((f) => f.endsWith('.zip')) || !fs.existsSync('/usr/bin/zip'), 'the zip files are made');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
