-- Vault-It: the QR-only free trial with no card (owner, 28 Nov 2026: "make sure that the trial QR code links to a updated onboarding to the
-- app with obviously a blank profile for the user to fill in, and then they are only prompted to put in their credit card details at the end
-- of the 30 days. But keeping the existing gated paywalled sign up process that's in place."). Picked: only people who arrive by the printed
-- QR (vault-it.co/trial?c=<code>) get 30 days with no card; everyone else keeps the card wall; QR sign-ups are tracked separately; on day 31
-- the card wall, with the data kept; a trial that started before the beta closed (22 Feb 2027) keeps the beta prices on the wall.
-- The repo is public, so this migration seeds NOTHING: the live code is added by hand in the SQL editor, with the owner's yes.
--   public.trial_campaigns    one row per QR code: code (the key, letters, digits, - and _ only) · label · starts · ends (null = no end) ·
--                             max_uses (null = no cap) · uses (counted by the claim) · days (default 30) · active. Private: row level
--                             security on, no policy, no grant to the browser roles.
--   public.qr_trials          one row per account that claimed a trial: user_id (deleted with the account) · campaign · started_at ·
--                             ends_at. Private in the same way. started_at is the hook for the day 23 and day 29 reminder emails (built later).
--   public.vi_start_qr_trial(p_code)  the claim, for the signed-in caller only. Granted once, only when the code is active, in date and under
--                             its cap, the caller has no trial yet, the account is new (auth.users.created_at within the last 24 hours) and
--                             not on a plan (profiles.is_pioneer / is_founder). Answers one row (ok, reason, ends_at); reason is one of
--                             ok · code (wrong, inactive, out of date or full: never which) · already · not_new · on_plan · signin.
--   public.vi_free_access()   (migration 016) now also answers an in-date trial: free = true, until = ends_at, kind = 'trial'. A row on
--                             the free-access list answers first, exactly as before, with kind = 'list'. trial_started_at is the caller's
--                             own trial start, also after it has ended (the beta price honour); null when the caller never had one.
--                             Everything else 016 promised still holds: the answer is about auth.uid() only, anon cannot call it, and
--                             anything but an in-date row answers free = false and until = null.
-- A trial is not a payment: nothing in profiles changes, so the account never looks paid in Stripe terms and can subscribe at any time.
-- Before this migration is applied the app's claim fails with "function does not exist": the app keeps the code for the next check and
-- shows the card wall as before (fails closed). Run order: after 016; apply this migration, then add the campaign row. Safe to run twice.
-- Do not re-run 016 after this one: its "create or replace" cannot change vi_free_access back to two columns and would stop with an error.

create table if not exists public.trial_campaigns (
  code     text primary key check (code ~ '^[A-Za-z0-9_-]{4,40}$'),
  label    text,
  starts   timestamptz not null default now(),
  ends     timestamptz,
  max_uses int check (max_uses is null or max_uses >= 0),
  uses     int not null default 0 check (uses >= 0),
  days     int not null default 30 check (days between 1 and 365),
  active   boolean not null default true,
  added_at timestamptz not null default now()
);
alter table public.trial_campaigns enable row level security;
revoke all on table public.trial_campaigns from public, anon, authenticated;

create table if not exists public.qr_trials (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  campaign   text not null references public.trial_campaigns(code) on update cascade,
  started_at timestamptz not null default now(),
  ends_at    timestamptz not null,
  check (ends_at > started_at)
);
create index if not exists qr_trials_campaign_idx on public.qr_trials (campaign);
alter table public.qr_trials enable row level security;
revoke all on table public.qr_trials from public, anon, authenticated;

-- The claim. The caller is auth.uid() and nothing the browser sends can point it at another account. The use is counted by the same
-- UPDATE that checks the cap (one row lock, so two claims at once cannot both take the last place); if the trial row cannot be written
-- (a second claim racing the first) the block is rolled back, the use with it.
create or replace function public.vi_start_qr_trial(p_code text)
returns table (ok boolean, reason text, ends_at timestamptz)
language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_created timestamptz; v_code text := btrim(coalesce(p_code, '')); v_days int; v_ends timestamptz;
begin
  if v_uid is null then return query select false, 'signin'::text, null::timestamptz; return; end if;
  select u.created_at into v_created from auth.users u where u.id = v_uid;
  if v_created is null then return query select false, 'signin'::text, null::timestamptz; return; end if;
  if exists (select 1 from public.qr_trials t where t.user_id = v_uid) then return query select false, 'already'::text, null::timestamptz; return; end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and (p.is_pioneer is true or p.is_founder is true)) then
    return query select false, 'on_plan'::text, null::timestamptz; return; end if;
  if v_created < now() - interval '24 hours' then return query select false, 'not_new'::text, null::timestamptz; return; end if;
  if v_code !~ '^[A-Za-z0-9_-]{4,40}$' then return query select false, 'code'::text, null::timestamptz; return; end if;
  begin
    update public.trial_campaigns c set uses = c.uses + 1
     where c.code = v_code and c.active and c.starts <= now() and (c.ends is null or c.ends > now()) and (c.max_uses is null or c.uses < c.max_uses)
     returning c.days into v_days;
    if v_days is null then return query select false, 'code'::text, null::timestamptz; return; end if;
    v_ends := now() + make_interval(days => v_days);
    insert into public.qr_trials as t (user_id, campaign, started_at, ends_at) values (v_uid, v_code, now(), v_ends);
  exception when unique_violation then
    return query select false, 'already'::text, null::timestamptz; return;
  end;
  return query select true, 'ok'::text, v_ends;
end;
$$;
revoke all on function public.vi_start_qr_trial(text) from public, anon, authenticated;
grant execute on function public.vi_start_qr_trial(text) to authenticated;

-- 016's answer, extended. The return type changes (two more columns), so the function is dropped and made again in this one script;
-- an app build from before this migration reads free and until only, and behaves as it did.
drop function if exists public.vi_free_access();
create function public.vi_free_access()
returns table (free boolean, until timestamptz, kind text, trial_started_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_email text; v_until timestamptz; v_hit boolean := false; v_ts timestamptz; v_te timestamptz;
begin
  if v_uid is null then return query select false, null::timestamptz, null::text, null::timestamptz; return; end if;
  select t.started_at, t.ends_at into v_ts, v_te from public.qr_trials t where t.user_id = v_uid;
  select lower(btrim(u.email)) into v_email from auth.users u where u.id = v_uid;
  if v_email is not null and v_email <> '' then
    select true, f.until into v_hit, v_until from public.free_access f
     where f.email = v_email and (f.until is null or f.until > now());
  end if;
  if v_hit then return query select true, v_until, 'list'::text, v_ts; return; end if;
  if v_te is not null and v_te > now() then return query select true, v_te, 'trial'::text, v_ts; return; end if;
  return query select false, null::timestamptz, null::text, v_ts;
end;
$$;
revoke all on function public.vi_free_access() from public, anon, authenticated;
grant execute on function public.vi_free_access() to authenticated;
