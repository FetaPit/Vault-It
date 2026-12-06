// v0.97 "Coming soon to Pioneer" (owner, 30 Nov 2026; picks 6 Dec 2026: Mortgage ready check, Broker pack and Plan vs actual only).
//   1. the Pioneer plan card (wall and Back Vault-It modal) carries one line naming exactly those three
//   2. Budget holds the Plan vs actual box; House Builder holds Mortgage ready check and Broker pack
//   3. every box says "Coming soon to Pioneer" and "Features and timing may change"; Plan vs actual and Mortgage ready check keep the FCA line
//   4. nothing that is not being built is advertised; no dates, no prices, no em dashes, no exclamation marks
// Run: node tests/test_v097_coming_soon.js
const fs = require('fs');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const rd = f => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8');
const idx = rd('index.html');
const LINE = 'Coming soon to Pioneer: Mortgage ready check, Broker pack and Plan vs actual.';
ok(idx.split(LINE).length - 1 === 2, 'the Pioneer plan card line is on the wall and in the modal (once each)');
const boxes = [...idx.matchAll(/<aside class="vi-soon[^"]*" data-soon="([^"]+)"[\s\S]*?<\/aside>/g)];
const by = {}; boxes.forEach(m => by[m[1]] = m[0]);
ok(Object.keys(by).sort().join() === 'broker-pack,mortgage-ready,plan-vs-actual', 'exactly three boxes: ' + Object.keys(by).join());
const inTab = (id, k) => { const s = idx.indexOf('id="' + id + '"'); const e = idx.indexOf('data-soon="' + k + '"'); return s > 0 && e > s; };
ok(inTab('tab-budget', 'plan-vs-actual'), 'Plan vs actual is in the Budget tab');
ok(inTab('house-tab-inner', 'mortgage-ready') && inTab('house-tab-inner', 'broker-pack'), 'Mortgage ready check and Broker pack are in House Builder');
Object.keys(by).forEach(k => {
  ok(/Coming soon to Pioneer/.test(by[k]) && /Features and timing may change/.test(by[k]), k + ': coming-soon label and caveat');
});
['plan-vs-actual', 'mortgage-ready'].forEach(k => ok(/Not regulated by the FCA\. Not financial advice\./.test(by[k]), k + ': FCA line'));
const all = Object.values(by).join(' ') + LINE;
ok(!/Collectible|Lifetime ISA|What if/i.test(all), 'nothing unbuilt is advertised');
ok(!/£|\d{4}|—|–|!/.test(all.replace(/<[^>]+>/g, ' ')), 'no prices, dates, dashes or exclamation marks in the copy');
console.log(fails ? 'FAILURES ' + fails : 'all passed'); process.exit(fails ? 1 : 0);
