// Privacy notice and terms name Vault-It Ltd as controller and seller (owner, 8 Dec 2026: "Update privacy notice and terms to Vault-It Ltd").
// DRAFT for the owner's review; solicitor review of the wording is still outstanding. Facts: VAULT-IT LTD, company number 17616791,
// incorporated 3 Dec 2026, registered office 116 Cannon Street, Lincoln LN2 5EF.
// Run: node tests/test_privacy_ltd.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const rd = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
const legal = rd('src/app/shell/legal.js') || '';
const privacy = legal.slice(legal.indexOf('function showPrivacy'), legal.indexOf('function showTerms'));
const terms = legal.slice(legal.indexOf('function showTerms'), legal.indexOf('// The app now lives'));
ok(/Vault-It is run by <strong>Vault-It Ltd<\/strong>/.test(privacy), 'privacy notice: Vault-It Ltd runs Vault-It');
ok(/company number 17616791/.test(privacy) && /116 Cannon Street, Lincoln LN2 5EF/.test(privacy), 'privacy notice: company number and registered office');
ok(/which makes us the data controller/.test(privacy), 'privacy notice: still says who the controller is');
ok(/early-access software|new software/.test(terms) && /run by Vault-It Ltd/.test(terms), 'terms: run by Vault-It Ltd');
ok(/Vault-It Ltd is not authorised or regulated by the Financial Conduct Authority/.test(terms), 'terms: the FCA sentence names Vault-It Ltd');
ok(/company number 17616791/.test(terms), 'terms: contracting company number');
ok(!/PT Live Design/.test(legal), 'legal.js no longer names PT Live Design');
ok(!/private beta/i.test(legal), 'legal.js: no "private beta"');
ok(/last updated 8 December 2026/.test(legal.replace(/' \+ VI_(PRIVACY|LEGAL)_DATE \+ '/g, '8 December 2026')) && /VI_LEGAL_DATE = '8 December 2026'/.test(legal) && /VI_PRIVACY_DATE = '8 December 2026'/.test(legal), 'both notices carry the 8 December 2026 date');
ok(!/ICO (registration )?(number|no)\b|ZB\d{6}|Z\d{7}/.test(legal), 'no ICO registration number is stated');
ok(!/—/.test(privacy + terms), 'no em dashes in the notices');
const login = rd('src/app/auth/login.html') || '';
ok(!/private beta/i.test(login), 'sign-in card: no "private beta"');
const land = rd('landing.html') || '';
ok(/"legalName": "Vault-It Ltd"/.test(land), 'landing JSON-LD legalName is Vault-It Ltd');
ok(/Built in the UK by Vault-It Ltd/.test(land), 'landing trust line: built by Vault-It Ltd');
for (const f of ['index.html', 'src/app/shell/footer.html', 'landing.html', 'recover.html', 'site/trust.html', 'site/sign-up/confirm.html', 'site/sign-up/thanks.html', 'site/sign-up/unsubscribe.html', 'tools/build_legal.js']) {
  const s = rd(f) || '';
  ok(!/Currently operated by PT Live Design/i.test(s), f + ': no "Currently operated by PT Live Design" clause');
  ok(/Vault-It is a product of Vault-It Ltd/.test(s), f + ': names the company');
}
ok(/run by Vault-It Ltd, uses your personal data/.test(rd('tools/build_legal.js') || ''), 'public privacy page description names Vault-It Ltd');
// the app build carries it too (index.html is built from src/app)
const idx = rd('index.html') || '';
ok(/Vault-It is run by <strong>Vault-It Ltd<\/strong>/.test(idx) && !/private beta · last updated/i.test(idx), 'index.html is rebuilt with the new notice');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
