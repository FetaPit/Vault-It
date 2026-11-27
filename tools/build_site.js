// Build the publishable site into dist/ — only the files a browser needs, never tests, docs, function code or notes.
//   dist/app      → https://app.vault-it.co   the app (index.html is self-contained) + the data-recovery page
//   dist/ptlive   → https://ptlive.design    PT Live Design: placeholder home, Chris Bowser's card at /chrisbowsercopy (built from site/chrisbowser, see ptliveCard), /digital-business-card slot
//   dist/landing  → https://vault-it.co       the sign-up page (served at / and /sign-up) + its confirm / thanks / unsubscribe pages
//                                              + /privacy and /terms, built from the app's own notice text (tools/build_legal.js)
// Run: node tools/build_site.js            (Cloudflare Workers Builds: build command `npm run build:site`)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = process.env.SITE_OUT ? path.resolve(process.env.SITE_OUT) : path.join(ROOT, 'dist');

const SITE = {
  app:     [['index.html', 'index.html'], ['recover.html', 'recover.html'], ['sw.js', 'sw.js'], ['manifest.webmanifest', 'manifest.webmanifest'], ['logo.png', 'logo.png'], ['og-image.png', 'og-image.png'],
           ['img/signin-house-bg-night.webp', 'img/signin-house-bg-night.webp'], ['img/signin-house-bg-day.webp', 'img/signin-house-bg-day.webp'],   // the sign-in house still (v0.9.2)
           ['img/founder.jpg', 'img/founder.jpg']],   // Meet the founder (12 Nov 2026): a copy of site/founder.jpg, served from the app's own address
  landing: [['landing.html', 'index.html'], ['landing.html', 'sign-up.html'], ['og-image.png', 'og-image.png'],
            ['site/brand-hero.js', 'brand-hero.js'], ['site/email/lockup.gif', 'email/lockup.gif'], ['site/step-1-numbers.jpg', 'img/step-1-numbers.jpg'], ['site/step-2-picture.jpg', 'img/step-2-picture.jpg'], ['site/step-3-house.jpg', 'img/step-3-house.jpg'], ['site/founder.jpg', 'img/founder.jpg'],
            ['site/sign-up/thanks.html', 'sign-up/thanks.html'], ['site/sign-up/confirm.html', 'sign-up/confirm.html'],
            ['site/sign-up/unsubscribe.html', 'sign-up/unsubscribe.html'], ['site/sign-up/style.css', 'sign-up/style.css'],
            // investor pitch for the Eligent Club event: vault-it.co/pitch-Eligent (and a lower-case alias)
            ['site/pitch-eligent/index.html', 'pitch-Eligent.html'], ['site/pitch-eligent/index.html', 'pitch-eligent.html'], ['site/pitch-eligent/presenter.html', 'pitch-Eligent-presenter.html'], ['site/pitch-eligent/presenter.html', 'pitch-eligent-presenter.html'],
            ['site/pitch-eligent/pitch/house-build.mp4', 'pitch/house-build.mp4'], ['site/pitch-eligent/pitch/house-still.jpg', 'pitch/house-still.jpg'],
            ['site/pitch-eligent/pitch/nw3d-live.js', 'pitch/nw3d-live.js'], ['site/pitch-eligent/pitch/live-nw.jpg', 'pitch/live-nw.jpg'], ['site/pitch-eligent/pitch/live-trk.jpg', 'pitch/live-trk.jpg'],
            ['site/pitch-eligent/pitch/logo-full.png', 'pitch/logo-full.png'], ['site/pitch-eligent/pitch/logo-mid.png', 'pitch/logo-mid.png'],
            // the short follow-up deck answering an investor's four questions (owner, 8 Nov 2026): vault-it.co/pitch-Eligent-answers (and a lower-case alias)
            ['site/pitch-eligent/answers.html', 'pitch-Eligent-answers.html'], ['site/pitch-eligent/answers.html', 'pitch-eligent-answers.html'],
            // digital business card behind the printed card's QR code and NFC chip: vault-it.co/pete
            ['site/pete/index.html', 'pete.html'], ['site/pete/ptlive.png', 'pete/ptlive.png'], ['site/pete/house-corner.mp4', 'pete/house-corner.mp4'], ['site/pete/house-corner.jpg', 'pete/house-corner.jpg'], ['site/pete/pete-thickett-vault-it.vcf', 'pete/pete-thickett-vault-it.vcf'],
            // the card as a home-screen app: manifest, icons and the offline helper (served at /pete-sw.js so it can look after /pete)
            ['site/pete/manifest.webmanifest', 'pete/manifest.webmanifest'], ['site/pete/icon-192.png', 'pete/icon-192.png'], ['site/pete/icon-512.png', 'pete/icon-512.png'], ['site/pete/sw.js', 'pete-sw.js'],
            // a friend's digital business card on the Vault-It domain (owner, 26 Nov 2026): vault-it.co/chrisbowser
            ['site/chrisbowser/index.html', 'chrisbowser.html'], ['site/chrisbowser/logo.png', 'chrisbowser/logo.png'], ['site/chrisbowser/ptlive.png', 'chrisbowser/ptlive.png'], ['site/chrisbowser/quill.png', 'chrisbowser/quill.png'], ['site/chrisbowser/logo-letters.png', 'chrisbowser/logo-letters.png'], ['site/chrisbowser/logo-underline.png', 'chrisbowser/logo-underline.png'], ['site/chrisbowser/chris-cutout.webp', 'chrisbowser/chris-cutout.webp'], ['site/chrisbowser/chris-bowser.vcf', 'chrisbowser/chris-bowser.vcf']],
  // PT Live Design (27 Nov 2026): the card's own files are copied under /chrisbowsercopy/; its page is derived below (ptliveCard)
  ptlive:  [['site/ptlive/index.html', 'index.html'], ['site/brand-hero.js', 'brand-hero.js'],   // the Vault-It tile runs the very same 3D engine file as vault-it.co
            ['site/ptlive/fonts/oxanium-latin-200-normal.woff2', 'fonts/oxanium-latin-200-normal.woff2'], ['site/ptlive/fonts/oxanium-latin-300-normal.woff2', 'fonts/oxanium-latin-300-normal.woff2'], ['site/ptlive/fonts/oxanium-latin-400-normal.woff2', 'fonts/oxanium-latin-400-normal.woff2'], ['site/ptlive/fonts/OFL-Oxanium.txt', 'fonts/OFL-Oxanium.txt'],
            ['brand/fonts/chakra-petch/chakra-petch-700.woff2', 'fonts/chakra-petch-700.woff2'], ['brand/fonts/chakra-petch/OFL.txt', 'fonts/OFL-Chakra-Petch.txt'],   // the Vault-It tile's brand fonts (docs/BRAND_QUICKREF.md)
            ['site/ptlive/fonts/syne-latin-800-normal.woff2', 'fonts/syne-latin-800-normal.woff2'], ['site/ptlive/fonts/dm-sans-latin-400-normal.woff2', 'fonts/dm-sans-latin-400-normal.woff2'], ['site/ptlive/fonts/share-tech-mono-latin-400-normal.woff2', 'fonts/share-tech-mono-latin-400-normal.woff2'],
            ['site/ptlive/fonts/OFL-Syne.txt', 'fonts/OFL-Syne.txt'], ['site/ptlive/fonts/OFL-DM-Sans.txt', 'fonts/OFL-DM-Sans.txt'], ['site/ptlive/fonts/OFL-Share-Tech-Mono.txt', 'fonts/OFL-Share-Tech-Mono.txt'], ['site/ptlive/digital-business-card.html', 'digital-business-card.html'],
            ['site/chrisbowser/logo.png', 'chrisbowsercopy/logo.png'], ['site/chrisbowser/ptlive.png', 'chrisbowsercopy/ptlive.png'], ['site/chrisbowser/quill.png', 'chrisbowsercopy/quill.png'],
            ['site/chrisbowser/logo-letters.png', 'chrisbowsercopy/logo-letters.png'], ['site/chrisbowser/logo-underline.png', 'chrisbowsercopy/logo-underline.png'],
            ['site/chrisbowser/chris-cutout.webp', 'chrisbowsercopy/chris-cutout.webp'], ['site/chrisbowser/chris-bowser.vcf', 'chrisbowsercopy/chris-bowser.vcf']],
};
// the same card for ptlive.design: one source (site/chrisbowser/index.html), substituted at build time so the two cannot drift.
// Its files move to the absolute /chrisbowsercopy/ folder, and the printed address and QR code say https://ptlive.design/chrisbowsercopy.
// The QR path comes from tools/make_card_qr.py (which also checks it decodes); tests/test_ptlive_site.js decodes it again.
const PTLIVE_CARD_URL = 'https://ptlive.design/chrisbowsercopy';
function ptliveCard(html) {
  const qr = fs.readFileSync(path.join(ROOT, 'site/chrisbowser/qr-ptlive.path'), 'utf8').trim();
  let n = 0; const sub = (re, to) => { html = html.replace(re, (...a) => { n++; return typeof to === 'function' ? to(...a) : to.replace(/\$(\d)/g, (_, i) => a[+i]); }); };
  sub(/(?<![\w.@\/-])chrisbowser\//g, '/chrisbowsercopy/');                                       // asset paths: src, href, url(), script strings
  sub(/(class="pc-qr"[^>]*aria-label=")QR code for vault-it\.co\/chrisbowser(")/, '$1QR code for ptlive.design/chrisbowsercopy$2');
  sub(/(class="pc-qr"[\s\S]*?<path d=")[^"]*(")/, (m, a, b) => a + qr + b);
  sub(/vault-it\.co\/chrisbowser(?![\w])/g, 'ptlive.design/chrisbowsercopy');                        // the printed address under the QR
  if (/vault-it\.co/.test(html.replace(/https:\/\/ptlive\.design/g, ''))) throw new Error('build_site: the ptlive card still mentions vault-it.co');
  return html;
}
// the 3D model library (v0.9.1, E30): only what the app reads, same address as the app, so no outside host
const MODELS = ['catalog.json', 'CREDITS.md'];
const ROBOTS = { app: 'User-agent: *\nDisallow: /\n', landing: 'User-agent: *\nAllow: /\n', ptlive: 'User-agent: *\nAllow: /\n' };

function sha() {
  if (process.env.WORKERS_CI_COMMIT_SHA) return process.env.WORKERS_CI_COMMIT_SHA;
  try { return cp.execSync('git rev-parse HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return 'unknown'; }
}

// index.html is built from src/app and committed; ship only that committed, tested file, and stop if it is out of date
if (require('./build_app').check().problems.length) { console.error('build_site: index.html does not match src/app (docs/APP_SOURCE.md)'); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
for (const [site, files] of Object.entries(SITE)) {
  const dir = path.join(OUT, site); fs.mkdirSync(dir, { recursive: true });
  for (const [from, to] of files) {
    const src = path.join(ROOT, from);
    if (!fs.existsSync(src)) { console.error('build_site: missing ' + from); process.exit(1); }
    fs.mkdirSync(path.dirname(path.join(dir, to)), { recursive: true });
    fs.copyFileSync(src, path.join(dir, to));
  }
  if (site === 'app') {
    const md = path.join(ROOT, 'models'); fs.mkdirSync(path.join(dir, 'models'), { recursive: true });
    for (const f of MODELS) fs.copyFileSync(path.join(md, f), path.join(dir, 'models', f));
    for (const sub of ['glb', 'thumb']) fs.cpSync(path.join(md, sub), path.join(dir, 'models', sub), { recursive: true });
  }
  if (site === 'ptlive') {   // the Vault-It tile takes its tokens and tagline neon straight from brand/ (never retyped), scoped to the tile
    const tok = fs.readFileSync(path.join(ROOT, 'brand/vault-it-tokens.css'), 'utf8').match(/:root,\[data-theme="dark"\]\{[\s\S]*?\n\}/);
    if (!tok) { console.error('build_site: brand token block not found'); process.exit(1); }
    const neon = fs.readFileSync(path.join(ROOT, 'brand/vault-it-tagline-neon.css'), 'utf8');
    const ix = path.join(dir, 'index.html'), html = fs.readFileSync(ix, 'utf8');
    if (!html.includes('/*VI_TOKENS*/') || !html.includes('/*VI_NEON*/')) { console.error('build_site: site/ptlive/index.html lost its brand markers'); process.exit(1); }
    fs.writeFileSync(ix, html.replace('/*VI_TOKENS*/', () => tok[0].replace(':root,[data-theme="dark"]', '#vi-tile')).replace('/*VI_NEON*/', () => neon));
  }
  if (site === 'ptlive') fs.writeFileSync(path.join(dir, 'chrisbowsercopy.html'), ptliveCard(fs.readFileSync(path.join(ROOT, 'site/chrisbowser/index.html'), 'utf8')));
  if (site === 'landing') {   // vault-it.co/privacy and /terms: the app's own Privacy notice and Beta terms as public pages (tools/build_legal.js)
    const pages = require('./build_legal').legalPages(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
    for (const [f, html] of Object.entries(pages)) fs.writeFileSync(path.join(dir, f), html);
  }
  fs.writeFileSync(path.join(dir, 'robots.txt'), ROBOTS[site]);
  fs.writeFileSync(path.join(dir, '404.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · ' + (site === 'ptlive' ? 'PT Live Design' : 'Vault-It') + '</title><body style="margin:0;background:#04090f;color:#9bb0bd;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center"><div><div style="font-size:2rem;color:#44c0b9;margin-bottom:8px">404</div>That page does not exist. <a style="color:#44c0b9" href="/">Back to ' + (site === 'ptlive' ? 'PT Live Design' : 'Vault-It') + '</a></div>');
}
fs.writeFileSync(path.join(OUT, 'app', 'version.json'), JSON.stringify({ sha: sha(), built: new Date().toISOString() }) + '\n');
// the service worker's cache is named after the commit, so a release never serves a stale shell
const swPath = path.join(OUT, 'app', 'sw.js'); fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace('__SW_VERSION__', sha().slice(0, 12)));
const list = (d) => fs.readdirSync(path.join(OUT, d), { recursive: true }).map(String).filter((f) => !/^models[\\/](glb|thumb)[\\/]/.test(f)).sort().join(', ');
console.log('dist/app:     ' + list('app') + '\ndist/landing: ' + list('landing'));
