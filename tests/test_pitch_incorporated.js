// The pitch pages say Vault-It Ltd is incorporated (owner, 3 Dec 2026), not "submitted" or "once registered".
// Static check of the three deck pages: no stale "submitted / certificate due / once the company is registered" wording,
// and the incorporated wording is there. No day is stated until the owner confirms the certificate date.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const DIR = path.join(__dirname, '..', 'site', 'pitch-eligent');
const STALE = [/incorporation submitted/i, /certificate due/i, /once the company is registered/i, /Ltd certificate/i, /Ltd.s certificate/i];
for (const f of ['index.html', 'presenter.html', 'answers.html']) {
  const t = fs.readFileSync(path.join(DIR, f), 'utf8');
  for (const re of STALE) ok(!re.test(t), f + ': no stale wording ' + re);
}
const idx = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const pres = fs.readFileSync(path.join(DIR, 'presenter.html'), 'utf8');
const ans = fs.readFileSync(path.join(DIR, 'answers.html'), 'utf8');
ok(/Vault-It Ltd: incorporated December 2026; next, assign IP and apply for SEIS advance assurance/.test(idx), 'index: roadmap line says incorporated');
ok(/<footer>Vault-It Ltd, incorporated December 2026/.test(idx), 'index: footer says incorporated');
ok(/Vault-It Ltd: incorporated December 2026; next, assign IP and apply for SEIS advance assurance/.test(pres), 'presenter: roadmap line says incorporated');
ok(/Vault-It Ltd, incorporated December 2026/.test(pres), 'presenter: footer says incorporated');
for (const [n, t] of [['index', idx], ['presenter', pres], ['answers', ans]])
  ok(/We intend to apply for SEIS advance assurance now that the company is incorporated\./.test(t), n + ': SEIS line says now incorporated');
ok(!/SEIS (advance assurance )?(approved|granted)/i.test(idx + pres + ans), 'no claim that SEIS is approved');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
process.exit(fails ? 1 : 0);
