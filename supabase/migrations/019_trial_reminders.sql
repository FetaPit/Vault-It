-- Vault-It: the QR trial reminder emails, day 23 and day 29 (owner, 28 Nov 2026: "Day 31: the card wall, data kept. Reminder emails on day 23 and
-- day 29 from hello@vault-it.co."; 29 Nov: tone "Progress-led", sent through Resend like the other app emails). The emails themselves are sent by the
-- trial-reminders edge function; this migration is only the database side.
--   public.trial_reminders        one row per email sent: user_id (deleted with the account) · kind ('day23' or 'day29') · sent_at; the primary
--                                 key (user_id, kind) is what makes each email go at most once. Private: row level security on, no policy, no
--                                 grant to the browser roles.
--   public.trial_reminder_optout  one row per person who pressed "stop these emails": user_id (deleted with the account) · opted_out_at. Private in
--                                 the same way. The stop link in every email carries a signed token that the function checks before it calls
--                                 trial_reminder_stop.
--   trial_reminder_candidates(p_now)  the running QR trials that are at least 22 days old, with the facts the function decides on: the address,
--                                 started_at, ends_at, on_plan (profiles.is_pioneer or is_founder), free_listed (an in-date row on the free-access
--                                 list, migration 016), opted_out and the kinds already sent. It reads no figures and no vault data. Which of them
--                                 is due today is decided by the function (London calendar days, tested in tests/test_trial_reminders.js).
--   trial_reminder_claim(p_user, p_kind)   true when this call recorded the send (first time), false when it was already recorded: the function
--                                 claims before it sends, so two runs at once cannot both send. trial_reminder_release undoes a claim when the
--                                 send failed, so the next day's run tries again. trial_reminder_stop records an opt-out (safe to repeat).
-- All four functions are service-role only (SECURITY DEFINER, fixed search_path). The repo is public, so this migration seeds nothing.
-- The daily schedule needs a secret, so it is not here: docs/TRIAL_REMINDERS_DEPLOY.sql, run by hand with the owner's yes.
-- Run order: after 017 (018 is reserved); apply this migration, then deploy trial-reminders and set its secret, then the schedule. Safe to run twice.

create table if not exists public.trial_reminders (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind    text not null check (kind in ('day23', 'day29')),
  sent_at timestamptz not null default now(),
  primary key (user_id, kind)
);
alter table public.trial_reminders enable row level security;
revoke all on table public.trial_reminders from public, anon, authenticated;

create table if not exists public.trial_reminder_optout (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  opted_out_at timestamptz not null default now()
);
alter table public.trial_reminder_optout enable row level security;
revoke all on table public.trial_reminder_optout from public, anon, authenticated;

create or replace function public.trial_reminder_candidates(p_now timestamptz default now())
returns table (user_id uuid, email text, started_at timestamptz, ends_at timestamptz, on_plan boolean, free_listed boolean, opted_out boolean, sent text[])
language sql stable security definer set search_path = public as $$
  select t.user_id,
         u.email::text,
         t.started_at,
         t.ends_at,
         coalesce(p.is_pioneer, false) or coalesce(p.is_founder, false),
         exists (select 1 from public.free_access f where f.email = lower(btrim(u.email)) and (f.until is null or f.until > p_now)),
         exists (select 1 from public.trial_reminder_optout o where o.user_id = t.user_id),
         coalesce((select array_agg(r.kind order by r.kind) from public.trial_reminders r where r.user_id = t.user_id), '{}'::text[])
    from public.qr_trials t
    join auth.users u on u.id = t.user_id
    left join public.profiles p on p.id = t.user_id
   where t.ends_at > p_now
     and t.started_at <= p_now - interval '22 days'
     and u.email is not null and btrim(u.email) <> ''
   order by t.started_at, t.user_id;
$$;
revoke all on function public.trial_reminder_candidates(timestamptz) from public, anon, authenticated;
grant execute on function public.trial_reminder_candidates(timestamptz) to service_role;

create or replace function public.trial_reminder_claim(p_user uuid, p_kind text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  insert into public.trial_reminders(user_id, kind) values (p_user, p_kind) on conflict (user_id, kind) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end;
$$;
revoke all on function public.trial_reminder_claim(uuid, text) from public, anon, authenticated;
grant execute on function public.trial_reminder_claim(uuid, text) to service_role;

create or replace function public.trial_reminder_release(p_user uuid, p_kind text)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.trial_reminders where user_id = p_user and kind = p_kind;
$$;
revoke all on function public.trial_reminder_release(uuid, text) from public, anon, authenticated;
grant execute on function public.trial_reminder_release(uuid, text) to service_role;

create or replace function public.trial_reminder_stop(p_user uuid)
returns void language sql volatile security definer set search_path = public as $$
  insert into public.trial_reminder_optout(user_id) select u.id from auth.users u where u.id = p_user on conflict (user_id) do nothing;
$$;
revoke all on function public.trial_reminder_stop(uuid) from public, anon, authenticated;
grant execute on function public.trial_reminder_stop(uuid) to service_role;
