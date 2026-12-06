// Migration 022 (written as 016, renumbered: live 016 to 021 are the release line's) on a real Postgres (pglite): free debt help access by partner code (owner, 3 Dec 2026: "for those coming for debt
// advice ... they can use the tool for free, but just the dashboard, budgeting and debt tabs"; decided: partner code, no card;
// docs/briefs/FREE_DEBT_HELP_ACCESS.md). Good code, wrong code, switched-off code, too many tries, the browser cannot write the
// columns or read the codes, a paid plan wins, and switching a code off keeps access already given.
// Run: node tests/test_022.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
const U = '11111111-1111-1111-1111-111111111111', V = '22222222-2222-2222-2222-222222222222', W = '33333333-3333-3333-3333-333333333333', X = '44444444-4444-4444-4444-444444444444';
// auth.uid() answers whoever the test says is signed in (test.uid), as Supabase answers from the caller's token
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;`);
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ' — ' + e.message); return false; } };
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql']) await run(f);
const grants = `grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role; revoke all on public.stripe_events from anon, authenticated; revoke all on public.auth_rate from anon, authenticated;`;
await db.exec(grants);
const q = async (s, p) => (await db.query(s, p)).rows;
const prof = async (id) => (await q('select * from public.profiles where id = $1', [id]))[0];
await db.exec(`insert into auth.users values ('${U}','u@example.com'), ('${V}','v@example.com'), ('${W}','w@example.com'), ('${X}','x@example.com');
  update public.profiles set is_pioneer = true, plan = 'monthly', tier = 'vaulter', billing = 'month' where id = '${V}';`);   // V pays for Vaulter

ok(await run('022_free_debt_help.sql'), 'migration 022 runs');
ok(await run('022_free_debt_help.sql'), 'the migration can be run twice');
await db.exec(grants + ' revoke all on public.partner_codes from anon, authenticated;');   // as Supabase's default grants would be, then 022's own revoke

// the codes the owner may switch on later are there, switched off
const seeds = await q(`select code, partner, active from public.partner_codes order by code`);
ok(seeds.length >= 2 && seeds.every((r) => r.active === false), 'seeded codes are created switched off until a charity agrees (' + seeds.map((r) => r.code + ':' + r.active).join(', ') + ')');
// the test's own codes (the owner adds real ones by hand)
await db.exec(`insert into public.partner_codes(code, partner, active) values ('TESTHELP', 'Test Charity', true), ('OLDHELP', 'Old Charity', false) on conflict (code) do update set active = excluded.active, partner = excluded.partner`);

const as = async (uid, role, sql, params) => {
  await db.exec(`set test.uid = '${uid || ''}'; set role ${role}`);
  try { return { rows: (await db.query(sql, params)).rows }; } catch (e) { return { err: e.message }; } finally { await db.exec('reset role; reset test.uid'); }
};
const redeem = async (uid, code) => { const r = await as(uid, 'authenticated', 'select public.redeem_partner_code($1) r', [code]); return r.err ? { status: 'error:' + r.err } : r.rows[0].r; };

// nobody in the browser can read or list the codes
let r = await as(U, 'authenticated', 'select * from public.partner_codes');
ok(!!r.err || r.rows.length === 0, 'a signed-in browser cannot list the partner codes (' + (r.err ? 'refused' : r.rows.length + ' rows') + ')');
r = await as(null, 'anon', 'select * from public.partner_codes');
ok(!!r.err || r.rows.length === 0, 'nor can a signed-out one');
// signed-out callers cannot redeem
r = await as(null, 'anon', 'select public.redeem_partner_code($1) r', ['TESTHELP']);
ok(!!r.err, 'a signed-out caller cannot redeem a code');

// wrong code
let a = await redeem(U, 'NOPE1234');
ok(a.status === 'wrong' && (await prof(U)).free_access === null, 'a wrong code says so and gives nothing (' + a.status + ')');
// switched-off code
a = await redeem(U, 'OLDHELP');
ok(a.status === 'off' && (await prof(U)).free_access === null, 'a switched-off code says so and gives nothing (' + a.status + ')');
// good code, typed loosely
a = await redeem(U, '  testhelp ');
let p = await prof(U);
ok(a.status === 'ok' && a.partner === 'Test Charity', 'a good code (any case, spaces round it) is accepted and names the partner (' + JSON.stringify(a) + ')');
ok(p.free_access === 'Test Charity' && p.free_access_at !== null, 'the account now has free access, via the partner, with the time it was given');
ok(p.is_pioneer === false && p.tier === null && p.plan === null, 'free access is not a paid plan (no tier, no plan, not paid)');
// switching a code off keeps access already given
await db.exec(`update public.partner_codes set active = false where code = 'TESTHELP'`);
ok((await prof(U)).free_access === 'Test Charity', 'switching the code off does not take away access already given');
await db.exec(`update public.partner_codes set active = true where code = 'TESTHELP'`);

// the browser cannot write the columns
await db.exec(`set test.uid = '${W}'; set role authenticated; update public.profiles set name = 'W', free_access = 'Made Up', free_access_at = now() where id = '${W}'; reset role; reset test.uid;`);
p = await prof(W);
ok(p.free_access === null && p.free_access_at === null && p.name === 'W', 'the browser cannot give itself free access (left as it was, the rest of the row still saves)');
await db.exec(`set test.uid = '${U}'; set role authenticated; update public.profiles set free_access = null, free_access_at = null where id = '${U}'; reset role; reset test.uid;`);
ok((await prof(U)).free_access === 'Test Charity', 'nor take it away by writing the row');
await db.exec(`set test.uid = '${W}'; set role authenticated; delete from public.profiles where id = '${W}'; insert into public.profiles(id, free_access, free_access_at) values ('${W}', 'Made Up', now()); reset role; reset test.uid;`);
p = await prof(W);
ok(p && p.free_access === null && p.free_access_at === null, 'a fresh row inserted by the browser starts with no free access whatever it claims');

// a paid plan always wins
a = await redeem(V, 'TESTHELP');
p = await prof(V);
ok(a.status === 'paid' && p.free_access === null && p.is_pioneer === true && p.tier === 'vaulter', 'an account on a paid plan keeps its plan; the code is not needed (' + a.status + ')');

// too many tries: codes cannot be guessed
let last = null, wrongs = 0;
for (let i = 0; i < 12; i++) { last = await redeem(X, 'GUESS' + i); if (last.status === 'wrong') wrongs++; }
ok(wrongs <= 6 && last.status === 'wait' && last.retry_after > 0, 'after a handful of tries the account must wait (' + wrongs + ' tries answered, then ' + JSON.stringify(last) + ')');
a = await redeem(X, 'TESTHELP');
ok(a.status === 'wait' && (await prof(X)).free_access === null, 'while waiting even the right code is not tried, so guessing gains nothing');
await db.exec(`update public.auth_rate set expires_at = now() - interval '1 second' where key like 'partner:%'`);
a = await redeem(X, 'TESTHELP');
ok(a.status === 'ok' && (await prof(X)).free_access === 'Test Charity', 'once the wait is over the right code works');
// another account is not slowed by X's guesses
ok((await redeem(W, 'TESTHELP')).status === 'ok', 'the limit is per account');

// only the function is callable by the browser, and nothing else new
r = await as(U, 'authenticated', `select public.rate_hit('partner:x', 1, 60)`);
ok(!!r.err, 'the browser still cannot call rate_hit directly');

// an account with free access that then pays: paid wins in the row the app reads
await db.exec(`update public.profiles set is_pioneer = true, tier = 'vaulter', billing = 'month', plan = 'monthly' where id = '${X}'`);
p = await prof(X);
ok(p.is_pioneer === true && p.free_access === 'Test Charity', 'a free account that pays is paid (the app reads is_pioneer first; free_access stays as a record)');

console.log(fails ? '\nFAILURES ' + fails : '\nALL PASSED'); process.exit(fails ? 1 : 0);
