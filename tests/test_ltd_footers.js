// Vault-It Ltd on footers (owner, 4 Dec 2026: "Add Vault-It Ltd. On app footers and website. And in relevant documentation.").
// Certificate of incorporation: VAULT-IT LTD, company number 17616791, England and Wales, 3 Dec 2026.
// TRUTH RULE: the privacy notice and beta terms still name PT Live Design as controller and contracting party until the business has moved.
// Registered office supplied by the owner on 4 Dec 2026: 116 Cannon St, Lincoln, LN2 5EF.
// Run: node tests/test_ltd_footers.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const rd = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
const LTD = 'Vault-It Ltd, registered in England and Wales, company number 17616791';
const OFFICE = /Registered office: 116 Cannon St, Lincoln, LN2 5EF\./;
const FCA = /Not regulated by the FCA\. Not financial advice\./;
const TRUE_TODAY = /currently operated by PT Live Design/i;
const pages = ['index.html', 'src/app/shell/footer.html', 'landing.html', 'recover.html', 'site/trust.html', 'site/sign-up/confirm.html', 'site/sign-up/thanks.html', 'site/sign-up/unsubscribe.html', 'tools/build_legal.js'];
for (const f of pages) {
  const s = rd(f); ok(s !== null, f + ' exists'); if (s === null) continue;
  const n = s.split(LTD).length - 1;
  ok(n >= 1, f + ' names the company, place and number (' + n + ' found)');
  ok(OFFICE.test(s), f + ' has the registered office (116 Cannon St, Lincoln, LN2 5EF)');
  ok(TRUE_TODAY.test(s), f + ' says it is currently operated by PT Live Design (true today)');
  if (f !== 'recover.html' && f !== 'tools/build_legal.js') ok(FCA.test(s), f + ' still shows the FCA line');
  ok(!/[—]/.test(LTD + (s.match(/Vault-It is a product of[^<]*/) || [''])[0]), f + ': new wording has no em dash');
}
// the app footer sits inside the fold-away body, next to the existing copyright line
const ft = rd('src/app/shell/footer.html') || '';
ok(/class="footer-cr">© 2026 PT Live Design\. All rights reserved\.<\/span>/.test(ft), 'app footer keeps the copyright line (v0.9.2 test)');
// truth rule: who runs the service and controls the data is unchanged
const legal = rd('src/app/shell/legal.js') || '';
ok(/Vault-It is run by <strong>PT Live Design<\/strong>/.test(legal) && /We decide how your personal data is used, which makes us the data controller/.test(legal), 'privacy notice still names PT Live Design as controller');
ok(/early-access software run by PT Live Design/.test(legal), 'beta terms still name PT Live Design');
ok(!/Vault-It Ltd/.test(legal), 'legal.js does not yet name the company as controller or contracting party');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
