// Owner, 30 Nov 2026: "make sure it doesn't happen again by putting in checks" (an old build was taken for the v0.96 one).
//   1. tools/build_site.js writes the commit, build time, branch and (when known) version name into version.json
//   2. Settings, Help and app tour shows "Build: <name> · <short commit> · <branch>" from the build's own version.json
//   3. a file opened from disk, or a build with no stamp, says "local build"
//   4. tools/dev_phone.js prints the branch and short commit, warns about uncommitted src/ or index.html changes, and warns that
//      switching branch keeps serving the old build until restarted
// Run: node tests/test_build_stamp.js
require('./lib/vi');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const APP = process.env.VI_APP || 'file:///home/user/Vault-It/index.html';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'vaultit-stamp-'));
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, WORKERS_CI_COMMIT_SHA: 'abcdef1234567890', WORKERS_CI_BRANCH: 'Pioneer_v3', VI_VERSION_NAME: 'v0.96', SITE_OUT: out }, stdio: ['ignore', 'ignore', 'inherit'] });
  const v = JSON.parse(fs.readFileSync(path.join(out, 'app', 'version.json'), 'utf8'));
  ok(v.sha === 'abcdef1234567890' && v.branch === 'Pioneer_v3' && v.name === 'v0.96' && !!v.built, 'version.json carries commit, branch, version name and build time (' + JSON.stringify(v) + ')');

  const b = await chromium.launch();
  const text = async (stamp) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('vi_declined_demo', 'true'); } catch (e) {} });
    if (stamp) await p.route(/version\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(stamp) }));
    await p.goto(APP); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const e = document.getElementById('set-build'); return e ? { t: e.textContent, d: e.dataset.build, ff: getComputedStyle(e).fontFamily, sw: document.documentElement.scrollWidth <= innerWidth } : null; });
    await ctx.close(); return r;
  };
  let r = await text({ sha: 'abcdef1234567890', branch: 'Pioneer_v3', name: 'v0.96' });
  ok(r && r.t === 'Build: v0.96 · abcdef1 · Pioneer_v3' && r.d === 'stamped', 'stamped build shows name, short commit and branch (' + (r && r.t) + ')');
  ok(r && /Share Tech Mono/i.test(r.ff) && r.sw, 'the line is Share Tech Mono and the page does not scroll sideways');
  r = await text({ sha: 'abcdef1234567890' });
  ok(r && r.t === 'Build: abcdef1', 'no name and no branch: just the short commit (' + (r && r.t) + ')');
  r = await text({ sha: 'unknown' }); ok(r && r.t === 'Build: local build', 'unknown commit says local build');
  r = await text(null); ok(r && r.t === 'Build: local build' && r.d === 'local', 'no version.json (local file build) says local build (' + (r && r.t) + ')');
  await b.close();

  const dp = fs.readFileSync(path.join(ROOT, 'tools', 'dev_phone.js'), 'utf8');
  ok(/Serving branch \$\{served\.branch\} at commit \$\{served\.sha\}/.test(dp), 'dev_phone prints the branch and short commit it is serving');
  ok(/status --porcelain -- src index\.html/.test(dp) && /WARNING: .*uncommitted/.test(dp), 'dev_phone warns about uncommitted changes in src/ or index.html');
  ok(/Switching branch or committing while this runs keeps serving the build above/.test(dp) && /setInterval/.test(dp), 'dev_phone says switching branch keeps the old build until restarted, and warns if the checkout moves');
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
