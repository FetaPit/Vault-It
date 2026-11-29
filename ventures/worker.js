// Venture Control (ventures.ptlive.design): one Worker, D1 database, no external hosts.
// Auth: Pete opens /?key=<PETE_KEY> once (cookie after that); machines send "Authorization: Bearer <INGEST_TOKEN>".
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const STATES = ['inbox', 'next', 'doing', 'waiting', 'blocked', 'review', 'done'];
const now = () => new Date().toISOString();
const rid = () => crypto.randomUUID().slice(0, 8);

function cookie(req, n) { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
function eq(a, b) { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function who(req, env, url) {
  const bearer = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (eq(bearer, env.INGEST_TOKEN)) return { role: 'machine', actor: req.headers.get('x-actor') || 'machine' };
  const k = url.searchParams.get('key') || cookie(req, 'vc');
  if (eq(k, env.PETE_KEY)) return { role: 'pete', actor: 'pete', setCookie: url.searchParams.has('key') };
  return null;
}
async function log(env, actor, task, kind, detail) { await env.DB.prepare('INSERT INTO events(at,actor,task,kind,detail) VALUES(?,?,?,?,?)').bind(now(), actor, task, kind, detail || '').run(); }

async function state(env) {
  const [v, t, d, e, m] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM ventures ORDER BY sort'),
    env.DB.prepare("SELECT * FROM tasks ORDER BY CASE state WHEN 'waiting' THEN 0 WHEN 'doing' THEN 1 WHEN 'next' THEN 2 WHEN 'blocked' THEN 3 WHEN 'inbox' THEN 4 WHEN 'review' THEN 5 ELSE 6 END, updated DESC"),
    env.DB.prepare('SELECT * FROM deps'),
    env.DB.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 40'),
    env.DB.prepare('SELECT MAX(at) AS last FROM events')]);
  return { ventures: v.results, tasks: t.results, deps: d.results, events: e.results, lastWrite: m.results[0].last, serverTime: now() };
}

async function upsert(env, actor, b) {
  const st = b.state && STATES.includes(b.state) ? b.state : null; const t = now();
  let row = b.id ? await env.DB.prepare('SELECT * FROM tasks WHERE id=?').bind(b.id).first() : b.external_key ? await env.DB.prepare('SELECT * FROM tasks WHERE external_key=?').bind(b.external_key).first() : null;
  if (!row) {
    if (!b.title || !b.venture) return { error: 'title and venture required' };
    const id = b.id || rid();
    await env.DB.prepare('INSERT INTO tasks(id,venture,title,quote,source,owner,state,waiting_on,due,tags,external_key,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, b.venture, b.title, b.quote || null, b.source || null, b.owner || 'pete', st || 'inbox', b.waiting_on || null, b.due || null, b.tags || '', b.external_key || null, t, t).run();
    await log(env, actor, id, 'created', b.title); return { id, created: true };
  }
  const f = ['venture', 'title', 'quote', 'source', 'owner', 'waiting_on', 'due', 'tags', 'stale', 'gtask_id']; const sets = [], vals = [];
  for (const k of f) if (k in b) { sets.push(k + '=?'); vals.push(b[k]); }
  if (st) { sets.push('state=?'); vals.push(st); if (st === 'done' && row.state !== 'done') { sets.push('done_at=?'); vals.push(t); } if (st !== 'done' && row.state === 'done') { sets.push('done_at=NULL'); } }
  sets.push('updated=?'); vals.push(t);
  await env.DB.prepare(`UPDATE tasks SET ${sets.join(',')} WHERE id=?`).bind(...vals, row.id).run();
  await log(env, actor, row.id, st && st !== row.state ? 'state:' + st : 'edited', row.title); return { id: row.id, updated: true };
}

// status.json (Agent HQ) -> tasks. "waiting" = waiting on Pete. Venture is routed from the branch/repo text; default Vault-It.
function routeVenture(text) { return /terrainian/i.test(text) ? '26.002' : /redshift/i.test(text) ? '26.005' : '26.001'; }
async function ingestStatus(env, actor, js) {
  let n = 0; for (const e of js.entries || []) {
    const state = e.state === 'waiting' ? 'waiting' : e.state === 'working' ? 'doing' : e.state === 'done' ? 'done' : 'inbox';
    if (e.state === 'idle') continue;
    await upsert(env, actor, { external_key: 'hq:' + e.id, venture: routeVenture((e.branch || '') + ' ' + (e.task || '')), title: e.task, source: 'agent HQ status.json ' + e.id + ' (' + e.floor + ')', owner: e.state === 'waiting' ? 'pete' : (e.agent || e.id), state, waiting_on: e.state === 'waiting' ? 'owner' : null, tags: ['agent-hq', e.floor].join(',') }); n++;
  } return { ingested: n };
}


// ---- Google Tasks sync (Cloudflare cron, every 10 min). No-op until the COMPOSIO_API_KEY secret exists. ----
// Pushes Pete's own tasks that are waiting or in progress into the Google list "Venture Control"; pulls ticks and phone-made tasks back.
const COMPOSIO = 'https://backend.composio.dev/api/v3/tools/execute/';
async function gt(env, slug, args) {
  const r = await fetch(COMPOSIO + slug, { method: 'POST', headers: { 'x-api-key': env.COMPOSIO_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ arguments: args, ...(env.COMPOSIO_ACCOUNT ? { connected_account_id: env.COMPOSIO_ACCOUNT } : {}) }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.successful === false) throw new Error(slug + ' ' + r.status + ' ' + JSON.stringify(j).slice(0, 200));
  return j.data && j.data.response_data ? j.data.response_data : (j.data || j);
}
async function meta(env, k, v) { if (v === undefined) { const r = await env.DB.prepare('SELECT v FROM meta WHERE k=?').bind(k).first(); return r ? r.v : null; } await env.DB.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').bind(k, v).run(); }
async function syncGoogle(env, dry) {
  if (!env.COMPOSIO_API_KEY) return { skipped: 'COMPOSIO_API_KEY not set' };
  const list = (await meta(env, 'gtasks_list')) || 'aXdMZ1REZER4ZmpjVGRIUQ'; const since = await meta(env, 'gtasks_since'); const started = now(); const out = { pushed: 0, completed: 0, pulled: 0, closed: 0 };
  // pull: changes made in Google since last run
  const res = await gt(env, 'GOOGLETASKS_LIST_TASKS', { tasklist_id: list, showCompleted: true, showHidden: true, maxResults: 100, ...(since ? { updatedMin: since } : {}) });
  for (const g of (res.tasks || res.items || [])) {
    const row = await env.DB.prepare('SELECT * FROM tasks WHERE gtask_id=?').bind(g.id).first();
    if (row) { if (g.status === 'completed' && row.state !== 'done' && !dry) { await upsert(env, 'google-tasks', { id: row.id, state: 'done' }); out.completed++; } }
    else if (g.status !== 'completed' && g.title && !dry) { const r = await upsert(env, 'google-tasks', { venture: '26.001', title: g.title.replace(/^\[VC\] /, ''), source: 'Google Tasks (phone)', owner: 'pete', state: 'inbox', tags: 'from-phone' }); await env.DB.prepare('UPDATE tasks SET gtask_id=? WHERE id=?').bind(g.id, r.id).run(); out.pulled++; }
  }
  // push: new tasks for Pete, and ticks made in Venture Control
  const want = await env.DB.prepare("SELECT * FROM tasks WHERE owner='pete' AND state IN ('waiting','doing') AND stale=0 AND gtask_id IS NULL ORDER BY (state='waiting') DESC, updated DESC LIMIT 30").all();
  for (const t of want.results) { if (dry) { out.pushed++; continue; } const g = await gt(env, 'GOOGLETASKS_INSERT_TASK', { tasklist_id: list, title: '[VC] ' + t.title.slice(0, 200), notes: (t.state === 'waiting' ? 'Waiting on you. ' : '') + 'Venture Control: ' + t.id + (t.source ? '\n' + t.source : '') }); const gid = (g.task || g).id; if (gid) { await env.DB.prepare('UPDATE tasks SET gtask_id=? WHERE id=?').bind(gid, t.id).run(); out.pushed++; } }
  const done = await env.DB.prepare("SELECT * FROM tasks WHERE state='done' AND gtask_id IS NOT NULL AND done_at > ?").bind(since || '1970').all();
  for (const t of done.results) { if (!dry) { await gt(env, 'GOOGLETASKS_PATCH_TASK', { tasklist_id: list, task_id: t.gtask_id, status: 'completed' }); } out.closed++; }
  if (!dry) await meta(env, 'gtasks_since', started);
  return out;
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(syncGoogle(env, false).then(r => log(env, 'cron', '', 'sync', JSON.stringify(r))).catch(e => log(env, 'cron', '', 'sync-error', String(e.message || e).slice(0, 300)))); },
  async fetch(req, env) {
    const url = new URL(req.url); const me = who(req, env, url);
    if (!me) return new Response('Venture Control. Sign in link needed.', { status: 401, headers: { 'content-type': 'text/plain' } });
    const p = url.pathname; const hdr = {};
    if (!p.startsWith('/api/')) {
      const h = { 'content-type': 'text/html;charset=utf8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:" };
      if (me.setCookie) h['set-cookie'] = `vc=${encodeURIComponent(env.PETE_KEY)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict`;
      if (me.setCookie) return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': h['set-cookie'] } });
      return new Response(PAGE, { headers: h });
    }
    if (req.method !== 'GET' && me.role === 'pete' && req.headers.get('x-vc') !== '1') return J({ error: 'missing x-vc' }, 403); // CSRF guard for the cookie
    try {
      if (p === '/api/state' && req.method === 'GET') return J(await state(env));
      if (p === '/api/tasks' && req.method === 'POST') return J(await upsert(env, me.actor, await req.json()));
      if (p === '/api/deps' && req.method === 'POST') { const b = await req.json(); if (!b.task || !b.blocked_by || !b.reason) return J({ error: 'task, blocked_by and reason required (real dependencies only)' }, 400); await env.DB.prepare('INSERT OR REPLACE INTO deps VALUES(?,?,?)').bind(b.task, b.blocked_by, b.reason).run(); await log(env, me.actor, b.task, 'dep', b.reason); return J({ ok: true }); }
      if (p === '/api/deps' && req.method === 'DELETE') { const b = await req.json(); await env.DB.prepare('DELETE FROM deps WHERE task=? AND blocked_by=?').bind(b.task, b.blocked_by).run(); return J({ ok: true }); }
      if (p === '/api/ingest/status' && req.method === 'POST') return J(await ingestStatus(env, me.actor, await req.json()));
      if (p === '/api/sync' && req.method === 'POST') return J(await syncGoogle(env, url.searchParams.get('dry') === '1'));
      if (p === '/api/events' && req.method === 'POST') { const b = await req.json(); await log(env, me.actor, b.task || '', b.kind || 'note', b.detail || ''); return J({ ok: true }); }
    } catch (e) { return J({ error: String(e.message || e) }, 500); }
    return J({ error: 'not found' }, 404);
  },
};

const PAGE = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Venture Control</title><meta name="theme-color" content="#080808"><meta name="robots" content="noindex">
<style>
:root{--bg:#F3F7F6;--card:#fff;--ink:#0B1F22;--mut:#3F5658;--line:#C5DAD8;--teal:#297B76;--gold:#8B6A15;--red:#D62929;--ok:#207F54;color-scheme:light}
@media(prefers-color-scheme:dark){:root{--bg:#080808;--card:#080D14;--ink:#E8E8E8;--mut:#9AA0A6;--line:#15302F;--teal:#44C0B9;--gold:#E8C56A;--red:#E05C5C;--ok:#3ECF8E;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 'DM Sans',system-ui,sans-serif;padding:0 16px 80px;overflow-x:hidden}
h1{font:700 18px 'Chakra Petch',system-ui,sans-serif;margin:14px 0 2px;letter-spacing:.02em}.sub{font-size:12px;color:var(--mut)}.sub.stale{color:var(--red)}
nav{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--line);margin:10px -16px 12px;padding:0 16px}nav button{background:none;border:0;border-bottom:2px solid transparent;color:var(--mut);font:600 13px 'Chakra Petch',system-ui,sans-serif;padding:10px 12px;white-space:nowrap}nav button.on{color:var(--ink);border-color:var(--teal)}
.fbar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}select,input,button.b{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;font-size:13px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:8px}.t{font-weight:700;overflow-wrap:anywhere}.q{font-size:12px;color:var(--mut);margin-top:3px;overflow-wrap:anywhere}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.pill{font-size:11px;border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--mut)}.pill.w{border-color:var(--gold);color:var(--gold)}.pill.s{border-color:var(--red);color:var(--red)}
button.m{background:none;border:1px solid var(--line);border-radius:999px;color:var(--ink);font-size:12px;padding:3px 10px}button.m:hover{border-color:var(--teal);color:var(--teal)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}.cols h3{font:600 12px 'Chakra Petch',sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:0 0 6px}
.dot{width:9px;height:9px;border-radius:50%;display:inline-block;margin-right:6px}.empty{color:var(--mut);font-size:13px;padding:8px 0}
</style></head><body>
<h1>Venture Control</h1><div class="sub" id="fresh">loading</div>
<nav id="nav"></nav><div class="fbar" id="fb"></div><main id="main"></main>
<script>
const TABS=[['today','Today'],['list','List'],['board','Board'],['deps','Dependencies'],['review','Weekly review'],['archive','Review pile']];
let S={},tab=localStorage.getItem('vc-tab')||'today',fv='',fo='',ft='';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=(p,o)=>fetch(p,Object.assign({headers:{'x-vc':'1','content-type':'application/json'}},o)).then(r=>r.json());
const vn=id=>(S.ventures.find(v=>v.id===id)||{name:id}).name;
async function load(){S=await api('/api/state');draw()}
function age(t){if(!t)return'never';const m=(Date.now()-new Date(t))/6e4;return m<60?Math.round(m)+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago'}
function setState(id,st){api('/api/tasks',{method:'POST',body:JSON.stringify({id,state:st})}).then(load)}
function card(t){const dep=S.deps.filter(d=>d.task===t.id);const btn=(st,l)=>'<button class="m" onclick="setState(\\''+t.id+'\\',\\''+st+'\\')">'+l+'</button>';
return '<div class="card"><div class="t">'+esc(t.title)+'</div>'+(t.quote?'<div class="q">“'+esc(t.quote)+'”</div>':'')+'<div class="row"><span class="pill">'+esc(vn(t.venture))+'</span><span class="pill">'+esc(t.owner)+'</span><span class="pill '+(t.state==='waiting'?'w':'')+'">'+t.state+'</span>'+(t.stale?'<span class="pill s">stale</span>':'')+(t.due?'<span class="pill">due '+esc(t.due)+'</span>':'')+(dep.length?'<span class="pill w">blocked by '+dep.length+'</span>':'')+'</div><div class="row">'+(t.state!=='done'?btn('done','Done'):btn('next','Reopen'))+(t.state!=='doing'?btn('doing','Doing'):'')+(t.state!=='waiting'?btn('waiting','Waiting'):'')+(t.state==='review'||t.stale?btn('next','Keep'):'')+'</div></div>'}
function filt(a){return a.filter(t=>(!fv||t.venture===fv)&&(!fo||t.owner===fo)&&(!ft||(t.tags||'').split(',').includes(ft)))}
function sec(h,a){return '<h3 style="font:600 13px Chakra Petch,sans-serif;margin:14px 0 6px">'+h+' ('+a.length+')</h3>'+(a.length?a.map(card).join(''):'<div class="empty">Nothing here.</div>')}
function draw(){
 const age_=S.lastWrite?(Date.now()-new Date(S.lastWrite))/36e5:1e9;const f=document.getElementById('fresh');f.textContent='Last write '+age(S.lastWrite)+(age_>24?' (older than a day: feeds may be down)':'');f.className='sub'+(age_>24?' stale':'');
 document.getElementById('nav').innerHTML=TABS.map(([k,l])=>'<button class="'+(k===tab?'on':'')+'" onclick="tab=\\''+k+'\\';localStorage.setItem(\\'vc-tab\\',tab);draw()">'+l+'</button>').join('');
 const owners=[...new Set(S.tasks.map(t=>t.owner))].sort(),tags=[...new Set(S.tasks.flatMap(t=>(t.tags||'').split(',')).filter(Boolean))].sort();
 const sel=(id,cur,opts,lab,set)=>'<select onchange="'+set+'=this.value;draw()"><option value="">'+lab+'</option>'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>';
 document.getElementById('fb').innerHTML=(tab==='list'||tab==='board'||tab==='today'||tab==='archive')?sel('v',fv,S.ventures.map(v=>[v.id,v.name]),'All ventures','fv')+sel('o',fo,owners.map(o=>[o,o]),'All owners','fo')+sel('t',ft,tags.map(o=>[o,o]),'All tags','ft'):'';
 const T=filt(S.tasks),m=document.getElementById('main');
 if(tab==='today'){const w=T.filter(t=>t.state==='waiting'&&t.owner==='pete'),d=T.filter(t=>t.state==='doing'),n=T.filter(t=>t.state==='next'&&!t.stale&&t.owner==='pete').slice(0,5);m.innerHTML=sec('Waiting on Pete',w)+sec('In progress now',d.slice(0,8))+sec('Pete\\'s next five',n)}
 if(tab==='list')m.innerHTML=T.filter(t=>t.state!=='done'&&t.state!=='review').map(card).join('')||'<div class="empty">Nothing.</div>';
 if(tab==='board')m.innerHTML='<div class="cols">'+['inbox','next','doing','waiting','blocked','done'].map(s=>'<div><h3>'+s+' ('+T.filter(t=>t.state===s).length+')</h3>'+T.filter(t=>t.state===s).slice(0,30).map(card).join('')+'</div>').join('')+'</div>';
 if(tab==='deps'){const ids=new Set(S.deps.flatMap(d=>[d.task,d.blocked_by]));const by=Object.fromEntries(S.tasks.map(t=>[t.id,t]));m.innerHTML=S.deps.length?S.deps.map(d=>'<div class="card"><div class="t">'+esc((by[d.task]||{}).title||d.task)+'</div><div class="q">cannot start until</div><div class="t">'+esc((by[d.blocked_by]||{}).title||d.blocked_by)+'</div><div class="q">Why: '+esc(d.reason)+'</div></div>').join(''):'<div class="empty">No dependencies recorded. A link is added only when one task truly cannot start without another.</div>'}
 if(tab==='review'){const wk=Date.now()-7*864e5,done=S.tasks.filter(t=>t.done_at&&new Date(t.done_at)>wk),stale=S.tasks.filter(t=>t.stale&&t.state!=='done'),w=S.tasks.filter(t=>t.state==='waiting'&&t.owner==='pete');m.innerHTML=sec('Done this week',done)+sec('Waiting on Pete',w)+sec('Stale (confirm or drop)',stale.slice(0,40))}
 if(tab==='archive')m.innerHTML=sec('Needs your review (other ventures, kept open)',T.filter(t=>t.state==='review'))}
load();setInterval(load,60000);
</script></body></html>`;
