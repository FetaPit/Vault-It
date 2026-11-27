// Ready-to-upload copies of the two PT Live Design pages for hosting on ptlive.design (owner, 27 Nov 2026):
//   cbcopy.ptlive.design/  = Chris Bowser's card (index.html + chrisbowser/ files)
//   ptlive.design/digital-business-card  = the virtual business card enquiry form (one file, logo inlined)
// Usage: node tools/export_ptlive.js [outDir]   (default dist/ptlive-export; also writes the two .zip files if `zip` is installed)
// Both pages are plain static files with relative paths, so any host works. The enquiry form posts to the Supabase function vcard-enquiry.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, 'dist', 'ptlive-export'));
const CARD = ['logo.png', 'ptlive.png', 'quill.png', 'logo-letters.png', 'logo-underline.png', 'chris-cutout.webp', 'chris-bowser.vcf', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon.ico', 'favicon-32.png', 'favicon-48.png'];
fs.rmSync(OUT, { recursive: true, force: true });
const card = path.join(OUT, 'cbcopy.ptlive.design'), form = path.join(OUT, 'ptlive.design', 'digital-business-card');
fs.mkdirSync(path.join(card, 'chrisbowser'), { recursive: true }); fs.mkdirSync(form, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'site/chrisbowser/index.html'), path.join(card, 'index.html'));
for (const f of CARD) fs.copyFileSync(path.join(ROOT, 'site/chrisbowser', f), path.join(card, 'chrisbowser', f));
fs.copyFileSync(path.join(ROOT, 'site/chrisbowser/sw.js'), path.join(card, 'sw.js'));   // the offline helper sits at the root of the card's address
fs.copyFileSync(path.join(ROOT, 'site/chrisbowser/favicon.ico'), path.join(card, 'favicon.ico'));   // and so does the tab icon browsers ask for by default
fs.copyFileSync(path.join(ROOT, 'site/digital-business-card/index.html'), path.join(form, 'index.html'));
const zips = [];
for (const [dir, name] of [[card, 'cbcopy.ptlive.design'], [path.join(OUT, 'ptlive.design'), 'ptlive.design-digital-business-card']]) {
  const z = path.join(OUT, name + '.zip');
  try { cp.execFileSync('zip', ['-qr', z, '.'], { cwd: dir }); zips.push(z); } catch (e) { /* zip not installed: the folders are enough */ }
}
console.log('exported to ' + OUT + (zips.length ? '\n' + zips.join('\n') : ''));
module.exports = { OUT };
