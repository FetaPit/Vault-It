// site/card-template: the digital business card with the personal details taken out. It must stay a clean template:
// placeholders in, none of Pete's details, no new outside hosts, no em dashes, and not built into the live site.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), T = path.join(ROOT, 'site', 'card-template');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const files = ['index.html', 'manifest.webmanifest', 'sw.js', 'card.vcf.template', 'README.md'];
const text = {}; files.forEach((f) => { ok(fs.existsSync(path.join(T, f)), f + ' exists'); text[f] = fs.existsSync(path.join(T, f)) ? fs.readFileSync(path.join(T, f), 'utf8') : ''; });
const all = Object.values(text).join('\n');
['{{NAME}}', '{{COMPANY}}', '{{EMAIL}}', '{{PHONE_E164}}', '{{SLUG}}', '{{QR_PATH}}'].forEach((p) => ok(text['index.html'].includes(p), 'index.html has ' + p));
ok(text['card.vcf.template'].includes('{{NAME}}') && text['card.vcf.template'].includes('{{EMAIL}}'), 'the contact file is a template');
// nothing of Pete's is left behind (the README names him only to say not to copy his things)
const body = [text['index.html'], text['manifest.webmanifest'], text['sw.js'], text['card.vcf.template']].join('\n');
[/thickett/i, /ptlive\.design/i, /7470/, /ptlivedesign/, /pitch-eligent/i, /house-corner/, /FCA/i].forEach((re) => ok(!re.test(body), 'no ' + re + ' in the template'));
ok(!/<path d="M0 0h1v1/.test(text['index.html']), "Pete's QR code is not reused");
// no new outside hosts: only the Google Fonts the Vault-It pages already use
const hosts = [...new Set((text['index.html'].match(/https?:\/\/[^\/"'\s)]+/g) || []))].filter((h) => !/fonts\.(googleapis|gstatic)\.com|w3\.org/.test(h));
ok(hosts.every((h) => /\{\{|wa\.me|vault-it\.co/.test(h)), 'only placeholder hosts, vault-it.co, WhatsApp and Google Fonts: ' + (hosts.join(' ') || 'none'));
ok(!/—/.test(all), 'no em dashes');
// not published until a real card is made from it
const build = fs.readFileSync(path.join(ROOT, 'tools', 'build_site.js'), 'utf8'), worker = fs.readFileSync(path.join(ROOT, 'worker', 'index.mjs'), 'utf8');
ok(!/card-template/.test(build) && !/card-template/.test(worker), 'the template is not built or routed');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
