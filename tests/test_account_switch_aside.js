// Account switch on one device keeps each account's data to itself (owner, 28 Nov 2026: "ensure that all my personal emails use to test hold
// separate data and treated as a new user going forward"; standing rule: never clear data on a user's device). The account-switch question
// (_guardAccountSwitch, test_switch_person_google.js) used to answer Continue by deleting the previous account's data from the device,
// unsent changes and Wealth Inventory photos included. Now it puts that data aside, out of view, and brings it back when that account returns.
// Stand-in accounts only (example.com); Supabase is a stand-in that records every read and write.
//   1  A (figures, name, an API key, an unsent change, a photo) is signed out; B signs in on the same browser and says Continue: B is a new
//      user (the welcome questions, a blank vault), and nothing of A is in view, on screen or in any key the app reads
//   2  A's data is still on the device, aside, and the photo is still stored; the question says it is kept, not lost
//   3  on B's restarted page nothing of A is uploaded under B
//   4  B saves figures; A signs back in on the same browser: A's figures, name, key and unsent change are back, B's are aside, and A's unsent
//      change uploads to A's account with nothing of B in it
//   5  deleting the account on this device (_wipeDeviceData) does not delete another account's data kept aside
//   6  storage too full to put A aside while A has unsent changes: nothing is removed, B is signed out again, and the person is told why
// Run: node tests/test_account_switch_aside.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

const SB = 'sb-test-auth-token';   // a made-up sign-in token key (any sb-… key is kept by the switch)
const ALICE = { vi_user: JSON.stringify({ name: 'Alice', email: 'alice@example.com', phone: '07000' }), vi_last_email: 'alice@example.com',
  vi_session: JSON.stringify({ email: 'alice@example.com', expiry: 0 }),   // signed out: the session has run out, the data is still here
  pos_ov1: JSON.stringify({ income: [{ n: 'Pay', amount: 3000 }], expenses: [] }), meshy_api_key: 'msy_alice', vi_dirty: '["pos_ov1"]', vi_ts: JSON.stringify({ pos_ov1: Date.now() }) };
ALICE[SB] = JSON.stringify({ access_token: 'bob.jwt' });

async function device(b, seed, init) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|challenges\.cloudflare\.com|supabase\.co|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); p._errs = []; p._navs = 0; p.on('pageerror', e => p._errs.push(e.message)); p.on('framenavigated', f => { if (f === p.mainFrame()) p._navs++; });
  p.on('dialog', d => { p._dialogs = (p._dialogs || []).concat(d.message()); d.accept().catch(() => {}); });
  if (init) await p.addInitScript(init);
  await p.addInitScript((seed) => { if (window.name === '__seeded') return; window.name = '__seeded'; localStorage.setItem('vi_declined_demo', 'true'); for (const k in seed) localStorage.setItem(k, seed[k]); }, seed);
  await p.goto(APP); await p.waitForTimeout(2500);
  return p;
}
// a stand-in for supabase-js (as in test_switch_person_google.js): reads and writes recorded on window._cloud, the auth-state callback on window._authCb
const fake = (p) => p.evaluate(() => { window._cloud = { reads: 0, writes: [], signOuts: 0 };
  window._fakeClient = { auth: { getSession: async () => ({ data: { session: window._fakeSession || null } }),
      onAuthStateChange: (cb) => { window._authCb = cb; return { data: { subscription: { unsubscribe() {} } } }; }, signOut: async () => { window._cloud.signOuts++; return {}; } },
    from: (t) => ({ upsert: async (rows) => { window._cloud.writes.push({ t: t, rows: JSON.stringify(rows) }); return {}; },
      select: () => { window._cloud.reads++; const r = Promise.resolve({ data: [] }); r.eq = () => { const q = Promise.resolve({ data: [] }); q.maybeSingle = async () => ({ data: null }); q.single = async () => ({ data: null }); q.eq = r.eq; return q; }; return r; } }),
    rpc: async () => ({ data: [], error: null }),
    functions: { invoke: async () => ({ data: null }) } };
  window.supabase = { createClient: () => window._fakeClient }; _initSupabase(); return true; });
const sess = (id, email, t) => ({ user: { id: id, email: email, last_sign_in_at: t, app_metadata: { provider: 'email' } } });
// what the app can read: every key that is not a sign-in token or an account kept aside, and the page text
const view = (p) => p.evaluate(() => {
  const inView = {}, aside = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-/.test(k)) continue; (k.indexOf('vi_aside:') === 0 ? aside : inView)[k] = localStorage.getItem(k); }
  const vis = (id) => { const e = document.getElementById(id); return !!(e && getComputedStyle(e).display !== 'none'); };
  return { inView, aside, text: document.body.innerText, welcome: vis('welcome-overlay'), login: vis('login-overlay'), last: localStorage.getItem('vi_last_email'),
    supa: (typeof _supaUser !== 'undefined' && _supaUser) ? _supaUser.email : null, cloud: window._cloud || null };
});
const photo = (p, put) => p.evaluate((put) => put ? invPut('777', ['data:image/png;base64,QUxJQ0U=']).then(() => true, (e) => String(e)) : invGet('777').then((f) => f.length, (e) => String(e)), put);
const blob = (o) => JSON.stringify(o);

(async () => {
  const b = await chromium.launch();

  // ── 1 to 3: A is signed out, B signs in on the same browser and says Continue ──
  let p = await device(b, ALICE);
  ok((await photo(p, true)) === true, 'setup: A has a Wealth Inventory photo stored on the device');
  await fake(p);
  const n0 = p._navs;
  await p.evaluate((s) => { window.confirm = (m) => { sessionStorage.setItem('__ask', m); return true; }; window._authCb('SIGNED_IN', s); }, sess('u-bob', 'bob@example.com', '2026-11-29T10:00:00Z'));
  await p.waitForTimeout(4500);
  const ask = await p.evaluate(() => sessionStorage.getItem('__ask') || '');
  ok(p._navs > n0, '1 Continue restarts the page as B');
  let v = await view(p);
  ok(!/"n":"Pay"|Alice|07000|msy_alice/.test(blob(v.inView)) && !/Alice|07000|msy_alice/.test(v.text), '1 nothing of A is in view: no figures, name, phone or key in any key the app reads, nor on screen (' + Object.keys(v.inView).join(',') + ')');
  ok(v.last === 'bob@example.com' && v.welcome && !v.login, '1 B is treated as a new user: signed in as B, on the welcome questions (' + JSON.stringify({ last: v.last, welcome: v.welcome, login: v.login }) + ')');
  ok(!v.inView.pos_ov1 || !/Pay/.test(v.inView.pos_ov1), '1 B\'s budget is blank');
  // 2
  const A = (k) => v.aside['vi_aside:' + encodeURIComponent('alice@example.com') + ':' + k] || '';
  ok(/"n":"Pay"/.test(A('pos_ov1')) && A('meshy_api_key') === 'msy_alice' && /"name":"Alice"/.test(A('vi_user')) && /pos_ov1/.test(A('vi_dirty')), '2 A\'s figures, profile, key and unsent-change list are still on the device, aside (' + Object.keys(v.aside).length + ' keys aside)');
  ok(Object.keys(v.aside).every((k) => k.indexOf('vi_aside:' + encodeURIComponent('alice@example.com') + ':') === 0), '2 everything aside is filed under A\'s address');
  ok((await photo(p, false)) === 1, '2 A\'s photo is still stored on the device (not cleared)');
  ok(/alice@example\.com/.test(ask) && /bob@example\.com/.test(ask) && /never uploaded/.test(ask) && /kept/.test(ask) && !/lost|removes it/.test(ask), '2 the question names both addresses and says A\'s data, unsent changes too, is kept, not lost (' + ask.replace(/\n+/g, ' ').slice(0, 160) + ')');
  // 3 the restarted page signs B in and syncs: nothing of A goes up under B
  await fake(p);
  await p.evaluate(async (s) => { window.confirm = () => { throw new Error('should not ask again'); }; await window._authCb('SIGNED_IN', s); try { await _flushDirty(); } catch (e) {} }, sess('u-bob', 'bob@example.com', '2026-11-29T10:00:00Z'));
  await p.waitForTimeout(1500);
  v = await view(p);
  ok(v.supa === 'bob@example.com' && !v.cloud.writes.some((w) => /Pay|Alice|07000|msy_alice|vi_aside/.test(w.rows)), '3 B is signed in with no question, and nothing of A is uploaded under B (' + v.cloud.writes.length + ' write(s))');

  // ── 4: B saves figures, then A signs back in on the same browser ──
  await p.evaluate(() => { localStorage.setItem('vi_user', JSON.stringify({ name: 'Bobby', email: 'bob@example.com' })); localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ n: 'Bob job', amount: 2100 }], expenses: [] })); });
  await p.evaluate(() => { _supaUser = null; });   // B signs out (the session ends; B's data stays, as sign-out leaves it)
  const n1 = p._navs;
  await p.evaluate((s) => { window.__asks = []; window.confirm = (m) => { window.__asks.push(m); return true; }; window._authCb('SIGNED_IN', s); }, sess('u-alice', 'alice@example.com', '2026-11-29T10:05:00Z'));
  await p.waitForTimeout(4500);
  ok(p._navs > n1, '4 A signing back in is asked about B\'s data and restarts the page');
  v = await view(p);
  const ov = (() => { try { return JSON.parse(v.inView.pos_ov1 || 'null'); } catch (e) { return null; } })();
  ok(ov && ov.income && ov.income[0] && ov.income[0].n === 'Pay' && ov.income[0].amount === 3000, '4 A\'s budget is back: Pay £3,000 (' + (v.inView.pos_ov1 || 'none') + ')');
  ok(/"name":"Alice"/.test(v.inView.vi_user || '') && v.inView.meshy_api_key === 'msy_alice' && v.last === 'alice@example.com', '4 A\'s profile and key are back, and the device is A\'s again');
  ok(/pos_ov1/.test(v.inView.vi_dirty || ''), '4 A\'s unsent change is still marked to upload (' + (v.inView.vi_dirty || 'none') + ')');
  ok(!/Bob job|Bobby/.test(blob(v.inView) + v.text), '4 nothing of B is in view for A');
  ok(/Bob job/.test(blob(v.aside)) && Object.keys(v.aside).every((k) => k.indexOf('vi_aside:' + encodeURIComponent('bob@example.com') + ':') === 0), '4 B\'s data is aside, under B\'s address; A has nothing left aside');
  ok((await photo(p, false)) === 1, '4 A\'s photo is there for A');
  await fake(p);
  await p.evaluate(async (s) => { window.confirm = () => { throw new Error('should not ask again'); }; await window._authCb('SIGNED_IN', s); try { await _flushDirty(); } catch (e) {} }, sess('u-alice', 'alice@example.com', '2026-11-29T10:05:00Z'));
  await p.waitForTimeout(1500);
  v = await view(p);
  ok(v.cloud.writes.some((w) => /"n":"Pay"/.test(w.rows)) && !v.cloud.writes.some((w) => /Bob job|Bobby|vi_aside/.test(w.rows)), '4 A\'s unsent change uploads to A\'s account, with nothing of B in it (' + v.cloud.writes.length + ' write(s))');
  // 5 deleting an account on this device leaves other accounts' data aside alone
  await p.evaluate(() => _wipeDeviceData(false));
  v = await view(p);
  ok(/Bob job/.test(blob(v.aside)) && !v.inView.pos_ov1, '5 _wipeDeviceData (account deletion) removes the signed-in account\'s data and keeps another account\'s data aside');
  ok(p._errs.length === 0, '1-5 no page errors' + (p._errs.length ? ': ' + p._errs.join(' | ') : ''));
  await p.context().close();

  // ── 6: storage too full to put A aside, and A has unsent changes ──
  p = await device(b, ALICE, () => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__full && String(k).indexOf('vi_aside:') === 0) { const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; } return set.call(this, k, v); }; });
  await fake(p);
  const n2 = p._navs;
  await p.evaluate((s) => { window.__full = true; window.__alerts = []; window.alert = (m) => window.__alerts.push(m); window.confirm = () => true; window._authCb('SIGNED_IN', s); }, sess('u-bob', 'bob@example.com', '2026-11-29T11:00:00Z'));
  await p.waitForTimeout(1500);
  v = await view(p);
  const al = await p.evaluate(() => window.__alerts || []);
  ok(p._navs === n2 && /"n":"Pay"/.test(v.inView.pos_ov1 || '') && /Alice/.test(v.inView.vi_user || '') && v.inView.meshy_api_key === 'msy_alice' && Object.keys(v.aside).length === 0, '6 nothing is removed or half moved when A cannot be put aside');
  ok(v.supa === null && v.cloud.signOuts >= 1 && v.cloud.writes.length === 0, '6 B is signed out again and nothing is uploaded');
  ok(al.length === 1 && /never uploaded/.test(al[0]) && /Nothing was removed/.test(al[0]), '6 the person is told why (' + (al[0] || 'no message').slice(0, 120) + ')');
  ok(p._errs.length === 0, '6 no page errors' + (p._errs.length ? ': ' + p._errs.join(' | ') : ''));
  await p.context().close();

  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: script error', e.message); process.exit(1); });
