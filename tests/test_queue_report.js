// scripts/queue-report.js: stale-claim sweep and owner-decisions report, on a fixture queue. Read-only tool.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

const Q = `# Queue
## Open
- [~] (cloud, Build, claimed 10 Nov) Old claim no branch (owner, 9 Nov 2026: "do it")
- [~] (laptop, Build, branch \`v09x/thing\`) Branch claim (owner, 12 Nov 2026: "go")
- [~] (cloud, Build) Fresh claim (owner, 27 Nov 2026: "go")
- [~] (cloud, Build) Parked item (owner, 15 Nov 2026: "go"). Waiting on the owner's phone check.
- [ ] (cloud, Build) Unclaimed (owner, 1 Nov 2026: "x")
## Waiting on the owner
- Decide the name (owner, 20 Nov 2026)
- Pay the invoice (owner, 28 Nov 2026)
- [ ] (Build) A queue item filed here by mistake (owner, 14 Nov 2026)
## Done (8 Nov 2026)
- [~] (cloud) Claim left in Done (owner, 8 Nov 2026)
`;
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qr-')), 'QUEUE.md');
fs.writeFileSync(f, Q);
const before = fs.readFileSync(f, 'utf8');
const run = (...a) => execFileSync('node', [path.join(__dirname, '..', 'scripts', 'queue-report.js'), ...a, '--today', '2026-11-29', '--file', f], { encoding: 'utf8' });

const s = run('stale');
ok(/Old claim no branch \(19d/.test(s), 'old claim aged from its newest date (claimed 10 Nov = 19d)');
ok(/release \(back to \[ \]\)/.test(s), 'no branch named: propose release');
ok(/Branch claim[^\n]*\n\s+propose: check the named branch/.test(s), 'branch named: propose checking it');
ok(!/Fresh claim/.test(s), 'claim under 7 days is not flagged');
ok(/Parked item[^\n]*\n\s+propose: waiting on the owner/.test(s), 'owner wait phrase: propose moving to Waiting');
ok(/Claim left in Done[^\n]*misfiled|Claim left in Done[^\n]*\n\s+propose: misfiled/.test(s), 'claim outside Open is flagged as misfiled');
ok(!/Unclaimed/.test(s), 'unclaimed [ ] items are not claims');
ok(/Nothing was changed/.test(s), 'sweep states it changed nothing');
ok(/older than 3 days/.test(run('stale', '--days', '3')), '--days respected');

const d = run('decisions');
const names = [...d.matchAll(/L\d+ (.*)/g)].map(m => m[1]);
ok(/Pay the invoice/.test(d) && /Decide the name/.test(d), 'both Waiting questions listed');
ok(d.indexOf('Pay the invoice') < d.indexOf('Decide the name'), 'newest first');
ok(!/queue item filed here by mistake/.test(d), 'queue items filed under Waiting are not questions');
ok(/Parked item/.test(d), 'open item that waits on the owner is included');
ok(!/Fresh claim/.test(d), 'open item without an owner wait is not included');

ok(fs.readFileSync(f, 'utf8') === before, 'queue file untouched');
console.log(fails ? `FAILURES ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
