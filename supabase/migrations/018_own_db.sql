-- Vault-It: drop Notion, build on our own database (owner, 29 Nov 2026: "drop notion completely, build on Vault-It's own Database, setting it up for
-- max utility"; "why do we need notion?"). Answers (29 Nov, late): onboarding answers are stored in our own database, "Yes, with notice" (against the
-- account; the browser can only write its own row; the privacy notice says so); the founder directory card shows first name, archetype and level only,
-- opt-in; owner figures (sign-ups, trials by campaign, plans, conversion) come from owner-only views, read later by the private dashboard in Venture Control.
-- Seeds NOTHING. Safe to run twice. Run order: after 017. Row level security on every table; the browser roles get only what is named below; anon gets nothing.
--
--   public.member_answers   one row per account: goal (the Welcome Quiz: debt | savings | deposit | wealth) · job (the Profile Form) · heard_from (a free
--                           answer to "where did you hear of us"; the app does not ask it yet, so it stays empty) · source (welcome | profile: where the
--                           latest answer came from) · updated_at. No money figures. The signed-in account can insert, update and read ONLY its own row
--                           (policies on auth.uid()); no delete (the row goes with the account: on delete cascade).
--   public.member_directory one row per account that opted in to the founder directory: first_name · archetype · level (the Wealth Roadmap level number)
--                           · opted_in · updated_at. The account can insert, update, read and delete only its own row (opting out deletes it). Nobody can
--                           read other rows directly: the directory is read through vi_directory() only, which hands back first_name, archetype and level of
--                           opted-in rows and nothing else, so no column (and never an email) can leak by a later change to the table.
--   public.vi_directory()   SECURITY DEFINER, fixed search_path; signed-in callers only (anon cannot call it). Highest level first, then name; 200 rows at most.
--   owner_views.*           private schema, no grant to anon or authenticated (only the database owner and service_role can read it):
--                             signups     one row per account: email, sign-up date, plan flags and Stripe record, free-access yes/no, trial campaign and
--                                         dates, onboarding answers, directory opt-in
--                             daily_kpis  one row per UK day with any activity: sign-ups, trials started (and by campaign), new paying (Stripe-synced
--                                         Pioneer or Lifetime), Lifetime
--                             funnel      one row per campaign plus an 'all' row: trials started, active, ended, converted to paid, conversion %
-- Before this migration is applied the app's writes and the directory read fail quietly ("relation or function does not exist"): onboarding is never blocked
-- and the directory shows "The founder directory is coming soon.".

create or replace function public.vi_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end;
$$;

-- ── 1. Onboarding answers ──────────────────────────────────────────
create table if not exists public.member_answers (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  goal       text check (goal is null or goal in ('debt', 'savings', 'deposit', 'wealth')),
  job        text check (job is null or char_length(job) <= 120),
  heard_from text check (heard_from is null or char_length(heard_from) <= 120),
  source     text check (source is null or source in ('welcome', 'profile')),
  updated_at timestamptz not null default now()
);
alter table public.member_answers enable row level security;
revoke all on table public.member_answers from public, anon, authenticated;
grant select, insert, update on table public.member_answers to authenticated;
drop policy if exists member_answers_select_own on public.member_answers;
drop policy if exists member_answers_insert_own on public.member_answers;
drop policy if exists member_answers_update_own on public.member_answers;
create policy member_answers_select_own on public.member_answers for select to authenticated using (user_id = auth.uid());
create policy member_answers_insert_own on public.member_answers for insert to authenticated with check (user_id = auth.uid());
create policy member_answers_update_own on public.member_answers for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop trigger if exists member_answers_touch on public.member_answers;
create trigger member_answers_touch before insert or update on public.member_answers for each row execute function public.vi_touch_updated_at();

-- ── 2. Founder directory ───────────────────────────────────────────
create table if not exists public.member_directory (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40 and first_name !~ '[<>[:cntrl:]]'),
  archetype  text check (archetype is null or (char_length(archetype) <= 40 and archetype !~ '[<>[:cntrl:]]')),
  level      int check (level is null or level between 1 and 99),
  opted_in   boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.member_directory enable row level security;
revoke all on table public.member_directory from public, anon, authenticated;
grant select, insert, update, delete on table public.member_directory to authenticated;
drop policy if exists member_directory_select_own on public.member_directory;
drop policy if exists member_directory_insert_own on public.member_directory;
drop policy if exists member_directory_update_own on public.member_directory;
drop policy if exists member_directory_delete_own on public.member_directory;
create policy member_directory_select_own on public.member_directory for select to authenticated using (user_id = auth.uid());
create policy member_directory_insert_own on public.member_directory for insert to authenticated with check (user_id = auth.uid());
create policy member_directory_update_own on public.member_directory for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy member_directory_delete_own on public.member_directory for delete to authenticated using (user_id = auth.uid());
drop trigger if exists member_directory_touch on public.member_directory;
create trigger member_directory_touch before insert or update on public.member_directory for each row execute function public.vi_touch_updated_at();
create index if not exists member_directory_opted_idx on public.member_directory (level desc, first_name) where opted_in;

create or replace function public.vi_directory()
returns table (first_name text, archetype text, level int)
language sql stable security definer set search_path = public as $$
  select d.first_name, d.archetype, d.level
    from public.member_directory d
   where d.opted_in is true and auth.uid() is not null
   order by d.level desc nulls last, d.first_name
   limit 200;
$$;
revoke all on function public.vi_directory() from public, anon, authenticated;
grant execute on function public.vi_directory() to authenticated;

-- ── 3. Owner-only views ────────────────────────────────────────────
-- The schema is never granted to anon or authenticated and is not one the API exposes; the views run as their owner (the migration role), which can read
-- auth.users. A UK day is the Europe/London calendar day.
create schema if not exists owner_views;
revoke all on schema owner_views from public, anon, authenticated;

create or replace view owner_views.signups as
select u.id                                   as user_id,
       u.email                                as email,
       u.created_at                           as signed_up_at,
       coalesce(p.is_pioneer, false)          as is_pioneer,
       coalesce(p.is_founder, false)          as is_founder,
       p.plan, p.tier, p.billing, p.paid_at, p.paid_until, p.stripe_synced_at,
       coalesce(p.is_beta, false)             as is_beta,
       exists (select 1 from public.free_access f where f.email = lower(btrim(u.email)) and (f.until is null or f.until > now())) as free_access,
       t.campaign                             as trial_campaign,
       t.started_at                           as trial_started_at,
       t.ends_at                              as trial_ends_at,
       a.goal, a.job, a.heard_from,
       coalesce(d.opted_in, false)            as directory_opted_in
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.qr_trials t on t.user_id = u.id
  left join public.member_answers a on a.user_id = u.id
  left join public.member_directory d on d.user_id = u.id;

-- "New paying" counts only a Stripe-synced Pioneer or Lifetime account (stripe_synced_at set), so a plan set by hand for a tester is not a sale.
create or replace view owner_views.daily_kpis as
with s as (select (u.created_at at time zone 'Europe/London')::date as day, count(*)::int as signups from auth.users u group by 1),
     t1 as (select (q.started_at at time zone 'Europe/London')::date as day, q.campaign, count(*)::int as n from public.qr_trials q group by 1, 2),
     t as (select day, (sum(n))::int as trials_started, jsonb_object_agg(campaign, n) as trials_by_campaign from t1 group by day),
     pay as (select (coalesce(p.paid_at, p.stripe_synced_at) at time zone 'Europe/London')::date as day,
                    count(*)::int as new_paying, (count(*) filter (where p.is_founder))::int as lifetime
               from public.profiles p
              where (p.is_pioneer is true or p.is_founder is true) and p.stripe_synced_at is not null
              group by 1)
select d.day,
       coalesce(s.signups, 0)         as signups,
       coalesce(t.trials_started, 0)  as trials_started,
       coalesce(t.trials_by_campaign, '{}'::jsonb) as trials_by_campaign,
       coalesce(pay.new_paying, 0)    as new_paying,
       coalesce(pay.lifetime, 0)      as lifetime
  from (select day from s union select day from t union select day from pay) d
  left join s on s.day = d.day left join t on t.day = d.day left join pay on pay.day = d.day
 order by d.day;

create or replace view owner_views.funnel as
with x as (
  select q.campaign,
         (q.ends_at > now()) as active,
         (p.is_pioneer is true or p.is_founder is true) and p.stripe_synced_at is not null as paid
    from public.qr_trials q left join public.profiles p on p.id = q.user_id)
select coalesce(campaign, 'all')                          as campaign,
       count(*)::int                                      as trials_started,
       (count(*) filter (where active))::int              as trials_active,
       (count(*) filter (where not active))::int          as trials_ended,
       (count(*) filter (where paid))::int                as converted_to_paid,
       round(100.0 * count(*) filter (where paid) / nullif(count(*), 0), 1) as conversion_pct
  from x group by rollup (campaign)
 order by (campaign is null), campaign;

revoke all on all tables in schema owner_views from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema owner_views to service_role;
    grant select on all tables in schema owner_views to service_role;
  end if;
end $$;
