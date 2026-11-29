// Security quick wins (owner, 29 Nov 2026: "go build the security fixes here"). Static checks on the built app and the Worker:
//   - no Clearbit logo calls, no corsproxy.io / Notion calls, no EmailJS sign-in code left in index.html
//   - every outside script comes from cdn.jsdelivr.net with a sha384 integrity hash in VI_SRI (Turnstile is the one exception:
//     Cloudflare serves it unversioned and does not support SRI), and each loader passes the hash to the browser
//   - the Worker ENFORCES the Content-Security-Policy (no Report-Only header) and serves /.well-known/security.txt
//   - the privacy notice and the Settings key hint say what the code does
// Run: node tests/test_security_quick_wins.mjs   (add --verify to re-hash the files from the npm registry; needs network)
import fs from 'fs';
import worker from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// 1. nothing left that sends data to Clearbit, a CORS proxy, Notion or EmailJS
ok(!/logo\.clearbit\.com/.test(html), 'no Clearbit logo URLs');
ok(!/corsproxy\.io/.test(html), 'no corsproxy.io');
ok(!/api\.notion\.com/.test(html), 'no Notion API calls from the browser');
ok(!/@emailjs|emailjs\.(send|init)|_tryEmailJSOTP/.test(html), 'no EmailJS code (the export filter may still name old emailjs keys, to keep them out of downloads)');
ok(!/cdnjs\.cloudflare\.com/.test(html), 'no scripts from cdnjs (everything comes from jsDelivr)');

// 2. integrity hashes
const m = /var VI_SRI\s*=\s*(\{[\s\S]*?\});/.exec(html);
ok(!!m, 'VI_SRI map is defined');
let SRI = {}; try { SRI = m ? Function('return ' + m[1])() : {}; } catch (e) { ok(false, 'VI_SRI parses: ' + e.message); }
const scriptUrls = new Set();
for (const x of html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^'"\s)]+?\.js\b/g)) scriptUrls.add(x[0]);
// item-3d.js builds loader URLs from a base and a name: expand them
const base = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
for (const n of ['libs/fflate.min.js', 'loaders/STLLoader.js', 'loaders/OBJLoader.js', 'loaders/FBXLoader.js', 'loaders/3MFLoader.js']) scriptUrls.add(base + n);
scriptUrls.delete(base);
ok(scriptUrls.size >= 10, 'found the outside scripts (' + scriptUrls.size + ')');
for (const u of scriptUrls) ok(/^sha384-[A-Za-z0-9+/]{64}$/.test(SRI[u] || ''), 'integrity hash for ' + u.replace('https://cdn.jsdelivr.net/npm/', ''));
ok(!/supabase\.min\.js/.test(html), 'Supabase loads the published file (supabase.js), not a minified copy jsDelivr generates on the fly (its hash could change)');
// v0.96 ("Checking your plan" near immediate, owner 29 Nov 2026): supabase-js is our own copy of the exact npm file, served from the app's address.
// The tag still pins the hash of the published file (the one jsDelivr served), so a changed copy cannot run either.
const SUPA_NPM = 'sha384-K0oxqktRvaThvYgGL4G+OK2Ih6VS6Uyu7j3+7WJgp/uWM0Yv6Xi4YEiw0BB+mPfi';   // @supabase/supabase-js@2.50.0 dist/umd/supabase.js
const supaTag = /<script src="\.\/vendor\/supabase-js-2\.50\.0\.js"[^>]*>/.exec(html);
ok(!!supaTag && supaTag[0].includes('integrity="' + SUPA_NPM + '"') && /crossorigin="anonymous"/.test(supaTag[0]), 'the Supabase script tag loads our own copy and pins the published file\'s hash');
{ const crypto = await import('crypto'); const own = 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(new URL('../vendor/supabase-js-2.50.0.js', import.meta.url))).digest('base64');
  ok(own === SUPA_NPM, 'vendor/supabase-js-2.50.0.js is byte for byte the published npm file (' + own.slice(0, 20) + '…)'); }
ok(!/cdn\.jsdelivr\.net\/npm\/@supabase/.test(html), 'nothing loads supabase-js from jsDelivr any more');
const loaders = (html.match(/createElement\('script'\)/g) || []).length;
const withSri = (html.match(/viSriSet\(/g) || []).length;
ok(loaders > 0 && withSri >= loaders - 1, 'every script loader sets the hash (' + withSri + ' of ' + loaders + '; Turnstile excepted)');

if (process.argv.includes('--verify')) {   // re-hash from the npm registry (jsDelivr serves these files byte for byte)
  const { execSync } = await import('child_process'); const crypto = await import('crypto'); const os = await import('os'); const path = await import('path');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sri-'));
  const pk = {};
  const VERIFY = Object.assign({}, SRI, { 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.50.0/dist/umd/supabase.js': SUPA_NPM });   // and our own copy's pinned hash
  for (const u of Object.keys(VERIFY)) {
    const mm = /^https:\/\/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/.exec(u); if (!mm) { ok(false, 'odd URL ' + u); continue; }
    const key = mm[1] + '@' + mm[2];
    if (!pk[key]) { const t = execSync('npm pack -q ' + key, { cwd: tmp }).toString().trim().split('\n').pop(); const d = path.join(tmp, key.replace(/[@/]/g, '_')); fs.mkdirSync(d); execSync('tar -xzf ' + JSON.stringify(path.join(tmp, t)) + ' -C ' + JSON.stringify(d)); pk[key] = path.join(d, 'package'); }
    const f = path.join(pk[key], mm[3]);
    const h = fs.existsSync(f) ? 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(f)).digest('base64') : 'missing';
    ok(h === VERIFY[u], 'hash matches the published file: ' + key + '/' + mm[3]);
  }
}

// 3. the Worker
const env = { ASSETS: { fetch: async (req) => {
  const p = new URL(req.url).pathname;
  if (p.endsWith('/.well-known/security.txt')) return new Response(fs.readFileSync(new URL('../site/.well-known/security.txt', import.meta.url), 'utf8'), { status: 200, headers: { 'Content-Type': 'text/plain' } });
  return new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
} } };
for (const host of ['app.vault-it.co', 'vault-it.co']) {
  const res = await worker.fetch(new Request('https://' + host + '/'), env);
  const csp = res.headers.get('Content-Security-Policy') || '';
  ok(!res.headers.get('Content-Security-Policy-Report-Only'), host + ': no Report-Only header (the policy is enforced)');
  for (const d of ["default-src 'self'", 'script-src ', 'connect-src ', 'img-src ', 'font-src ', 'style-src ', "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", 'frame-src ', 'worker-src ']) ok(csp.includes(d), host + ': enforced CSP has ' + d.trim());
  ok(!/clearbit|corsproxy|notion\.com|cdnjs/.test(csp), host + ': policy names no Clearbit, corsproxy, Notion or cdnjs');
  ok(/img-src [^;]*https:\/\/cdn\.jsdelivr\.net/.test(csp), host + ': coin logos from jsDelivr are allowed as images');
  const st = await worker.fetch(new Request('https://' + host + '/.well-known/security.txt'), env);
  const body = st.status === 200 ? await st.text() : '';
  ok(/^Contact: mailto:hello@vault-it\.co$/m.test(body), host + ': security.txt has a contact');
  const exp = /^Expires: (\S+)$/m.exec(body); const t = exp ? Date.parse(exp[1]) : NaN;
  ok(t > Date.now() && t < Date.now() + 366 * 864e5, host + ': security.txt Expires is in the next year');
  ok(/^Canonical: https:\/\/vault-it\.co\/\.well-known\/security\.txt$/m.test(body), host + ': security.txt has its canonical address');
}

// 4. what we tell people matches
const legal = html.slice(html.indexOf('function showPrivacy'), html.indexOf('function showTerms'));
ok(!/cdnjs/.test(legal), 'privacy notice no longer names cdnjs');
ok(!/Clearbit/.test(legal) && !/Notion/.test(legal), 'privacy notice names neither Clearbit nor Notion');
ok(!/id="set-notion-token"/.test(html), 'the Notion token field is gone from owner tools');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
