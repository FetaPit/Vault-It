// Builds migration SQL: node ventures/seed.mjs <snapshot.json> <QUEUE.md> > seed.sql
// Vault-It (26.001): old seeded tasks are archived, new list comes from docs/QUEUE.md.
// Other ventures: kept open for manual review (done ones archived).
import fs from 'node:fs';
const [snapF, queueF] = process.argv.slice(2);
const snap = JSON.parse(fs.readFileSync(snapF, 'utf8')); const S = snap.data || snap;
const q = (s) => s == null ? 'NULL' : "'" + String(s).replace(/'/g, "''") + "'";
const now = new Date().toISOString(); const out = []; const TASKS = []; const ARCH = [];
const COL = { ptld:'#297B76', redshift:'#D62929', petet:'#815DBA', bauhaus21:'#BB7808' };
S.ventures.forEach((v, i) => out.push(`INSERT OR REPLACE INTO ventures VALUES(${q(v.code)},${q(v.parent||'ptld')},${q(v.name)},NULL,${q((v.github||'').replace('https://github.com/',''))},${q(COL[v.parent]||'#297B76')},${i});`));
let kept = 0, arch = 0;
for (const t of S.tasks) {
  const vid = t.code.split('.').slice(0, 2).join('.');
  if (vid === '26.001' || t.status === 'Done' || t.status === 'Live') {
    ARCH.push({code:t.code,vid,name:t.name,status:t.status,why:vid==='26.001'?'replaced by new list from queue':'done'}); out.push(`INSERT OR REPLACE INTO archive VALUES(${q(t.code)},${q(vid)},${q(JSON.stringify(t))},${q(vid==='26.001'?'replaced by new list from queue':'done')},${q(now)});`); arch++; continue;
  }
  const waiting = t.status === 'Needs input';
  TASKS.push({venture:vid,title:t.name,source:'old board '+t.code,owner:t.who&&t.who!=='Claude Code'?t.who.toLowerCase():'pete',state:waiting?'waiting':'review',waiting_on:waiting?'owner input':null,due:t.deadline||null,tags:'needs-review',external_key:'old:'+t.code});
  out.push(`INSERT OR REPLACE INTO tasks(id,venture,title,quote,source,owner,state,waiting_on,due,tags,stale,external_key,created,updated) VALUES(${q('old-'+t.code)},${q(vid)},${q(t.name)},NULL,${q('old board '+t.code)},${q(t.who&&t.who!=='Claude Code'?t.who.toLowerCase():'pete')},${q(waiting?'waiting':'review')},${q(waiting?'owner input':null)},${q(t.deadline||null)},'needs-review',0,${q('old:'+t.code)},${q(now)},${q(now)});`); kept++;
}
// Vault-It tasks from the queue
const L = fs.readFileSync(queueF, 'utf8').split('\n'); let sec = '', n = 0; const cutoff = '2026-11-15';
const MON = {Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
for (const l of L) {
  if (l.startsWith('## ')) { sec = l.slice(3); continue; }
  const m = l.match(/^- \[([ ~x])\]\s*(.*)$/); if (!m || /^Done/.test(sec)) continue;
  let body = m[2]; let claimTxt = ''; let g;
  while ((g = body.match(/^\(((?:[^()]|\([^()]*\))*)\)\s*/))) { claimTxt += (claimTxt ? ', ' : '') + g[1]; body = body.slice(g[0].length); }
  const title = body.split(/ \((?:owner|Owner)[,:]/)[0].split(/\. (?=[A-Z])/)[0].replace(/\*\*/g, '').slice(0, 170).trim();
  const quote = (body.match(/"([^"]{8,300})"/) || [])[1] || null;
  let last = '';
  for (const d of body.matchAll(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g)) { const iso = `2026-${String(MON[d[2]]).padStart(2,'0')}-${String(d[1]).padStart(2,'0')}`; if (iso > last) last = iso; }
  const waiting = /Waiting on the owner/.test(sec); const doing = m[1] === '~';
  const state = waiting ? 'waiting' : doing ? 'doing' : 'next';
  const stale = !waiting && last && last < cutoff ? 1 : 0;
  const tags = [(claimTxt.match(/(Build|Ops|Marketing|Research|Admin|Design|Setup)/)||[])[1]||'', waiting?'owner-decision':'', stale?'stale':''].filter(Boolean).join(',').toLowerCase();
  const ven = /pitch|deck|Matt|Russell|Start Up Loans|business plan|Instagram|brand rename|UKIPO/i.test(title+claimTxt) ? '26.001' : '26.001';
  n++; TASKS.push({venture:ven,title,quote,source:'docs/QUEUE.md '+sec+' '+claimTxt,owner:waiting?'pete':(/cloud|laptop/.test(claimTxt)?'session':'pete'),state,waiting_on:waiting?'owner':null,tags,stale,external_key:'queue:'+n+':'+title.slice(0,60)});
  out.push(`INSERT OR REPLACE INTO tasks(id,venture,title,quote,source,owner,state,waiting_on,due,tags,stale,external_key,created,updated) VALUES(${q('q-'+n)},${q(ven)},${q(title)},${q(quote)},${q('docs/QUEUE.md '+sec+' '+claimTxt)},${q(waiting?'pete':(/cloud|laptop/.test(claimTxt)?'session':'pete'))},${q(state)},${q(waiting?'owner':null)},NULL,${q(tags)},${stale},${q('queue:'+n+':'+title.slice(0,60))},${q(last||now)},${q(now)});`);
}
out.push(`INSERT OR REPLACE INTO meta VALUES('migrated',${q(now)});`);
console.error(`ventures ${S.ventures.length}, kept ${kept}, archived ${arch}, queue tasks ${n}`);
if (process.argv[4]==='--json') console.log(JSON.stringify({tasks:TASKS,archive:ARCH})); else console.log(out.join('\n'));
