// OWN DATABASE (migration 018): onboarding answers and the founder directory, kept in Vault-It's own database (Supabase, EU), never in a third-party tool.
// Notion was dropped on 29 Nov 2026 (owner: "build on Vault-It's own Database"); onboarding answers are stored against the account "Yes, with notice";
// the directory card shows first name, archetype and level only, opt-in. The browser writes only its own row (row level security on auth.uid()).
// Everything here fails quietly: before migration 018 is applied the table or function does not exist, and onboarding, Profile and the Network tab work as before.
//   viSaveAnswers({ goal | job, source })  remembers the answer on this device (vi_answers_q) and sends it once for the signed-in account (upsert of its own row);
//                                          an answer already sent is not sent again (vi_answers_sent); nothing is asked of the person.
//   viDirectoryPublish() / viDirectoryRemove()  write or delete this account's own directory row; viDirectoryRead() asks vi_directory().
var _VI_GOAL_KEYS = { '0': 'debt', '1': 'savings', '2': 'deposit', '5': 'wealth' };   // the Welcome Quiz's four answers (data-val of each button)
var _viOwnDbMissed = false;   // the server said migration 018 is not there: stop asking for the rest of this page

function _viOwnDbMissing(err, status) {
  if (status === 404) return true;
  if (!err) return false;
  var c = String(err.code || ''), m = String(err.message || '');
  return c === 'PGRST205' || c === 'PGRST202' || c === '42P01' || c === '42883' || /does not exist|could not find the (table|function)|schema cache/i.test(m);
}
// one write to one of this account's own rows: { ok: true } | { missing: true } | { err: 'why' }. op is 'upsert' (row has user_id) or 'delete'.
async function _viOwnDbWrite(table, op, row) {
  var uid = _supaUser && _supaUser.id; if (!uid) return { err: 'not signed in' };
  if (_viOwnDbMissed) return { missing: true };
  var viaClient = async function () {
    var b = _supaClient.from(table);
    var p = op === 'delete' ? b.delete().eq('user_id', uid) : b.upsert(row, { onConflict: 'user_id' });
    return _withTimeout(p.then(function (x) { return x; }, function (e) { return { error: e }; }), 8000, null);
  };
  var r = null;
  if (_supaClient && !_sjsStalled) {
    try { r = await viaClient(); } catch (e) { r = { error: e }; }
    if (r && r.error && /jwt|expired|401/i.test(String(r.error.message || r.error.code || '')) && typeof _refreshAuth === 'function' && await _refreshAuth()) {
      try { r = await viaClient(); } catch (e) { r = { error: e }; }
    }
    if (r && !r.error) return { ok: true };
    if (r && r.error) { if (_viOwnDbMissing(r.error, r.status)) { _viOwnDbMissed = true; return { missing: true }; } return { err: String(r.error.message || r.error.code || 'rejected') }; }
  }
  try {   // supabase-js stalled: straight to the REST API with the saved session token
    var tok = await _freshAccessToken(); if (!tok) return { err: 'not signed in' };
    var del = op === 'delete';
    var res = await fetch(_SUPA_URL + '/rest/v1/' + table + (del ? '?user_id=eq.' + encodeURIComponent(uid) : '?on_conflict=user_id'), {
      method: del ? 'DELETE' : 'POST',
      headers: { 'content-type': 'application/json', apikey: _SUPA_KEY, authorization: 'Bearer ' + tok, prefer: del ? 'return=minimal' : 'resolution=merge-duplicates,return=minimal' },
      body: del ? undefined : JSON.stringify(row) });
    if (res.ok) return { ok: true };
    if (res.status === 404) { _viOwnDbMissed = true; return { missing: true }; }
    var j = null; try { j = await res.json(); } catch (e) {}
    if (_viOwnDbMissing(j, res.status)) { _viOwnDbMissed = true; return { missing: true }; }
    return { err: 'server said ' + res.status };
  } catch (e) { return { err: 'no connection' }; }
}

// ── Onboarding answers (member_answers) ───────────────────────────
function _viAnswerEmail() {
  var u = null; try { u = JSON.parse(localStorage.getItem('vi_user') || 'null'); } catch (e) {}
  return String((u && u.email) || (_supaUser && _supaUser.email) || '').trim().toLowerCase();
}
function viSaveAnswers(part) {
  try {
    if (!part || localStorage.getItem('vi_demo_mode') === 'true') return;
    var q = _lsJSON('vi_answers_q', null), email = _viAnswerEmail(), uid = _supaUser && _supaUser.id || null;
    if (!q || (uid ? q.uid !== uid : q.email !== email)) q = { uid: uid, email: email };
    var goal = part.goal != null ? _VI_GOAL_KEYS[String(part.goal)] : null;
    var job = typeof part.job === 'string' ? part.job.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 120) : '';
    if (goal) q.goal = goal;
    if (job) q.job = job;
    if (!goal && !job) return;
    q.source = part.source === 'profile' ? 'profile' : 'welcome';
    _lsOrig.call(localStorage, 'vi_answers_q', JSON.stringify(q));
    viAnswersFlush();
  } catch (e) {}
}
var _viAnswersBusy = false;
async function viAnswersFlush() {
  if (_viAnswersBusy || !_supaUser || !_supaUser.id) return false;
  var q = _lsJSON('vi_answers_q', null); if (!q) return false;
  var uid = _supaUser.id;
  if (q.uid ? q.uid !== uid : (!q.email || q.email !== String(_supaUser.email || '').trim().toLowerCase())) return false;   // another account's answers stay on their own device record
  var sent = _lsJSON('vi_answers_sent', null); if (!sent || sent.uid !== uid) sent = { uid: uid };
  var row = { user_id: uid }, fresh = false;
  if (q.goal && sent.goal !== q.goal) { row.goal = q.goal; fresh = true; }
  if (q.job && sent.job !== q.job) { row.job = q.job; fresh = true; }
  if (!fresh) return true;
  row.source = q.source === 'profile' ? 'profile' : 'welcome';
  _viAnswersBusy = true;
  try {
    var r = await _viOwnDbWrite('member_answers', 'upsert', row);
    if (r.ok) { if (row.goal) sent.goal = row.goal; if (row.job) sent.job = row.job; _lsOrig.call(localStorage, 'vi_answers_sent', JSON.stringify(sent)); return true; }
  } catch (e) {} finally { _viAnswersBusy = false; }
  return false;   // not applied yet, or no connection: kept on this device, tried again at the next sign-in or save
}

// ── Founder directory (member_directory, read through vi_directory()) ─────
function _viDirCard() {   // this account's card, from the app's own values: first name, archetype, Wealth Roadmap level
  var u = {}; try { u = JSON.parse(localStorage.getItem('vi_user') || '{}') || {}; } catch (e) {}
  var clean = function (s, n) { return String(s || '').replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, n); };
  var first = clean(String(u.name || '').trim().split(/\s+/)[0], 40);
  var arch = clean(String(u.saveArch || u.spendArch || '').replace(/^[^A-Za-z]+/, ''), 40);
  var lv = 1; try { lv = Math.max(1, Math.min(99, parseInt(wrLevel(wrTotalXp()).n, 10) || 1)); } catch (e) {}
  return { first_name: first, archetype: arch || null, level: lv };
}
async function viDirectoryPublish() {
  var c = _viDirCard(); if (!c.first_name) return { err: 'name' };
  return _viOwnDbWrite('member_directory', 'upsert', { user_id: _supaUser && _supaUser.id, first_name: c.first_name, archetype: c.archetype, level: c.level, opted_in: true });
}
async function viDirectoryRemove() { return _viOwnDbWrite('member_directory', 'delete'); }
async function viDirectoryRead() {   // [{ first_name, archetype, level }] or null when it cannot be read (not signed in, no 018 yet, no connection)
  if (!_supaUser || !_supaUser.id || _viOwnDbMissed) return null;
  var r = null; try { r = await _withTimeout(_rpc('vi_directory', {}), 9000, null); } catch (e) {}
  if (!r || r.error) { if (r && r.error && _viOwnDbMissing(r.error)) _viOwnDbMissed = true; return null; }
  return Array.isArray(r.data) ? r.data : null;
}
