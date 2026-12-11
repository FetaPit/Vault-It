// AI security rules (docs/AI_SECURITY.md section 4): offline, node only.
// Fails when package.json or package-lock.json gains a dependency that is not in docs/dependency-allowlist.txt,
// when package.json uses a version range instead of an exact pin, or when the lockfile has a package with no integrity hash.
// To add a dependency: check the name, maintainer, age, licence and lockfile diff by hand, then add the name to the allow-file.
// Run: node tests/test_ai_security_rules.js
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
const allow = new Set(fs.readFileSync(path.join(ROOT, 'docs', 'dependency-allowlist.txt'), 'utf8')
  .split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#')));
ok(allow.size > 0, 'allow-file lists packages (' + allow.size + ')');

const declared = {};
for (const k of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) Object.assign(declared, pkg[k] || {});
const names = Object.keys(declared);
const unlisted = names.filter(n => !allow.has(n));
ok(unlisted.length === 0, 'every package.json dependency is in the allow-file (' + (unlisted.join(', ') || 'none missing') + ')');
const ranged = names.filter(n => !/^\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?$/.test(declared[n]));
ok(ranged.length === 0, 'package.json versions are exact pins, no ranges or tags (' + (ranged.map(n => n + '@' + declared[n]).join(', ') || 'all exact') + ')');

const entries = Object.entries(lock.packages || {}).filter(([k]) => k);
const lockNames = new Set(entries.map(([k]) => k.slice(k.lastIndexOf('node_modules/') + 13)));
const lockUnlisted = [...lockNames].filter(n => !allow.has(n));
ok(lockUnlisted.length === 0, 'every package-lock.json package is in the allow-file (' + (lockUnlisted.slice(0, 8).join(', ') || 'none missing') + ')');
const noHash = entries.filter(([, v]) => !v.link && !v.integrity).map(([k]) => k);
ok(noHash.length === 0, 'every locked package has an integrity hash (' + (noHash.slice(0, 5).join(', ') || 'all have one') + ')');
const rootDeps = Object.keys(Object.assign({}, lock.packages[''].dependencies, lock.packages[''].devDependencies));
ok(names.every(n => rootDeps.includes(n)) && rootDeps.every(n => names.includes(n)), 'package.json and the lockfile root declare the same dependencies');

const stale = [...allow].filter(n => !lockNames.has(n));
if (stale.length) console.log('note: allow-file names no longer in the lockfile (harmless, tidy up): ' + stale.slice(0, 8).join(', '));
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
process.exit(fails ? 1 : 0);
