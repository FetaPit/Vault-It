// Vault-It Ltd on footers (owner, 4 Dec 2026: "Add Vault-It Ltd. On app footers and website. And in relevant documentation.").
// Certificate of incorporation: VAULT-IT LTD, company number 17616791, England and Wales, 3 Dec 2026.
// 8 Dec 2026 (owner approved the privacy notice and terms moving to Vault-It Ltd): the old "currently operated by PT Live Design" clause is gone; tests/test_privacy_ltd.js covers the notice.
// Registered office supplied by the owner on 4 Dec 2026: 116 Cannon St, Lincoln, LN2 5EF.
// Run: node tests/test_ltd_footers.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const rd = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
const LTD = 'Vault-It Ltd, registered in England and Wales, company number 17616791';
const OFFICE = /Registered office: 116 Cannon St, Lincoln, LN2 5EF\./;
const FCA = /Not regulated by the FCA\. Not financial advice\./;
const GONE = /currently operated by PT Live Design/i;
const pages = ['index.html', 'src/app/shell/footer.html', 'landing.html', 'recover.html', 'site/trust.html', 'site/sign-up/confirm.html', 'site/sign-up/thanks.html', 'site/sign-up/unsubscribe.html', 'tools/build_legal.js'];
for (const f of pages) {
  const s = rd(f); ok(s !== null, f + ' exists'); if (s === null) continue;
  const n = s.split(LTD).length - 1;
  ok(n >= 1, f + ' names the company, place and number (' + n + ' found)');
  ok(OFFICE.test(s), f + ' has the registered office (116 Cannon St, Lincoln, LN2 5EF)');
  ok(!GONE.test(s), f + ' no longer says it is operated by PT Live Design');
  if (f !== 'recover.html' && f !== 'tools/build_legal.js') ok(FCA.test(s), f + ' still shows the FCA line');
  ok(!/[—]/.test(LTD + (s.match(/Vault-It is a product of[^<]*/) || [''])[0]), f + ': new wording has no em dash');
}
// the app footer sits inside the fold-away body, next to the existing copyright line
const ft = rd('src/app/shell/footer.html') || '';
ok(/class="footer-cr">© 2026 Vault-It Ltd\. All rights reserved\.<\/span>/.test(ft), 'app footer carries the Vault-It Ltd copyright line (12 Dec 2026)');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
