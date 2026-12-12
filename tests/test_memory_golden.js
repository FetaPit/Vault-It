// HQ memory: the golden question set (design section 8). Each question, worded differently from the log, must find its
// entry in the top 3. Pass mark: 80 per cent. A miss is printed with the question so the synonyms or the line can be fixed.
// Run: node tests/test_memory_golden.js
const fs = require('fs'), path = require('path');
(async () => {
  const M = await import(path.join(__dirname, '..', 'tools', 'memory.mjs'));
  const gold = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'memory', 'golden.json'), 'utf8'));
  const all = M.load({ root: path.join(__dirname, '..'), now: new Date('2026-12-12') });
  let hit = 0;
  for (const [q, want] of gold) {
    const top = M.search(all, q).hits.slice(0, 3).map((h) => h.e.text);
    const ok = top.some((t) => t.includes(want));
    if (ok) hit++;
    console.log((ok ? 'ok  : ' : 'miss: ') + q);
  }
  const need = Math.ceil(gold.length * 0.8);
  console.log(`golden set: ${hit} of ${gold.length} in the top 3 (pass mark ${need})`);
  if (hit < need) { console.log(`FAIL: golden set ${hit} of ${gold.length}, under ${need}`); process.exit(1); }
})().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
