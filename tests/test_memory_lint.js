// HQ memory: the decisions log linter. A RULE needs the owner; untrusted content never makes a rule or decision; no keys,
// e-mail addresses or private names in public lines; supersedes must name a real entry. The real log must lint clean.
// Run: node tests/test_memory_lint.js
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const M = await import(path.join(__dirname, '..', 'tools', 'memory.mjs'));
  const fx = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', 'memory', f), 'utf8');
  const errs = (f, o) => M.lint(fx(f), o).errors.join(' / ');
  ok(/RULE needs the owner/.test(errs('lint_rule_not_owner.md')), 'a RULE not decided by the owner is refused');
  ok(/untrusted/.test(errs('lint_untrusted.md')), 'an untrusted-derived DECISION is refused');
  const leaks = errs('lint_leaks.md');
  ok(/key-shaped/.test(leaks), 'a key-shaped string is refused');
  ok(/e-mail address/.test(leaks), 'an e-mail address is refused');
  ok(/supersedes unknown/.test(errs('lint_bad_supersedes.md')), 'supersedes must name an entry that exists');
  ok(errs('lint_private.md', {}) === '', 'without a private terms list the private-name check is skipped');
  ok(/private term/.test(errs('lint_private.md', { privateTerms: ['Zorblax Capital'] })), 'a private term from the private list is refused');
  ok(M.lint('2026-12-10 | DECISION | ' + 'x'.repeat(301) + ' | owner | s | a | id=M-20261210-003').errors.length === 1, 'a new-format line over 300 characters is refused');
  ok(M.lint('2026-12-10 | DECISION | t | owner | s | a | id=M-20261210-004; status=maybe').errors.length === 1, 'an unknown status is refused');
  ok(M.lint('2026-12-10 | DECISION | t | owner | s | a | id=M-1; id2=x').errors.length >= 1, 'a malformed id or unknown key is refused');
  ok(M.lint('2026-12-10 | DECISION | t | owner | s | a | id=M-20261210-005\n2026-12-10 | DECISION | u | owner | s | a | id=M-20261210-005').errors.some((e) => /duplicate id/.test(e)), 'duplicate ids are refused');
  ok(M.lint('2026-12-10 | MAYBE | t | owner | s | a').errors.some((e) => /type/.test(e)), 'an unknown type is refused');
  ok(M.lint('2026-12-10 | DECISION | Write to hello@vault-it.co | owner | s | a').errors.length === 0, 'our own public address is allowed');
  const real = M.lint(fs.readFileSync(path.join(__dirname, '..', 'docs', 'DECISIONS.md'), 'utf8'));
  ok(real.errors.length === 0, 'docs/DECISIONS.md lints clean' + (real.errors.length ? ': ' + real.errors.join(' / ') : ''));
  console.log(fails ? `FAILURES ${fails}` : 'all memory lint checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
