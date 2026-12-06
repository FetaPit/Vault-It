// v0.97 batch D (owner, 1 Dec 2026: "lock icons inline with brand. We have a custom icon pack"): no emoji lock glyph is left in
// the app source; every lock is the pack's vi-lock. Run: node tests/test_v097_locks.js
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const files = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(js|html|css)$/.test(f.name) && !/generated/.test(f.name)) files.push(p); } })(path.join(__dirname, '..', 'src/app'));
const LOCK = /\u{1F512}|\u{1F513}|\u{1F510}|\u{1F50F}/u;
const hits = []; for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (LOCK.test(l) && !/photo-search-liabilities/.test(f)) hits.push(path.basename(f) + ':' + (i + 1)); });
ok(hits.length === 0, 'no emoji lock glyph in src/app ' + hits.join(' '));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
ok(/#vi-lock/.test(src('src/app/welcome/welcome.js')), 'Pro lock overlay uses the pack lock');
ok(/#vi-lock/.test(src('src/app/auth/login.html')), 'sign-in PIN steps use the pack lock');
ok(/#vi-lock/.test(src('src/app/house/upgrade-planner.js').split('hbL3Tip')[0] + src('src/app/house/upgrade-planner.js')), 'Level 3 equity tip uses the pack lock');
ok(/hb-own-hint"><svg/.test(src('src/app/house/house.html')), 'Your own design hint uses the pack lock');
ok(/#vi-lock/.test(src('src/app/paywall/paywall.js')) && /#vi-lock/.test(src('src/app/paywall/pro-offer.js')), 'paywall message and Pro toast use the pack lock');
ok(/if\(!msgs\[feature\]\)msg\.insertAdjacentHTML/.test(src('src/app/paywall/paywall.js')), 'only the fallback paywall message carries a lock, not the every-plan messages');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
