// Own database in the app (v0.96 Part F; migration 018, tests/test_018.mjs for the server side). Owner, 29 Nov 2026: "drop notion completely, build on Vault-It's
// own Database, setting it up for max utility"; answers: onboarding answers in our own database "Yes, with notice"; the directory card shows first name, archetype
// and level only, opt-in. With a stand-in Supabase that records every write to member_answers and member_directory and answers vi_directory():
//   1  the Welcome Quiz: one upsert of the goal into the account's own row (user_id, goal, source) after sign-in, once (not again on finishing), nothing else in it
//   2  migration 018 not applied (table missing): onboarding finishes as always, no page errors, no repeat requests; the answer is kept on this device
//   3  the Profile Form: the job is upserted once with source "profile"; the same job again is not sent again; the goal is not touched
//   4  the founder directory: the empty state reads "The founder directory is coming soon."; the opt-in writes first name, archetype and level for the account's own
//      row and no email; opting out deletes that row; a refused write leaves the switch where it was; no name = no card; signed out = nothing sent
//   5  the grid shows name, archetype and Level only (no email, no figures), and renders a hostile name as text
//   6  the directory read fails quietly when 018 is missing: the empty state, no page errors
//   7  an opt-in kept on this device for another account opens nothing and writes nothing
//   8  the privacy notice says what is stored and no longer names Notion; no "notion" is left in src/, the built page or the edge functions (only the one dropped note)
//   9  the FCA line stays visible on the Network tab
// Run: node tests/test_own_db.js
const fs = require('fs'), path = require('path');
const vi = require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
vi.planStub(null);
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '11111111-1111-4111-8111-111111111111';
const PAID = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: new Date(Date.now() + 300 * 864e5).toISOString(), is_beta: true, stripe_synced_at: new Date().toISOString(), tier: 'pioneer', billing: 'year', pro_kept: false };   // a paying account: the card wall stays out of the way
// o.missing: 'tables' (018 not applied: member_* writes and vi_directory answer "does not exist") | 'refuse' (a write is refused with a server error) | null
const MOCK = (o) => `
  window.__prof = ${JSON.stringify(PAID)}; window.__calls = []; window.__rpc = []; window.__dir = ${JSON.stringify(o.dir || [])}; window.__mode = ${JSON.stringify(o.missing || null)};
  window.__sess = ${o.signedOut ? 'null' : `{ user: { id: '${UID}', email: 't@t.com', created_at: new Date().toISOString() } }`};
  const MISSING = { code: 'PGRST205', message: "Could not find the table 'public.member_answers' in the schema cache" };
  const write = (t, op, row) => { window.__calls.push({ t, op, row: row || null }); const m = window.__mode;
    if (m === 'tables') return Promise.resolve({ error: MISSING, status: 404 });
    if (m === 'refuse' && op === 'delete') return Promise.resolve({ error: { code: '42501', message: 'permission denied' }, status: 403 });
    return Promise.resolve({ error: null, status: 201 }); };
  const answer = (t, cols) => {
    if (t === 'profiles' && cols !== 'stripe_synced_at' && cols !== '*') return { data: window.__prof, error: null };
    if (t === 'profiles') return { data: cols === '*' ? window.__prof : [], error: null };
    return { data: [], error: null };
  };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; },
    upsert(row) { return write(t, 'upsert', row); }, delete() { return { eq: () => write(t, 'delete') }; },
    then(res, rej) { return Promise.resolve(answer(t, this.cols)).then(res, rej); } }; return q; };
  const rpc = async (fn) => {
    window.__rpc.push(fn);
    if (fn === 'vi_directory') return window.__mode === 'tables' ? { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.vi_directory without parameters in the schema cache' } } : { data: window.__dir, error: null };
    if (fn === 'vi_free_access') return { data: [{ free: false, until: null }], error: null };
    return { data: [], error: null };
  };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: window.__sess } }), signOut: async () => ({}), refreshSession: async () => ({ data: { session: window.__sess } }), verifyOtp: async () => ({ error: { message: 'x' } }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) }, rpc, from: qb }) }; }, set() {} });`;
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  if (!o.signedOut) { localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', 't@t.com'); }
  localStorage.setItem('vi_user', JSON.stringify(o.fresh ? { email: 't@t.com' } : { name: o.name === undefined ? 'Alex Smith' : o.name, email: 't@t.com', goal: '2', logins: 3, saveArch: '🐿️ The Squirrel', job: '' }));
  if (!o.fresh) localStorage.setItem('vi_tour_done', 'done');
  if (o.optin) { localStorage.setItem('vi_network_optin', 'true'); localStorage.setItem('vi_network_optin_uid', o.optin); }
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o, w) => {
    const ctx = await b.newContext({ viewport: { width: w || 1100, height: (w || 1100) < 700 ? 844 : 900 } });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg/, (r) => r.abort());   // never the real services
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(MOCK(o)); await p.addInitScript(seed, o);
    await p.goto(APP); await p.waitForTimeout(o.wait || 2500);
    return p;
  };
  const calls = (p, t) => p.evaluate((t) => window.__calls.filter((c) => !t || c.t === t), t);
  const grid = (p) => p.evaluate(() => { const g = document.getElementById('nw-community-grid'); return { text: g ? g.innerText : '', html: g ? g.innerHTML : '', chips: g ? g.querySelectorAll('.nw-profile-chip').length : 0, img: g ? g.querySelectorAll('img').length : 0 }; });
  const toTab = async (p) => { await p.evaluate(() => showTab('network')); await p.waitForTimeout(900); };

  // ── 1 and 2 the Welcome Quiz ──
  for (const w of [1100, 390]) {
    const T = w + ': ';
    let p = await open({ fresh: true }, w);
    ok(await p.evaluate(() => !!document.getElementById('welcome-overlay') && getComputedStyle(document.getElementById('welcome-overlay')).display !== 'none'), T + '1 a new account meets the welcome questions');
    await p.click('#w-opts .welcome-opt[data-val="2"]'); await p.click('#wz-s1 .welcome-cta'); await p.waitForTimeout(900);
    let c = await calls(p, 'member_answers');
    ok(c.length === 1 && c[0].op === 'upsert' && JSON.stringify(Object.keys(c[0].row).sort()) === JSON.stringify(['goal', 'source', 'user_id']) && c[0].row.goal === 'deposit' && c[0].row.source === 'welcome' && c[0].row.user_id === UID,
      T + '1 one upsert of the goal into the account\'s own row, with nothing else in it (' + JSON.stringify(c) + ')');
    await p.click('#wz-s2 .wz-skip'); await p.waitForTimeout(250); await p.click('#w-finish'); await p.waitForTimeout(1800);
    c = await calls(p, 'member_answers');
    ok(c.length === 1, T + '1 finishing the questions does not send it again (' + c.length + ')');
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('welcome-overlay')).display === 'none'), T + '1 onboarding finished and the app opened');
    ok(!/t@t\.com|"name"/.test(JSON.stringify((await calls(p)).filter((x) => /^member_/.test(x.t)))), T + '1 no email and no name in anything sent to the new tables');
    await p.context().close();

    p = await open({ fresh: true, missing: 'tables' }, w);
    await p.click('#w-opts .welcome-opt[data-val="0"]'); await p.click('#wz-s1 .welcome-cta'); await p.waitForTimeout(900);
    await p.click('#wz-s2 .wz-skip'); await p.waitForTimeout(250); await p.click('#w-finish'); await p.waitForTimeout(1800);
    c = await calls(p, 'member_answers');
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('welcome-overlay')).display === 'none'), T + '2 without migration 018 onboarding still finishes and the app opens');
    ok(c.length === 1, T + '2 one try, no repeat requests (' + c.length + ')');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('vi_answers_q') || 'null')).then((q) => q && q.goal === 'debt'), T + '2 the answer is kept on this device for when the table exists');
    ok(await p.evaluate(() => localStorage.getItem('vi_answers_sent')) === null, T + '2 it is not marked as sent');
    await p.context().close();
  }

  // ── 3 the Profile Form ──
  {
    const p = await open({});
    const setJob = (job) => p.evaluate((j) => { document.getElementById('sb-profile-job').value = j; saveProfile(); }, job);
    await setJob('Nurse'); await p.waitForTimeout(700);
    let c = await calls(p, 'member_answers');
    ok(c.length === 1 && JSON.stringify(c[0].row) === JSON.stringify({ user_id: UID, job: 'Nurse', source: 'profile' }), '3 the job is upserted once, as source profile, with no goal in it (' + JSON.stringify(c) + ')');
    await setJob('Nurse'); await p.waitForTimeout(500);
    ok((await calls(p, 'member_answers')).length === 1, '3 the same job saved again is not sent again');
    await setJob('Midwife'); await p.waitForTimeout(500);
    c = await calls(p, 'member_answers');
    ok(c.length === 2 && c[1].row.job === 'Midwife' && c[1].row.goal === undefined, '3 a changed job is sent (and only the job)');
    await p.context().close();
  }

  // ── 4 the founder directory: opt in and out ──
  for (const w of [1100, 390]) {
    const T = w + ': ';
    const p = await open({}, w); await toTab(p);
    let g = await grid(p);
    ok(g.chips === 0 && /The founder directory is coming soon\./.test(g.text), T + '4 nobody has opted in: the empty state reads "The founder directory is coming soon."');
    ok(await p.evaluate(() => window.__rpc.includes('vi_directory')), T + '4 the grid asked the server (vi_directory)');
    await p.click('#nw-optin-toggle'); await p.waitForTimeout(700);
    let c = await calls(p, 'member_directory');
    ok(c.length === 1 && c[0].op === 'upsert' && JSON.stringify(Object.keys(c[0].row).sort()) === JSON.stringify(['archetype', 'first_name', 'level', 'opted_in', 'user_id']), T + '4 opting in writes exactly user_id, first_name, archetype, level, opted_in (' + JSON.stringify(c) + ')');
    ok(c[0].row.first_name === 'Alex' && c[0].row.archetype === 'The Squirrel' && c[0].row.opted_in === true && c[0].row.user_id === UID && Number.isInteger(c[0].row.level) && c[0].row.level >= 1, T + '4 first name only ("Alex", not "Alex Smith"), archetype without its emoji, the app\'s own level (' + c[0].row.level + ')');
    ok(!/t@t\.com|@/.test(JSON.stringify(c[0].row)), T + '4 no email in the card');
    ok(await p.evaluate(() => localStorage.getItem('vi_network_optin') === 'true' && /first name, archetype and level/.test(document.getElementById('nw-optin-msg').textContent)), T + '4 the switch is on and says what is shown');
    await p.click('#nw-optin-toggle'); await p.waitForTimeout(700);
    c = await calls(p, 'member_directory');
    ok(c.length === 2 && c[1].op === 'delete', T + '4 opting out deletes the row (' + c.map((x) => x.op).join(',') + ')');
    ok(await p.evaluate(() => localStorage.getItem('vi_network_optin') === 'false' && /private/.test(document.getElementById('nw-optin-msg').textContent)), T + '4 the switch is off and says it is private');
    await p.context().close();
  }
  {
    // a refused removal leaves the switch on (the card may still show), a refused opt-in is not reported as done
    const p = await open({ missing: 'refuse', optin: UID }); await toTab(p);
    ok(await p.evaluate(() => localStorage.getItem('vi_network_optin') === 'true'), '4 an account that opted in is shown as opted in');
    await p.click('#nw-optin-toggle'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => localStorage.getItem('vi_network_optin') === 'true') && (await calls(p, 'member_directory')).some((x) => x.op === 'delete'), '4 a removal the server refused leaves the switch on, so the screen never says "private" while the card shows');
    await p.context().close();
    const q = await open({ name: '' }); await toTab(q);
    await q.click('#nw-optin-toggle'); await q.waitForTimeout(500);
    ok((await calls(q, 'member_directory')).length === 0 && await q.evaluate(() => localStorage.getItem('vi_network_optin') !== 'true'), '4 no name: no card is written and the switch stays off');
    await q.context().close();
    const s = await open({ signedOut: true }); await toTab(s);
    await s.evaluate(() => document.getElementById('nw-optin-toggle').click()); await s.waitForTimeout(500);
    ok((await calls(s)).length === 0 && await s.evaluate(() => localStorage.getItem('vi_network_optin') !== 'true'), '4 signed out: nothing is sent and the switch stays off');
    await s.context().close();
    const m = await open({ missing: 'tables' }); await toTab(m);
    await m.click('#nw-optin-toggle'); await m.waitForTimeout(700);
    ok(await m.evaluate(() => localStorage.getItem('vi_network_optin') === 'true'), '4 without migration 018 the choice is kept on this device and nothing breaks');
    await m.context().close();
  }

  // ── 5 the grid ──
  for (const w of [1100, 390]) {
    const T = w + ': ';
    const p = await open({ dir: [{ first_name: 'Dee', archetype: 'The Investor', level: 5 }, { first_name: '<img src=x onerror="window.__x=1">Bo', archetype: null, level: 2 }, { first_name: 'Cal', archetype: 'The Sniper', level: 1, email: 'secret@example.com', net_worth: 123456 }] }, w); await toTab(p);
    const g = await grid(p);
    ok(g.chips === 3, T + '5 three cards (' + g.chips + ')');
    ok(/Dee/.test(g.text) && /The Investor/.test(g.text) && /Level 5/.test(g.text) && /Level 2/.test(g.text) && /Level 1/.test(g.text), T + '5 name, archetype and level on the cards (' + g.text.replace(/\n+/g, ' | ') + ')');
    ok(!/@|secret|123456|£/.test(g.text + g.html), T + '5 no email and no figure, even if the server sent one');
    ok(g.img === 0 && (await p.evaluate(() => window.__x)) === undefined && /<img src=x/.test(g.text), T + '5 a hostile name is shown as text, nothing runs');
    ok(!/coming soon/.test(g.text), T + '5 the empty state is gone once there are cards');
    await p.context().close();
  }

  // ── 6 the read without migration 018 ──
  { const p = await open({ missing: 'tables' }); await toTab(p); const g = await grid(p);
    ok(g.chips === 0 && /The founder directory is coming soon\./.test(g.text), '6 without migration 018 the grid shows the empty state'); await p.context().close(); }

  // ── 7 another account's opt-in ──
  { const p = await open({ optin: 'someone-else' }); await toTab(p);
    ok(await p.evaluate(() => /private/.test(document.getElementById('nw-optin-msg').textContent)), '7 an opt-in kept for another account shows as off');
    ok((await calls(p, 'member_directory')).length === 0, '7 and writes nothing to the directory'); await p.context().close(); }

  // ── 8 the privacy notice and no Notion ──
  {
    const p = await open({});
    const t = await p.evaluate(() => { showPrivacy(); const m = document.getElementById('legal-modal'); return m ? m.innerText : ''; });
    ok(/set-up answers/i.test(t) && /own database/i.test(t) && /Supabase, EU/.test(t) && /improve Vault-It/.test(t), '8 the privacy notice says set-up answers are stored with the account in our own database, to improve Vault-It');
    ok(/Founder directory/.test(t) && /first name/.test(t) && /archetype/.test(t) && /level/.test(t) && /only if you switch it on/i.test(t) && /Never your email address or any figure/.test(t), '8 and that the directory shows first name, archetype and level, only on opt-in, never an email or a figure');
    ok(!/notion/i.test(t) && /last updated 8 December 2026/.test(t), '8 no Notion in it; dated 8 December 2026 (Vault-It Ltd wording)');
    await p.context().close();
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
    const files = [...walk(path.join(vi.ROOT, 'src')), ...walk(path.join(vi.ROOT, 'supabase', 'functions')), path.join(vi.ROOT, 'index.html'), path.join(vi.ROOT, 'worker', 'index.mjs'), path.join(vi.ROOT, 'landing.html')].filter((f) => fs.existsSync(f) && !/\.(png|jpe?g|webp|woff2?|glb|ico|gif)$/i.test(f));
    const hits = []; for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (/notion/i.test(l)) hits.push(path.relative(vi.ROOT, f) + ':' + (i + 1) + ' ' + l.trim().slice(0, 80)); });
    const allowed = (h) => /dropped on 29 Nov 2026/.test(h) || h.startsWith("worker/index.mjs:");   // the one "dropped" note in own-db.js (and its copy in the built page), and the worker comment about policy history
    ok(hits.every(allowed) && hits.length <= 3, '8 no "notion" in src/, the built page or the edge functions beyond the dropped note and the worker comment (' + JSON.stringify(hits.filter((h) => !allowed(h))) + ')');
    ok(!/syncToNotion|_syncNetworkOptIn|openNetworkProfile|api\.notion/.test(fs.readFileSync(path.join(vi.ROOT, 'index.html'), 'utf8')), '8 no Notion function or host is left in the built page');
  }

  // ── 9 the FCA line ──
  { const p = await open({}); await toTab(p);
    ok(await p.evaluate(() => /Not regulated by the FCA\. Not financial advice\./.test(document.body.innerText)), '9 the FCA line is visible on the Network tab'); await p.context().close(); }

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: script error', e.message); process.exit(1); });
