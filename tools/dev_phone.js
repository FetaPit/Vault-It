// Phone preview of the local build on the home Wi-Fi: builds the site, prints the address to open on the phone, then runs wrangler dev.
// Usage (laptop, Git Bash or any shell): npm run dev:phone        Stop with Ctrl+C.
// Why each flag: --ip 0.0.0.0 lets the phone reach the laptop; --local-upstream localhost stops wrangler using the first route
// (app.vault-it.co), which would redirect the phone to the live site; --local-protocol https makes the page a secure context, so
// sign-in crypto, the service worker and the install prompt work. The phone shows a certificate warning once: Advanced, Proceed.
// Nothing is deployed: this is wrangler's local dev server serving dist/.
const { execSync, spawn } = require('child_process');
const os = require('os');

const port = process.env.PORT || '8787';
const ROOT = require('path').join(__dirname, '..');
const git = (a) => { try { return execSync('git ' + a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } };
execSync('node tools/build_site.js', { stdio: 'inherit' });
// Which build is this? (owner, 30 Nov 2026: an old build was mistaken for the new one.) The same branch and short commit are written into
// dist/app/version.json and shown in the app under Settings, Help and app tour; "local build" there means a file opened from disk.
const served = { branch: git('rev-parse --abbrev-ref HEAD') || 'unknown', sha: git('rev-parse --short=7 HEAD') || 'unknown' };
const dirty = git('status --porcelain -- src index.html').split('\n').filter(Boolean);

const ips = [];
for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
  for (const a of addrs || []) {
    if (a.family !== 'IPv4' && a.family !== 4) continue;
    if (a.internal || a.address.startsWith('169.254.')) continue;          // loopback and link-local are no use to a phone
    if (/vethernet|virtualbox|vmware|docker|wsl|hyper-v/i.test(name)) continue;  // virtual adapters on Windows and Linux
    ips.push({ name, ip: a.address });
  }
}
console.log(`\nServing branch ${served.branch} at commit ${served.sha} (shown in the app: Settings, Help and app tour, "Build").`);
if (dirty.length) console.log(`WARNING: ${dirty.length} uncommitted change${dirty.length === 1 ? '' : 's'} in src/ or index.html are included in this build, so the phone shows work that is not in commit ${served.sha}:\n` + dirty.slice(0, 8).map((l) => '  ' + l).join('\n') + (dirty.length > 8 ? '\n  ...' : ''));
console.log('NOTE: this build is made once, now. Switching branch or committing while this runs keeps serving the build above until you stop (Ctrl+C) and run it again.');
console.log('\nOpen on the phone (same Wi-Fi):');
if (!ips.length) console.log('  no Wi-Fi address found: check the laptop is on the network');
for (const { name, ip } of ips) console.log(`  https://${ip}:${port}/            app        (${name})\n  https://${ip}:${port}/landing/    landing page`);
console.log('  Sample data without signing in: add ?bypass=websummit\n  Certificate warning: Advanced, then Proceed. If the phone cannot connect, allow Node.js on Private networks in Windows Firewall.\n');

// Run wrangler's own entry with this Node, so no shell is needed on Windows (shell: true with an argument list is deprecated)
const wrangler = require('path').join(__dirname, '..', 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const args = [wrangler, 'dev', '--ip', '0.0.0.0', '--port', port, '--local-upstream', 'localhost', '--local-protocol', 'https'];
// Warn (once per change) if the checked-out commit moves while the old build is still being served
let seenSha = served.sha, seenBr = served.branch;
const watchT = setInterval(() => { const now = git('rev-parse --short=7 HEAD'), br = git('rev-parse --abbrev-ref HEAD'); if (now && (now !== seenSha || br !== seenBr)) { console.log(`\nWARNING: the checkout is now ${br} at ${now}, but the phone still shows ${served.branch} at ${served.sha}. Stop (Ctrl+C) and run npm run dev:phone again to serve it.`); seenSha = now; seenBr = br; } }, 5000);
watchT.unref();
const child = spawn(process.execPath, args, { stdio: 'inherit' });
child.on('exit', code => process.exit(code || 0));
