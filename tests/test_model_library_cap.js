// Model crunch (29 Nov 2026): no 3D model in the library may be over 25 MB (the owner's rule and the host's limit for one file).
// Every file in models/glb is within the cap and weighs what the catalogue says; tools/fetch-models.mjs refuses to write a catalogue
// that lists a heavier file. Node only. Run: node tests/test_model_library_cap.js
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), CAP = 25e6;
const files = fs.readdirSync(path.join(ROOT, 'models', 'glb')).filter(f => f.endsWith('.glb'));
const heavy = files.filter(f => fs.statSync(path.join(ROOT, 'models', 'glb', f)).size > CAP);
ok(files.length > 200 && heavy.length === 0, 'none of the ' + files.length + ' models is over 25 MB' + (heavy.length ? ' (over: ' + heavy.join(', ') + ')' : ''));
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', 'catalog.json'), 'utf8')).models;
const wrong = cat.filter(m => { const p = path.join(ROOT, 'models', m.file); return !fs.existsSync(p) || fs.statSync(p).size !== m.bytes || m.bytes > CAP; });
ok(wrong.length === 0, 'every catalogue entry points at a file of the size it states, within the cap' + (wrong.length ? ' (wrong: ' + wrong.slice(0, 5).map(m => m.uid).join(', ') + ')' : ''));
// the build refuses a heavy file: a copy of the script in a scratch folder with one bundled model
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vi-cap-'));
fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'models', 'glb'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'tools', 'fetch-models.mjs'), path.join(tmp, 'tools', 'fetch-models.mjs'));
fs.writeFileSync(path.join(tmp, 'models', 'catalog.source.json'), JSON.stringify({ models: [] }));
const rec = { id: 't:big', uid: 'assets:big', set: 'assets', item: 'Big', title: 'Big', rank: 1, group: 'assets', kind: 'x', tags: [], tris: 1, standin: false, provider: 't', licence: 'CC0 1.0', creator: 'T', source: 'https://example.org', attribution: '"Big" by T', file: 'glb/big.glb', thumb: 'thumb/big.webp', bytes: 0 };
fs.writeFileSync(path.join(tmp, 'models', 'catalog.bundled.t.json'), JSON.stringify({ pack: 't', name: 'T', url: 'https://example.org', note: 'x', models: [rec] }));
const big = path.join(tmp, 'models', 'glb', 'big.glb'), size = n => { const fd = fs.openSync(big, 'w'); fs.ftruncateSync(fd, n); fs.closeSync(fd); };
const run = () => spawnSync(process.execPath, [path.join(tmp, 'tools', 'fetch-models.mjs')], { encoding: 'utf8' });
size(CAP + 1); let r = run();
ok(r.status !== 0 && /25 MB cap/.test(r.stderr + r.stdout) && !fs.existsSync(path.join(tmp, 'models', 'catalog.json')), 'the build stops and writes no catalogue when a model is over 25 MB (exit ' + r.status + ')');
size(CAP); r = run();
ok(r.status === 0 && fs.existsSync(path.join(tmp, 'models', 'catalog.json')) && JSON.parse(fs.readFileSync(path.join(tmp, 'models', 'catalog.json'), 'utf8')).count === 1, 'a model of exactly 25 MB is accepted (exit ' + r.status + ')');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
