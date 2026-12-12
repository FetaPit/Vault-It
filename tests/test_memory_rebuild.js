// HQ memory: no lock-in. Search is rebuilt from the markdown files alone: a copy of the two files in an empty folder gives
// the same answers, the tool imports nothing but Node built-ins, and the command line works. Run: node tests/test_memory_rebuild.js
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const root = path.join(__dirname, '..'), tool = path.join(root, 'tools', 'memory.mjs');
  const M = await import(tool);
  const src = fs.readFileSync(tool, 'utf8');
  const imports = [...src.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1]);
  ok(imports.length > 0 && imports.every((s) => s.startsWith('node:')), 'only Node built-ins are imported: ' + imports.join(', '));
  ok(!/fetch\(|https?:\/\/(?!claude\.ai)/.test(src.replace(/\/\/.*$/gm, '')), 'no network calls');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mem-')); fs.mkdirSync(path.join(tmp, 'docs'));
  for (const f of ['DECISIONS.md', 'QUEUE.md']) fs.copyFileSync(path.join(root, 'docs', f), path.join(tmp, 'docs', f));
  const now = new Date('2026-12-12');
  const a = M.load({ root, now }), b = M.load({ root: tmp, now });
  for (const q of ['figures font', 'Android billing', 'release backup branch', 'model policy']) ok(M.answer(a, q, {}) === M.answer(b, q, {}), `"${q}": the same answer from a fresh copy of the files`);
  const run = (...args) => execFileSync('node', [tool, ...args], { cwd: tmp, encoding: 'utf8', env: { ...process.env, MEMORY_NOW: '2026-12-12' } });
  const r = run('rebuild');
  ok(/entries: \d+/.test(r) && /superseded: \d+/.test(r) && /due for review: \d+/.test(r), 'rebuild reports the counts: ' + r.trim().replace(/\n/g, '; '));
  ok(run('ask', 'figures', 'font').startsWith('memory results for "figures font"'), 'ask works from the command line');
  ok(/lint: 0 errors/.test(run('lint')), 'lint works from the command line');
  ok(/^memory: \d+ entries, \d+ due for review/.test(run('status')), 'status prints the one-line summary for the session-start hook');
  const ex = JSON.parse(run('export'));
  ok(Array.isArray(ex.entries) && ex.entries.length > 100 && ex.entries.every((e) => e.text.length <= 400 && !/[<>]/.test(e.text)), 'export gives cleaned records for the second brain page (' + ex.entries.length + ')');
  ok(ex.entries.some((e) => e.status === 'superseded') && ex.entries.some((e) => e.supersedes.length), 'export keeps what replaced what');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `FAILURES ${fails}` : 'all memory rebuild checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
