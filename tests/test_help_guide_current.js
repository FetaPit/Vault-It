// help-ask holds the help guide itself (supabase/functions/help-ask/guide.ts, generated from the FAQ list in src/app/help/help.js).
// This fails when someone edits the FAQ list and forgets `node tools/build_help_guide.js`, and when the app starts sending guide text again.
// Run: node tests/test_help_guide_current.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { render, OUT, guideText } = require('../tools/build_help_guide.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
ok(cur === render(), 'help-ask/guide.ts matches the FAQ list in help.js (else run: node tools/build_help_guide.js)');
const g = guideText();
ok(g.length > 2000 && g.length < 24000 && !/<[a-z]/i.test(g) && /^Q: What is Vault-It\?/.test(g), 'the server guide is plain text, a sensible size, starts with the first FAQ');
const help = fs.readFileSync(path.join(ROOT, 'src/app/help/help.js'), 'utf8');
const call = help.match(/_fnInvoke\('help-ask',\{[^}]*\}/);
ok(call && !/guide/.test(call[0]), 'the app sends only the question and history to help-ask, never the guide text');
const idx = fs.readFileSync(path.join(ROOT, 'supabase/functions/help-ask/index.ts'), 'utf8');
ok(/from '\.\/guide\.ts'/.test(idx) && !/body\.guide|b\.guide|v\.guide/.test(idx), 'help-ask reads the guide from guide.ts and never from the request body');
console.log(fails ? `FAILURES ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
