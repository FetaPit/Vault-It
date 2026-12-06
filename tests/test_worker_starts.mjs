// The Worker must start in the real Workers runtime (workerd), not only bundle.
// 29 Nov 2026: v0.96 exported the security.txt text (a string) from worker/index.mjs. Node imports it fine and
// `wrangler deploy --dry-run` bundles it fine, but workerd treats every named export as an entry point and refused to
// start ("Incorrect type for map entry 'SECURITY_TXT'"), so `npm run dev:phone` crashed and a deploy would have too.
//   1. every named export of worker/index.mjs is a function or a plain object (what workerd accepts)
//   2. `wrangler dev` starts the Worker locally and it answers /.well-known/security.txt and the app's index page
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// 1. export types
const mod = await import(path.join(ROOT, 'worker/index.mjs'));
for (const [k, v] of Object.entries(mod)) {
  const fine = typeof v === 'function' || (v !== null && typeof v === 'object' && !Array.isArray(v));
  ok(fine, `worker export ${k} is a function or object, as workerd needs (it is ${Array.isArray(v) ? 'an array' : typeof v})`);
}

// 2. start it in workerd
const wrangler = path.join(ROOT, 'node_modules/.bin/wrangler');
if (!fs.existsSync(wrangler)) {
  ok(false, 'wrangler is installed (npm ci) so the Worker can be started in workerd');
} else {
  execFileSync(process.execPath, [path.join(ROOT, 'tools/build_site.js')], { cwd: ROOT, stdio: 'ignore' });
  const port = await new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
  // --local-upstream as in tools/dev_phone.js: without it wrangler poses as app.vault-it.co and the Worker redirects to https
  const child = spawn(wrangler, ['dev', '--port', String(port), '--ip', '127.0.0.1', '--local-upstream', 'localhost', '--log-level', 'info'], {
    cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1', NO_COLOR: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
  });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  const stop = () => { try { process.kill(-child.pid, 'SIGTERM'); } catch {} };
  const state = await new Promise((res) => {
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (/Ready on/i.test(out)) { clearInterval(iv); res('ready'); }
      else if (/Uncaught|failed to start|\[ERROR\]/i.test(out)) { clearInterval(iv); res('error'); }
      else if (child.exitCode !== null) { clearInterval(iv); res('exited'); }
      else if (Date.now() - t0 > 90000) { clearInterval(iv); res('timeout'); }
    }, 250);
  });
  const errLine = state === 'ready' ? '' : (out.match(/^.*Uncaught.*$/im) || out.match(/^.*(failed to start|ERROR).*$/im) || [''])[0].replace(/\x1b\[[0-9;]*m/g, '').trim().slice(0, 240);
  ok(state === 'ready', `wrangler dev starts the Worker in workerd (got: ${state}${errLine ? ' — ' + errLine : ''})`);
  if (state === 'ready') {
    // workerd can print Ready and then fail the first request if the script did not load, so ask it for real pages
    let st = null, body = '';
    for (let i = 0; i < 20 && st !== 200; i++) {
      try { const r = await fetch(`http://127.0.0.1:${port}/.well-known/security.txt`, { redirect: 'manual' }); st = r.status; body = await r.text(); } catch {}
      if (st !== 200) await new Promise((r) => setTimeout(r, 500));
    }
    ok(st === 200 && /^Contact: mailto:hello@vault-it\.co$/m.test(body), `the running Worker serves /.well-known/security.txt (status ${st})`);
    let ist = null;
    try { ist = (await fetch(`http://127.0.0.1:${port}/`, { redirect: 'manual' })).status; } catch {}
    ok(ist === 200, `the running Worker serves the app's index page on localhost (status ${ist})`);
  }
  stop();
}

if (fails) { console.log(`FAILURES ${fails}`); process.exit(1); }
console.log('ALL PASSED');
process.exit(0);
