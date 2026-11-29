// Migration 020 on a real Postgres (pglite): member numbers for Lifetime accounts (v0.96 Part G, owner 29 Nov 2026: "keep lifetime and generted profile card which
// allow lifetime access"; the owner is "Founder #000", buyers #001 to #100, numbered by "Order of payment"). Stand-in accounts and example.com addresses only.
//   1  runs after 018, twice; seeds nothing; an account set Lifetime by hand (no Stripe record) and a Pioneer are not numbered
//   2  backfill: Stripe-synced Lifetime accounts that exist already are numbered 1, 2, 3 in order of payment (paid_at), not in order of id
//   3  the owner's number 0 is set by hand (statement with a placeholder, as the migration's foot gives it): the owner reads 0, the next buyer still gets the next number
//   4  a Lifetime payment through stripe_apply gets the next number; two payments at the same moment get two different, gap-free numbers; a replayed event, a second
//      Lifetime payment by the same account, a refund (is_founder off) and a return never renumber; a payment that rolls back hands its number back (no gap)
//   5  a Pioneer or Vaulter payment, and a browser trying to make itself Lifetime, get no number
//   6  never more than 100 buyers: the 101st Lifetime payment succeeds, has no number, and the function logs a warning; no duplicate; the owner's 0 is outside the 100
//   7  deleting an account never frees its number for someone else
//   8  vi_member_number(): a signed-in account reads only its own number (null when it has none, is not Lifetime, or is not signed in); anon is refused; the tables and
//      the numbering function cannot be read or called by anon or authenticated; row level security on; every function's search_path is pinned
// Hand-worked (2): E1 paid 3 Nov, E2 paid 5 Nov, E3 paid 4 Nov (ids in the opposite order) -> E1 #1, E3 #2, E2 #3. Then a new payment B4 is #4, B5 and B6 together #5 and #6.
// Run: node tests/test_020.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const id = (n) => { const h = n.toString(16).padStart(12, '0'); return `00000000-0000-4000-8000-${h}`; };
const OWNER = id(900), HAND = id(901), PIO = id(902), PLAIN = id(903), E1 = id(3), E2 = id(1), E3 = id(2);
const mk = async (preload, files) => {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql', '016_free_access.sql', '017_qr_trial.sql', '018_own_db.sql']) await db.exec(fs.readFileSync(dir + f, 'utf8'));
  if (preload) await db.exec(preload);
  return db;
};
const run = async (db, f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
const users = (list) => `insert into auth.users(id, email) values ${list.map(([i, e]) => `('${i}','${e}')`).join(', ')};`;

// ── 1 and 2: the database as it is today, with Lifetime payments already in it
const db = await mk(users([[OWNER, 'owner@example.com'], [HAND, 'hand@example.com'], [PIO, 'pio@example.com'], [PLAIN, 'plain@example.com'], [E1, 'e1@example.com'], [E2, 'e2@example.com'], [E3, 'e3@example.com']]) + `
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once' where id in ('${OWNER}', '${HAND}');
  update public.profiles set is_pioneer = true, plan = 'yearly', tier = 'pioneer', billing = 'year', paid_at = '2026-11-02T10:00:00Z', stripe_synced_at = '2026-11-02T10:00:00Z' where id = '${PIO}';
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once', paid_at = '2026-11-03T10:00:00Z', stripe_synced_at = '2026-11-03T10:00:00Z' where id = '${E1}';
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once', paid_at = '2026-11-05T10:00:00Z', stripe_synced_at = '2026-11-05T10:00:00Z' where id = '${E2}';
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once', paid_at = '2026-11-04T10:00:00Z', stripe_synced_at = '2026-11-04T10:00:00Z' where id = '${E3}';`);
const q = async (s, p) => (await db.query(s, p)).rows;
const num = async (u) => (await q('select number from public.member_numbers where user_id = $1', [u]))[0]?.number ?? null;
const as = async (uid, sql, params) => {   // uid null = anon; the sign-in is set as PostgREST does
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false);`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};
const mine = async (u) => { const r = await as(u, 'select public.vi_member_number() n'); return r.error ? 'ERR ' + r.error : r.rows[0].n; };
ok(await run(db, '020_member_numbers.sql'), '1 migration 020 runs after 018');
ok(await run(db, '020_member_numbers.sql'), '1 the migration can be run twice');
ok(await num(HAND) === null && await num(PIO) === null && await num(PLAIN) === null && await num(OWNER) === null, '1 a hand-set Lifetime, a Pioneer and a plain account are not numbered');
ok(await num(E1) === 1 && await num(E3) === 2 && await num(E2) === 3, '2 the backfill numbers existing Lifetime payments in order of payment: E1 #1, E3 #2, E2 #3 (got ' + [await num(E1), await num(E3), await num(E2)] + ')');
ok((await q('select count(*)::int n from public.member_numbers'))[0].n === 3, '2 the backfill numbered exactly three accounts');
const empty = await mk(users([[PLAIN, 'plain@example.com'], [HAND, 'hand@example.com']]));
await empty.exec(fs.readFileSync(dir + '020_member_numbers.sql', 'utf8'));
ok((await empty.query('select (select count(*) from public.member_numbers)::int a, (select count(*) from public.member_number_counter)::int b')).rows[0].a === 0, '1 it seeds nothing (no row in either table when nobody is Lifetime)');

// ── 3 the owner's number, by hand, as the migration's foot gives it
const OWNER_SQL = `insert into public.member_numbers(user_id, number)
  select p.id, 0 from public.profiles p join auth.users u on u.id = p.id where lower(u.email) = lower('owner@example.com')
on conflict (user_id) do update set number = 0;`;
await db.exec(OWNER_SQL); await db.exec(OWNER_SQL);
ok(await num(OWNER) === 0 && await mine(OWNER) === 0, '3 the owner is number 0 (set by hand, twice is the same)');

// ── 4 payments through stripe_apply
const apply = async (a) => { await db.exec('set role service_role'); try { return (await q('select public.stripe_apply($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) r', [a.ev, a.at, a.kind || 'checkout', a.user || null, a.email || null, a.cus || null, a.sub || null, a.plan || null, a.status || null, a.until || null, a.tier || null, a.billing || null]))[0].r; } finally { await db.exec('reset role'); } };
const t = (s) => new Date(Date.UTC(2026, 10, 20, 12, 0, s)).toISOString();
const B = (n) => id(100 + n);
await db.exec(users([4, 5, 6, 7, 8, 9].map((n) => [B(n), `b${n}@example.com`])));
const life = (n, ev, s) => apply({ ev, at: t(s), user: B(n), cus: 'cus_' + n, tier: 'founder', billing: 'once' });
ok(await life(4, 'evt_b4', 10) === 'applied' && await num(B(4)) === 4, '4 the next Lifetime payment is #4 (E1 to E2 hold 1 to 3; the owner 0 does not use a buyer number)');
const both = await Promise.all([life(5, 'evt_b5', 20), life(6, 'evt_b6', 21)]);
ok(both.every((r) => r === 'applied') && new Set([await num(B(5)), await num(B(6))]).size === 2 && [await num(B(5)), await num(B(6))].sort().join() === '5,6', '4 two payments at the same moment get 5 and 6: different, no gap (got ' + [await num(B(5)), await num(B(6))] + ')');
ok(await life(4, 'evt_b4', 10) === 'duplicate' && await num(B(4)) === 4, '4 the same Stripe event replayed changes nothing');
await apply({ ev: 'evt_b4_again', at: t(500), user: B(4), cus: 'cus_4', tier: 'founder', billing: 'once' });
ok(await num(B(4)) === 4 && (await q('select count(*)::int n from public.member_numbers'))[0].n === 7, '4 a second Lifetime payment by the same account keeps #4 and takes no new number');
await db.exec(`update public.profiles set is_founder = false, is_pioneer = false where id = '${B(4)}'`);
ok(await num(B(4)) === 4 && await mine(B(4)) === null, '4 a refund (Lifetime off) keeps the row but the account no longer reads a number');
await apply({ ev: 'evt_b4_back', at: t(900), user: B(4), cus: 'cus_4', tier: 'founder', billing: 'once' });
ok(await num(B(4)) === 4 && await mine(B(4)) === 4, '4 paying again brings back the same #4, not a new number');
await db.exec(`begin; update public.profiles set is_founder = true, stripe_synced_at = now() where id = '${B(7)}'; rollback;`);
ok(await num(B(7)) === null, '4 a payment that rolls back leaves no number');
ok(await life(7, 'evt_b7', 30) === 'applied' && await num(B(7)) === 7, '4 and the next one takes that number: 7, no gap');

// ── 5 who gets no number
await apply({ ev: 'evt_pio', at: t(40), user: B(8), cus: 'cus_8', sub: 'sub_8', tier: 'pioneer', billing: 'year', until: '2027-11-20T00:00:00Z' });
await apply({ ev: 'evt_vau', at: t(41), user: B(9), cus: 'cus_9', sub: 'sub_9', tier: 'vaulter', billing: 'month', until: '2026-12-20T00:00:00Z' });
ok(await num(B(8)) === null && await num(B(9)) === null, '5 Pioneer and Vaulter payments are not numbered');
await as(B(8), `update public.profiles set is_founder = true, stripe_synced_at = now() where id = $1`, [B(8)]);
ok(await num(B(8)) === null && await mine(B(8)) === null, '5 a browser cannot make itself Lifetime, so it gets no number');
const H2 = id(220); await db.exec(users([[H2, 'h2@example.com']]));
await db.exec(`update public.profiles set is_founder = true, is_pioneer = true where id = '${H2}'`);
ok(await num(H2) === null, '5 Lifetime set by hand in the database (no Stripe record) is not numbered');

// ── 8 who can read what (before the cap fills the table)
ok(await mine(B(5)) === 5 && await mine(B(6)) === 6 && await mine(E1) === 1 && await mine(OWNER) === 0, '8 each signed-in account reads its own number only (5, 6, 1, 0)');
ok(await mine(PLAIN) === null && await mine(H2) === null, '8 an account with no number reads null (a plain account; a hand-set Lifetime)');
let r = await as(null, 'select public.vi_member_number() n');
ok(!!r.error && /permission denied/i.test(r.error), '8 anon cannot call vi_member_number (' + (r.error || 'answered') + ')');
r = await as(B(5), 'select public.vi_member_number() n'); ok(!r.error && r.rows.length === 1, '8 the answer is a single value for the caller, never a list');
let denied = 0;
for (const who of [null, B(5)]) for (const s of ['select * from public.member_numbers', 'select * from public.member_number_counter', `insert into public.member_numbers(user_id, number) values ('${B(8)}', 50)`, `update public.member_numbers set number = 99 where user_id = '${B(5)}'`, `delete from public.member_numbers`, `select public.vi_assign_member_number('${B(8)}')`]) { if ((await as(who, s)).error) denied++; }
ok(denied === 12, '8 neither anon nor a signed-in browser can read, write or call anything behind it (' + denied + '/12 refused)');
const flags = await q(`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname in ('member_numbers', 'member_number_counter')`);
ok(flags.length === 2 && flags.every((f) => f.relrowsecurity), '8 row level security is on for both tables');
const unpinned = await q(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('vi_assign_member_number', 'profiles_member_number', 'vi_member_number') and (p.proconfig is null or not p.prosecdef)`);
ok(unpinned.length === 0, '8 the three functions are SECURITY DEFINER with a pinned search_path');
const src = fs.readFileSync(dir + '020_member_numbers.sql', 'utf8');
ok(/raise warning/i.test(src) && !/owner@|@vault-it|@gmail/i.test(src.replace(/OWNER_EMAIL/g, '')), '6 the cap writes a warning line; no email address of the owner is in the file');

// ── 7 deleting never frees a number
await db.exec(`delete from public.profiles where id = '${B(7)}'`);
ok(await num(B(7)) === null, '7 deleting the account removes its row');
const B10 = id(210); await db.exec(users([[B10, 'b10@example.com']]));
await apply({ ev: 'evt_b10', at: t(60), user: B10, cus: 'cus_10', tier: 'founder', billing: 'once' });
ok(await num(B10) === 8, '7 the next buyer gets 8, not the freed 7 (got ' + await num(B10) + ')');

// ── 6 the cap: buyers 9 to 100 (8 are numbered: 1 to 6, 8; the freed 7 is never reused), then a 101st
await db.exec(`insert into auth.users(id, email) select ('00000000-0000-4000-8000-' || lpad(to_hex(1000 + g), 12, '0'))::uuid, 'c' || g || '@example.com' from generate_series(1, 92) g;`);
await db.exec(`update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once', stripe_synced_at = now(), paid_at = now() where id in (select id from auth.users where email like 'c%@example.com')`);
ok((await q(`select count(*)::int n from public.member_numbers where number >= 1`))[0].n === 99 && (await q('select last from public.member_number_counter'))[0].last === 100, '6 numbers 1 to 100 are all handed out (99 live: the deleted 7 is gone for good) (' + (await q(`select count(*)::int n from public.member_numbers where number >= 1`))[0].n + ')');
const B101 = id(300); await db.exec(users([[B101, 'b101@example.com']]));
ok(await apply({ ev: 'evt_b101', at: t(70), user: B101, cus: 'cus_101', tier: 'founder', billing: 'once' }) === 'applied', '6 the 101st Lifetime payment still goes through');
const pr = (await q('select is_founder from public.profiles where id = $1', [B101]))[0];
ok(pr.is_founder === true && await num(B101) === null && await mine(B101) === null, '6 it has no number (the account is still Lifetime)');
const dup = (await q('select count(*)::int n, count(distinct number)::int d, max(number)::int mx from public.member_numbers'))[0];
ok(dup.n === 100 && dup.d === 100 && dup.mx === 100, '6 100 rows with 100 different numbers, 0 and 1 to 100 less the deleted 7: no duplicate, nothing above 100 (' + JSON.stringify(dup) + ')');
let over = 0; try { await db.exec(`insert into public.member_numbers(user_id, number) values ('${B101}', 101)`); } catch (e) { over++; }
try { await db.exec(`insert into public.member_numbers(user_id, number) values ('${B101}', 8)`); } catch (e) { over++; }
ok(over === 2, '6 the table itself refuses a number above 100 or a repeated one');

// ── 9 numbering can never stop a payment: a collision inside the trigger is caught, the payment still applies
{
  const X = id(400), Y = id(401); await db.exec(users([[X, 'x@example.com'], [Y, 'y@example.com']]));
  await db.exec(`update public.member_number_counter set last = 6;`);   // the counter is behind: its next number, 7 (free since the deleted account), is taken by hand by another account
  await db.exec(`insert into public.member_numbers(user_id, number) values ('${X}', 7)`);
  const res = await apply({ ev: 'evt_clash', at: t(80), user: Y, cus: 'cus_Y', tier: 'founder', billing: 'once' });
  const py = (await q('select is_founder from public.profiles where id = $1', [Y]))[0];
  ok(res === 'applied' && py.is_founder === true, '9 a numbering clash does not fail the payment: stripe_apply answers applied and the account is Lifetime (' + res + ')');
  ok(await num(Y) === null && await num(X) === 7, '9 the account gets no number and the other account keeps 7');
  ok((await q('select count(*)::int n from public.member_numbers where number = 7'))[0].n === 1, '9 no duplicate');
  ok((await q('select last from public.member_number_counter'))[0].last === 6, '9 the counter bump was rolled back with the failed attempt');
}

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
