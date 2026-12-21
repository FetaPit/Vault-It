// Build the publishable site into dist/ — only the files a browser needs, never tests, docs, function code or notes.
//   dist/app      → https://app.vault-it.co   the app (index.html is self-contained) + the data-recovery page
//   dist/landing  → https://vault-it.co       the sign-up page (served at / and /sign-up) + its confirm / thanks / unsubscribe pages
//                                              + /privacy and /terms, built from the app's own notice text (tools/build_legal.js)
// Run: node tools/build_site.js            (Cloudflare Workers Builds: build command `npm run build:site`)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = process.env.SITE_OUT ? path.resolve(process.env.SITE_OUT) : path.join(ROOT, 'dist');

const SITE = {
  app:     [['index.html', 'index.html'], ['recover.html', 'recover.html'], ['sw.js', 'sw.js'], ['manifest.webmanifest', 'manifest.webmanifest'], ['logo.png', 'logo.png'], ['og-image.png', 'og-image.png'],
           ['img/icons/maskable-192.png', 'img/icons/maskable-192.png'], ['img/icons/maskable-512.png', 'img/icons/maskable-512.png'],   // maskable app icons for Android / Google Play (tools/build_maskable_icons.py)
           ['img/signin-house-bg-night.webp', 'img/signin-house-bg-night.webp'], ['img/signin-house-bg-day.webp', 'img/signin-house-bg-day.webp'],   // the sign-in house still (v0.9.2)
           ['img/founder.jpg', 'img/founder.jpg'],   // Meet the founder (12 Nov 2026): a copy of site/founder.jpg, served from the app's own address
           // the welcome's "Which home are you saving for?" clips (owner, 30 Nov 2026; made by tools/render_home_clips.js): six homes, Night and Daylight, WebM + MP4 + still
           ...['terraced', 'semi', 'detached', 'mansion', 'flat', 'apartment'].flatMap(t => ['night', 'day'].flatMap(th => ['webm', 'mp4', 'webp'].map(x => ['img/homes/' + t + '-' + th + '.' + x, 'img/homes/' + t + '-' + th + '.' + x]))),
           // supabase-js 2.50.0, the exact npm file (dist/umd/supabase.js, the hash the page pins), served from the app's own address since v0.96 so the
           // sign-in and the plan question never wait on another host; its MIT licence travels with it
           ['vendor/supabase-js-2.50.0.js', 'vendor/supabase-js-2.50.0.js'], ['vendor/supabase-js-2.50.0.LICENSE', 'vendor/supabase-js-2.50.0.LICENSE']],
  landing: [['landing.html', 'index.html'], ['landing.html', 'sign-up.html'], ['og-image.png', 'og-image.png'],
            ['site/brand-hero.js', 'brand-hero.js'], ['site/email/lockup.gif', 'email/lockup.gif'], ['site/step-1-numbers.jpg', 'img/step-1-numbers.jpg'], ['site/step-2-picture.jpg', 'img/step-2-picture.jpg'], ['site/step-3-house.jpg', 'img/step-3-house.jpg'], ['site/founder.jpg', 'img/founder.jpg'],
            ['site/sign-up/thanks.html', 'sign-up/thanks.html'],
            // trust page (DRAFT copy, docs/plans/TRUST_PAGE_V1_COPY.md), the plain page for AI crawlers, and the self-hosted Chakra Petch (OFL) the pages use
            ['site/llms.txt', 'llms.txt'],
            ['brand/fonts/chakra-petch/chakra-petch-300.woff2', 'fonts/chakra-petch-300.woff2'], ['brand/fonts/chakra-petch/chakra-petch-400.woff2', 'fonts/chakra-petch-400.woff2'],
            ['brand/fonts/chakra-petch/chakra-petch-700.woff2', 'fonts/chakra-petch-700.woff2'], ['brand/fonts/chakra-petch/chakra-petch-figures-700.woff2', 'fonts/chakra-petch-figures-700.woff2'], ['site/sign-up/confirm.html', 'sign-up/confirm.html'],
            ['site/sign-up/unsubscribe.html', 'sign-up/unsubscribe.html'], ['site/sign-up/style.css', 'sign-up/style.css'],
            // investor pitch for the Eligent Club event: vault-it.co/pitch-Eligent (and a lower-case alias)
            ['site/pitch-eligent/index.html', 'pitch-Eligent.html'], ['site/pitch-eligent/index.html', 'pitch-eligent.html'], ['site/pitch-eligent/presenter.html', 'pitch-Eligent-presenter.html'], ['site/pitch-eligent/presenter.html', 'pitch-eligent-presenter.html'],
            ['site/pitch-eligent/pitch/house-build.mp4', 'pitch/house-build.mp4'], ['site/pitch-eligent/pitch/house-still.jpg', 'pitch/house-still.jpg'],
            ['site/pitch-eligent/pitch/nw3d-live.js', 'pitch/nw3d-live.js'], ['site/pitch-eligent/pitch/live-nw.jpg', 'pitch/live-nw.jpg'], ['site/pitch-eligent/pitch/live-trk.jpg', 'pitch/live-trk.jpg'],
            ['site/pitch-eligent/pitch/logo-full.png', 'pitch/logo-full.png'], ['site/pitch-eligent/pitch/logo-mid.png', 'pitch/logo-mid.png'], ['site/pitch-eligent/pitch/founder.jpg', 'pitch/founder.jpg'],
            // the short follow-up deck answering an investor's four questions (owner, 8 Nov 2026): vault-it.co/pitch-Eligent-answers (and a lower-case alias)
            ['site/pitch-eligent/answers.html', 'pitch-Eligent-answers.html'], ['site/pitch-eligent/answers.html', 'pitch-eligent-answers.html'],
            // the eight-slide investor deck for Matt Black in the current brand, with its self-hosted fonts and a PDF copy (owner, 27 Nov 2026): vault-it.co/pitch-Matt (and a lower-case alias)
            ['site/pitch-eligent/matt.html', 'pitch-Matt.html'], ['site/pitch-eligent/matt.html', 'pitch-matt.html'],
            // deck v5 for investors (16 Dec 2026): vault-it.co/pitch-Matt-v5, its visuals and PDF; on a branch only until the owner reviews it
            ['site/pitch-eligent/pitch/lcfc-innovation-lab-logo.svg', 'pitch/lcfc-innovation-lab-logo.svg'], ['site/pitch-eligent/matt-v5.html', 'pitch-Matt-v5.html'], ['site/pitch-eligent/matt-v5.html', 'pitch-matt-v5.html'], ['site/pitch-eligent/v5-visuals/img/app-promise-night-1100.png', 'pitch/v5-visuals/img/app-promise-night-1100.png'], ['site/pitch-eligent/v5-visuals/img/app-promise-night-390.png', 'pitch/v5-visuals/img/app-promise-night-390.png'], ['site/pitch-eligent/pitch/Vault-It-investor-deck-Dec-2026-v5.pdf', 'pitch/Vault-It-investor-deck-Dec-2026-v5.pdf'],
            // the Vault-It Alternate deck: the pre-seed story in sixteen short slides, with a PDF copy (owner, 2 Dec 2026): vault-it.co/pitch-Alternate (and a lower-case alias)
            ['site/pitch-eligent/alternate.html', 'pitch-Alternate.html'], ['site/pitch-eligent/alternate.html', 'pitch-alternate.html'], ['site/pitch-eligent/pitch/Vault-It-alternate-deck-Dec-2026.pdf', 'pitch/Vault-It-alternate-deck-Dec-2026.pdf'],
            ['site/pitch-eligent/pitch/fonts/chakra-petch-400.woff2', 'pitch/fonts/chakra-petch-400.woff2'], ['site/pitch-eligent/pitch/fonts/chakra-petch-700.woff2', 'pitch/fonts/chakra-petch-700.woff2'], ['site/pitch-eligent/pitch/fonts/chakra-petch-figures-700.woff2', 'pitch/fonts/chakra-petch-figures-700.woff2'],
            ['site/pitch-eligent/pitch/house-poster.jpg', 'pitch/house-poster.jpg'], ['site/pitch-eligent/pitch/clip-app.mp4', 'pitch/clip-app.mp4'], ['site/pitch-eligent/pitch/clip-app.jpg', 'pitch/clip-app.jpg'], ['site/pitch-eligent/pitch/sam-persona.svg', 'pitch/sam-persona.svg'], ['site/pitch-eligent/pitch/Vault-It-investor-deck-Nov-2026.pdf', 'pitch/Vault-It-investor-deck-Nov-2026.pdf'],
            // digital business card behind the printed card's QR code and NFC chip: vault-it.co/pete
            ['site/pete/index.html', 'pete.html'], ['site/pete/ptlive.png', 'pete/ptlive.png'], ['site/pete/house-corner.mp4', 'pete/house-corner.mp4'], ['site/pete/house-corner.jpg', 'pete/house-corner.jpg'], ['site/pete/pete-thickett-vault-it.vcf', 'pete/pete-thickett-vault-it.vcf'],
            // the card as a home-screen app: manifest, icons and the offline helper (served at /pete-sw.js so it can look after /pete)
            ['site/pete/manifest.webmanifest', 'pete/manifest.webmanifest'], ['site/pete/icon-192.png', 'pete/icon-192.png'], ['site/pete/icon-512.png', 'pete/icon-512.png'], ['site/pete/sw.js', 'pete-sw.js']],
};
// the 3D model library (v0.9.1, E30): only what the app reads, same address as the app, so no outside host
const MODELS = ['catalog.json', 'CREDITS.md'];
const ROBOTS = { app: 'User-agent: *\nDisallow: /\n',
  // AI crawlers named so a later blanket rule cannot shut them out by accident (docs/SEO_GEO_STRATEGY.md, section 3)
  landing: 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: https://vault-it.co/sitemap.xml\n' };
// the public pages worth indexing on vault-it.co (the pitch decks, the card and the sign-up follow-on pages are left out)
const SITEMAP = ['/', '/privacy', '/terms', '/delete-account']; // '/trust' joins once the owner approves the DRAFT copy (owner, 1 Dec 2026: hold it back)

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
  if (site === 'landing') {   // vault-it.co/privacy and /terms: the app's own Privacy notice and Beta terms as public pages (tools/build_legal.js)
    const pages = require('./build_legal').legalPages(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
    for (const [f, html] of Object.entries(pages)) fs.writeFileSync(path.join(dir, f), html);
  }
  fs.writeFileSync(path.join(dir, 'robots.txt'), ROBOTS[site]);
  if (site === 'landing') fs.writeFileSync(path.join(dir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + SITEMAP.map((u) => '  <url><loc>https://vault-it.co' + u + '</loc></url>\n').join('') + '</urlset>\n');
  fs.writeFileSync(path.join(dir, '404.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · Vault-It</title><body style="margin:0;background:#04090f;color:#9bb0bd;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center"><div><div style="font-size:2rem;color:#44c0b9;margin-bottom:8px">404</div>That page does not exist. <a style="color:#44c0b9" href="/">Back to Vault-It</a></div>');
}
function gitOut(args) { try { return cp.execSync('git ' + args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } }
// version.json: the commit, when it was built, and (when known) the branch and a version name (VI_VERSION_NAME, else the nearest tag), shown in Settings
const stamp = { sha: sha(), built: new Date().toISOString() };
const branch = process.env.WORKERS_CI_BRANCH || gitOut('rev-parse --abbrev-ref HEAD'); if (branch && branch !== 'HEAD') stamp.branch = branch;
const vfile = (() => { try { return fs.readFileSync(path.join(__dirname, '..', 'VERSION'), 'utf8').trim(); } catch (e) { return ''; } })();   // VERSION file (docs/VERSIONING.md), e.g. v0.96
const vname = process.env.VI_VERSION_NAME || vfile || gitOut('describe --tags --abbrev=0'); if (vname) stamp.name = vname;
fs.writeFileSync(path.join(OUT, 'app', 'version.json'), JSON.stringify(stamp) + '\n');
// the service worker's cache is named after the commit, so a release never serves a stale shell
const swPath = path.join(OUT, 'app', 'sw.js'); fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace('__SW_VERSION__', sha().slice(0, 12)));
const list = (d) => fs.readdirSync(path.join(OUT, d), { recursive: true }).map(String).filter((f) => !/^models[\\/](glb|thumb)[\\/]/.test(f)).sort().join(', ');
console.log('dist/app:     ' + list('app') + '\ndist/landing: ' + list('landing'));
