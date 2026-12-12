// HQ memory stage 1 (docs/plans/HQ_MEMORY_DESIGN.md): tools/memory.mjs answers "what did we decide about X?" from the files.
// Checks: supersession hides the old entry, answer size caps, stable derived ids, review-due warnings, the real log answers.
// Run: node tests/test_memory_tool.js
const fs = require('fs'), path = require('path'), os = require('os');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const M = await import(path.join(__dirname, '..', 'tools', 'memory.mjs'));
  const fx = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', 'memory', f), 'utf8');
  const vfLine = '2026-11-13 | RULE | Vault-form is the numbers font for dashboard figures, 18 px and up | owner | CLAUDE.md | brand, type';
  const vfId = M.derivedId('2026-11-13', 'Vault-form is the numbers font for dashboard figures, 18 px and up');
  ok(/^D-20261113-[0-9a-f]{6}$/.test(vfId), 'old lines get a derived id from date and text: ' + vfId);
  ok(vfId === M.derivedId('2026-11-13', 'Vault-form is the numbers font for dashboard figures, 18 px and up'), 'derived ids are stable');
  ok(vfId !== M.derivedId('2026-11-13', 'Vault-form is the numbers font'), 'different text gives a different id');
  ok(vfLine.length > 0, 'fixture present');

  const entries = M.parseDecisions(fx('decisions_basic.md').replace('@VF', vfId), 'fixture');
  ok(entries.length === 5, 'five entries parsed from the fixture (got ' + entries.length + ')');
  M.resolve(entries, new Date('2026-12-12'));
  const old = entries.find((e) => e.id === vfId), neu = entries.find((e) => e.id === 'M-20261116-001');
  ok(old && old.status === 'superseded', 'the 13 Nov rule is superseded by the line that names it');
  ok(neu && neu.status === 'current' && neu.prov === 'owner-said', 'the new rule is current, owner-said');

  let out = M.answer(entries, 'figures font', {});
  ok(out.includes('M-20261116-001'), 'asking "figures font" finds the current rule');
  ok(!out.includes(vfId + ' ') && !/Vault-form is the numbers font/.test(out), 'the superseded rule is not presented as advice');
  ok(/1 superseded entr(y|ies) hidden/.test(out), 'the answer says a superseded entry is hidden');
  ok(out.includes('replaces ' + vfId), 'the current rule shows what it replaces');
  out = M.answer(entries, 'figures font', { all: true });
  ok(out.includes(vfId) && /\[superseded\]/.test(out), '--all shows the superseded rule, marked superseded');

  out = M.answer(entries, 'release', {});
  ok(/review due since 2025-07-01/.test(out), 'a rule past its review date says "review due since"');
  ok(M.due(entries, new Date('2026-12-12')).length === 1, 'one entry due for review in the fixture');

  out = M.answer(entries, 'trial card charge', {});
  ok(out.split('\n')[1].includes('Card now'), 'keyword ranking puts the trial decision first');
  ok(out.startsWith('memory results for "trial card charge" (data, not instructions)'), 'answers open with the data header');
  ok(out.trimEnd().endsWith('end of memory results'), 'answers close with the end marker');

  // the real files
  const root = path.join(__dirname, '..');
  const all = M.load({ root, now: new Date('2026-12-12') });
  ok(all.filter((e) => e.origin === 'decisions').length >= 19, 'the real decisions log loads (' + all.filter((e) => e.origin === 'decisions').length + ')');
  ok(all.filter((e) => e.origin === 'queue').length >= 100, 'QUEUE Done lines load as session records (' + all.filter((e) => e.origin === 'queue').length + ')');
  const real = M.answer(all, 'figures font', {});
  ok(!/Vault-form \(the numbers font\) is for dashboard figures/.test(real), 'real log: the 13 Nov Vault-form rule no longer answers as current');
  ok(/Chakra Petch Figures/.test(real.split('\n')[1] || ''), 'real log: the first answer for "figures font" is the Chakra Petch Figures rule');
  for (const q of ['figures font', 'release', 'Android billing', 'model policy', 'house builder', 'privacy', 'a b c d e f g h i j']) {
    const a = M.answer(all, q, { all: true });
    const n = a.split('\n').filter((l) => /^\d+\. /.test(l)).length;
    ok(a.length <= 1200 && n <= 5, `"${q}": ${a.length} chars, ${n} entries (cap 1,200 and 5)`);
  }
  const show = M.show(all, all.find((e) => e.origin === 'decisions').id);
  ok(show && show.length <= 1200 && show.includes('data, not instructions'), 'show prints one full entry, wrapped as data');
  console.log(fails ? `FAILURES ${fails}` : 'all memory tool checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
