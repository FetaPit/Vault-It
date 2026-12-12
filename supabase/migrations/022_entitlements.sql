-- Vault-It: Google Play Billing beside Stripe, one account either way (owner, 11 Dec 2026: "building both, actually. I want both because then it
-- will lower the friction for people who want to subscribe initially."; queue line "Google Play: both ways to subscribe"). Owner decisions the
-- same day: Play prices the same as the web; Founding Member on the web only (no founder product on Play); no Google free trial at launch; one
-- trial per account counted from launch (the ledger is backfilled from qr_trials only); a web subscriber in the Android app sees "plan active".
-- Stripe stays exactly where it is: stripe_apply, profiles_paid_guard, the profiles paid columns, stripe_events, vi_free_access and the
-- free_access and qr_trials rows are not touched. Phase 1 stores Play rows only; Stripe is still read from profiles.
--   public.entitlements     one row per store purchase: user_id (deleted with the account) · provider ('stripe' | 'play') · provider_ref (the
--                           Play purchase token; unique per provider) · product_id · base_plan_id · tier · billing · state ('trial' | 'active' |
--                           'grace' | 'on_hold' | 'cancelled' | 'refunded') · period_end · grace_until · channel ('play_app'; 'web_from_app_link'
--                           reserved) · external_txn_id (null for now) · conflict (a live Stripe plan was there too) · created_at · updated_at ·
--                           synced_at (the event time of the last change, for out-of-order events).
--   public.play_events      one row per Play notification (Pub/Sub messageId): each is applied once. Kept without the person after erasure.
--   public.trial_ledger     one row per account that has had a free trial, from any source ('qr' | 'stripe' | 'play'). Blocks a second trial.
--   play_account_for_tag    service role only: the account for a hashed purchase tag (owner, 11 Dec 2026; see 1b).
--   play_apply(...)         service role only: applies one Play notification (dedupe on messageId, skip stale, upsert by purchase token, refuse a
--                           token already bound to another account, ledger on a trial phase, flag a double subscription). Answers
--                           'applied' | 'conflict' | 'duplicate' | 'stale' | 'refunded_final' | 'trial_ineligible' | 'token_other_account' | 'no_user' | 'invalid'.
--                           A trial product (an id ending _trial, e.g. vaulter_month_trial; owner, 11 and 12 Dec 2026) in a free-trial phase is refused
--                           ('trial_ineligible', nothing written) when the account already has a trial_ledger row; a paying purchase of a
--                           trial product (no free time) is kept; the same purchase token seen again is not refused.
--   vi_trial_eligible()     the caller only: true when the account has never had a trial, so the app offers the trial products.
--                           A refund is final for that purchase token: a later event cannot open it again.
--   vi_access()             the signed-in caller's own access (auth.uid() only); vi_access_for(uid) the same for the service role. One row:
--                           has_access · tier · billing · source ('list' | 'qr' | 'stripe' | 'play') · state · until · pro_kept. Read in this order:
--                           the free-access list, an in-date QR trial, Stripe from profiles exactly as the app reads it today (is_pioneer or
--                           is_founder), live Play rows (trial, active, grace, or cancelled with period_end still ahead; on_hold and refunded
--                           give no access). The best tier wins (founder > pioneer > vaulter), then the earlier source; pro_kept only from Stripe.
--   vi_start_qr_trial       (017) on_plan now counts a live Play plan; a ledger row refuses the claim ('already'); a granted claim writes the ledger.
--   trial_reminder_candidates (019) on_plan now counts a live Play plan. Same signature.
--   erase_user_data         (latest: 012) also removes entitlements and the ledger row and unlinks play_events.
-- Row level security on every new table, no policy, no grant to the browser roles. The repo is public: this migration seeds nothing (the only
-- rows it writes are the ledger backfill from qr_trials).
-- Run order: after 021; apply this migration, then deploy the Play notification function (step 3). The app does not call vi_access yet.
-- Safe to run twice.

create table if not exists public.entitlements (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  provider        text not null check (provider in ('stripe', 'play')),
  provider_ref    text not null check (length(provider_ref) between 1 and 512),
  product_id      text,
  base_plan_id    text,
  tier            text check (tier is null or tier in ('vaulter', 'pioneer', 'founder')),
  billing         text check (billing is null or billing in ('month', 'year', 'once')),
  state           text not null check (state in ('trial', 'active', 'grace', 'on_hold', 'cancelled', 'refunded')),
  period_end      timestamptz,
  grace_until     timestamptz,
  channel         text check (channel is null or channel in ('play_app', 'web_from_app_link')),
  external_txn_id text,
  conflict        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  synced_at       timestamptz,
  unique (provider, provider_ref)
);
create index if not exists entitlements_user_idx on public.entitlements (user_id);
alter table public.entitlements enable row level security;
revoke all on table public.entitlements from public, anon, authenticated;

create table if not exists public.play_events (
  message_id  text primary key,
  kind        text,
  received_at timestamptz not null default now(),
  user_id     uuid,
  result      text
);
alter table public.play_events enable row level security;
revoke all on table public.play_events from public, anon, authenticated;

create table if not exists public.trial_ledger (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  consumed_at timestamptz not null default now(),
  source      text not null check (source in ('qr', 'stripe', 'play'))
);
alter table public.trial_ledger enable row level security;
revoke all on table public.trial_ledger from public, anon, authenticated;

-- one trial per account counted from launch: every QR trial so far is a trial used (owner, 11 Dec: backfill qr_trials only)
insert into public.trial_ledger(user_id, consumed_at, source)
  select t.user_id, t.started_at, 'qr' from public.qr_trials t on conflict (user_id) do nothing;

-- 1) Apply one Play notification. Called only by the Play notification function (service role), after it has checked the Pub/Sub push and
--    read the purchase from Google (supabase/functions/_shared/play-state.ts maps it). p_user is the account the app attached to the purchase
--    (obfuscatedExternalAccountId), or null for a later notification, which is matched by the purchase token.
create or replace function public.play_apply(
  p_message_id text, p_event_time timestamptz, p_user uuid, p_token text, p_product text, p_base_plan text,
  p_tier text, p_billing text, p_state text, p_period_end timestamptz, p_grace_until timestamptz)
returns text language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_uid uuid; v_synced timestamptz; v_prev text; v_live boolean; v_conflict boolean := false; res text := 'applied';
begin
  if p_message_id is null or btrim(p_message_id) = '' or p_token is null or btrim(p_token) = '' or p_event_time is null
     or p_state is null or p_state not in ('trial', 'active', 'grace', 'on_hold', 'cancelled', 'refunded')
     or p_tier is null or p_tier not in ('vaulter', 'pioneer')            -- no founder product on Play (owner, 11 Dec)
     or p_billing is null or p_billing not in ('month', 'year') then
    return 'invalid';                                                   -- not recorded, so a corrected retry can still apply
  end if;
  insert into public.play_events(message_id, kind) values (p_message_id, p_state) on conflict (message_id) do nothing;
  if not found then return 'duplicate'; end if;

  select e.user_id, e.synced_at, e.state into v_owner, v_synced, v_prev from public.entitlements e
   where e.provider = 'play' and e.provider_ref = p_token for update;
  if v_owner is not null and p_user is not null and p_user <> v_owner then
    update public.play_events set user_id = v_owner, result = 'token_other_account' where message_id = p_message_id;
    return 'token_other_account';                                       -- one purchase, one account: never moved by a client
  end if;
  v_uid := coalesce(v_owner, (select u.id from auth.users u where u.id = p_user));
  if v_uid is null then
    update public.play_events set result = 'no_user' where message_id = p_message_id;
    return 'no_user';
  end if;
  if v_owner is null and p_product ~ '_trial$' and p_state = 'trial' and exists (select 1 from public.trial_ledger l where l.user_id = v_uid) then
    update public.play_events set user_id = v_uid, result = 'trial_ineligible' where message_id = p_message_id;
    return 'trial_ineligible';                                          -- one trial per account: a trial product only for an account with none
  end if;
  if v_synced is not null and p_event_time < v_synced then
    update public.play_events set user_id = v_uid, result = 'stale' where message_id = p_message_id;
    return 'stale';                                                     -- notifications can arrive out of order
  end if;
  if v_prev = 'refunded' and p_state <> 'refunded' then
    update public.play_events set user_id = v_uid, result = 'refunded_final' where message_id = p_message_id;
    return 'refunded_final';                                            -- a refunded purchase never opens again (a revoked token reads EXPIRED)
  end if;

  v_live := p_state in ('trial', 'active', 'grace') or (p_state = 'cancelled' and p_period_end > now());
  if v_live and exists (select 1 from public.profiles p where p.id = v_uid and (p.is_pioneer is true or p.is_founder is true)) then
    v_conflict := true; res := 'conflict';                              -- paying twice: applied, and flagged for the owner to sort out
  end if;

  insert into public.entitlements as e (user_id, provider, provider_ref, product_id, base_plan_id, tier, billing, state, period_end, grace_until,
                                        channel, conflict, synced_at)
  values (v_uid, 'play', p_token, p_product, p_base_plan, p_tier, p_billing, p_state, p_period_end,
          case when p_state = 'grace' then p_grace_until end, 'play_app', v_conflict, p_event_time)
  on conflict (provider, provider_ref) do update set
    product_id = excluded.product_id, base_plan_id = excluded.base_plan_id, tier = excluded.tier, billing = excluded.billing,
    state = excluded.state, period_end = excluded.period_end, grace_until = excluded.grace_until, conflict = excluded.conflict,
    synced_at = excluded.synced_at, updated_at = now();

  if p_state = 'trial' then
    insert into public.trial_ledger(user_id, consumed_at, source) values (v_uid, p_event_time, 'play') on conflict (user_id) do nothing;
  end if;
  update public.play_events set user_id = v_uid, result = res where message_id = p_message_id;
  return res;
end;
$$;
revoke all on function public.play_apply(text, timestamptz, uuid, text, text, text, text, text, text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.play_apply(text, timestamptz, uuid, text, text, text, text, text, text, timestamptz, timestamptz) to service_role;

-- 1b) The account a Play purchase belongs to, from its account tag. The app tags each purchase (setObfuscatedAccountId) with a one-way hash of
--     the user id, never the plain id (owner, 11 Dec 2026): lowercase hex SHA-256 of the lower-case user id, 64 characters. Anything that is not
--     exactly that form, or matches no account, answers null. Service role only.
create or replace function public.play_account_for_tag(p_tag text)
returns uuid language sql stable security definer set search_path = public as $$
  select u.id from auth.users u
   where p_tag ~ '^[0-9a-f]{64}$'
     and encode(sha256(convert_to(lower(u.id::text), 'UTF8')), 'hex') = p_tag
   limit 1;
$$;
revoke all on function public.play_account_for_tag(text) from public, anon, authenticated;
grant execute on function public.play_account_for_tag(text) to service_role;

-- 1c) Whether the signed-in caller may take a Play free trial (owner, 11 Dec 2026): true only when the account has no trial_ledger row (no QR,
--     Stripe or Play trial before). Answers for auth.uid() only, true or false and nothing else.
create or replace function public.vi_trial_eligible()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and not exists (select 1 from public.trial_ledger l where l.user_id = auth.uid());
$$;
revoke all on function public.vi_trial_eligible() from public, anon, authenticated;
grant execute on function public.vi_trial_eligible() to authenticated;

-- 2) Access, for one account. Each source is a candidate; the best tier wins, then the earlier source in the order below.
create or replace function public.vi_access_for(p_uid uuid)
returns table (has_access boolean, tier text, billing text, source text, state text, until timestamptz, pro_kept boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  b_rank int := -1; b_tier text; b_billing text; b_source text; b_state text; b_until timestamptz; b_kept boolean := false;
  v_email text; v_hit boolean := false; v_until timestamptz; v_te timestamptz; pr public.profiles%rowtype; e public.entitlements%rowtype; r int;
begin
  if p_uid is null then return query select false, null::text, null::text, null::text, null::text, null::timestamptz, false; return; end if;
  -- the free-access list (016)
  select lower(btrim(u.email)) into v_email from auth.users u where u.id = p_uid;
  if v_email is not null and v_email <> '' then
    select true, f.until into v_hit, v_until from public.free_access f where f.email = v_email and (f.until is null or f.until > now());
  end if;
  if v_hit then b_rank := 0; b_source := 'list'; b_state := 'active'; b_until := v_until; end if;
  -- an in-date QR trial (017)
  select t.ends_at into v_te from public.qr_trials t where t.user_id = p_uid;
  if v_te is not null and v_te > now() and b_rank < 0 then b_rank := 0; b_source := 'qr'; b_state := 'trial'; b_until := v_te; end if;
  -- Stripe, from profiles exactly as the app reads it today
  select * into pr from public.profiles p where p.id = p_uid;
  if found and (pr.is_pioneer is true or pr.is_founder is true) then
    r := case when pr.is_founder is true or pr.tier = 'founder' then 3 when pr.tier = 'pioneer' then 2 when pr.tier = 'vaulter' then 1 else 0 end;
    if r > b_rank then
      b_rank := r; b_tier := pr.tier; b_billing := pr.billing; b_source := 'stripe'; b_state := 'active'; b_until := pr.paid_until;
      b_kept := coalesce(pr.pro_kept, false);
    end if;
  end if;
  -- live Play rows, the best first
  select * into e from public.entitlements x
   where x.user_id = p_uid and x.provider = 'play'
     and (x.state in ('trial', 'active', 'grace') or (x.state = 'cancelled' and x.period_end > now()))
   order by case x.tier when 'founder' then 3 when 'pioneer' then 2 when 'vaulter' then 1 else 0 end desc, x.period_end desc nulls last
   limit 1;
  if found then
    r := case e.tier when 'founder' then 3 when 'pioneer' then 2 when 'vaulter' then 1 else 0 end;
    if r > b_rank then
      b_rank := r; b_tier := e.tier; b_billing := e.billing; b_source := 'play'; b_state := e.state;
      b_until := case when e.state = 'grace' then coalesce(e.grace_until, e.period_end) else e.period_end end;
      b_kept := false;                                                  -- the testers' Pro flag is a Stripe-only promise
    end if;
  end if;
  if b_rank < 0 then return query select false, null::text, null::text, null::text, null::text, null::timestamptz, false; return; end if;
  return query select true, b_tier, b_billing, b_source, b_state, b_until, b_kept;
end;
$$;
revoke all on function public.vi_access_for(uuid) from public, anon, authenticated;
grant execute on function public.vi_access_for(uuid) to service_role;

create or replace function public.vi_access()
returns table (has_access boolean, tier text, billing text, source text, state text, until timestamptz, pro_kept boolean)
language sql stable security definer set search_path = public as $$
  select * from public.vi_access_for(auth.uid());
$$;
revoke all on function public.vi_access() from public, anon, authenticated;
grant execute on function public.vi_access() to authenticated;

-- 3) The QR claim (017), with Play counted as a plan and the ledger as a used trial. Everything else is as 017 wrote it.
create or replace function public.vi_start_qr_trial(p_code text)
returns table (ok boolean, reason text, ends_at timestamptz)
language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_created timestamptz; v_code text := btrim(coalesce(p_code, '')); v_days int; v_ends timestamptz;
begin
  if v_uid is null then return query select false, 'signin'::text, null::timestamptz; return; end if;
  select u.created_at into v_created from auth.users u where u.id = v_uid;
  if v_created is null then return query select false, 'signin'::text, null::timestamptz; return; end if;
  if exists (select 1 from public.qr_trials t where t.user_id = v_uid) then return query select false, 'already'::text, null::timestamptz; return; end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and (p.is_pioneer is true or p.is_founder is true))
     or exists (select 1 from public.entitlements x where x.user_id = v_uid and x.provider = 'play'
                  and (x.state in ('trial', 'active', 'grace') or (x.state = 'cancelled' and x.period_end > now()))) then
    return query select false, 'on_plan'::text, null::timestamptz; return; end if;
  if exists (select 1 from public.trial_ledger l where l.user_id = v_uid) then return query select false, 'already'::text, null::timestamptz; return; end if;
  if v_created < now() - interval '24 hours' then return query select false, 'not_new'::text, null::timestamptz; return; end if;
  if v_code !~ '^[A-Za-z0-9_-]{4,40}$' then return query select false, 'code'::text, null::timestamptz; return; end if;
  begin
    update public.trial_campaigns c set uses = c.uses + 1
     where c.code = v_code and c.active and c.starts <= now() and (c.ends is null or c.ends > now()) and (c.max_uses is null or c.uses < c.max_uses)
     returning c.days into v_days;
    if v_days is null then return query select false, 'code'::text, null::timestamptz; return; end if;
    v_ends := now() + make_interval(days => v_days);
    insert into public.qr_trials as t (user_id, campaign, started_at, ends_at) values (v_uid, v_code, now(), v_ends);
    insert into public.trial_ledger(user_id, consumed_at, source) values (v_uid, now(), 'qr');
  exception when unique_violation then
    return query select false, 'already'::text, null::timestamptz; return;
  end;
  return query select true, 'ok'::text, v_ends;
end;
$$;
revoke all on function public.vi_start_qr_trial(text) from public, anon, authenticated;
grant execute on function public.vi_start_qr_trial(text) to authenticated;

-- 4) The reminder candidates (019), with a live Play plan counted as on_plan. Same signature and columns.
create or replace function public.trial_reminder_candidates(p_now timestamptz default now())
returns table (user_id uuid, email text, started_at timestamptz, ends_at timestamptz, on_plan boolean, free_listed boolean, opted_out boolean, sent text[])
language sql stable security definer set search_path = public as $$
  select t.user_id,
         u.email::text,
         t.started_at,
         t.ends_at,
         coalesce(p.is_pioneer, false) or coalesce(p.is_founder, false)
           or exists (select 1 from public.entitlements x where x.user_id = t.user_id and x.provider = 'play'
                        and (x.state in ('trial', 'active', 'grace') or (x.state = 'cancelled' and x.period_end > p_now))),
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

-- 5) Erasing an account (012's definition) also removes its store entitlements and trial ledger row and unlinks its Play events (kept without
--    the person, so a replayed notification is still a duplicate).
create or replace function public.erase_user_data(p_user UUID, p_email TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.vault_data         WHERE user_id = p_user;
  DELETE FROM public.vault_data_history WHERE user_id = p_user;
  DELETE FROM public.nw_history         WHERE user_id = p_user;
  DELETE FROM public.vision_usage       WHERE user_id = p_user;
  DELETE FROM public.user_pins          WHERE user_id = p_user;
  DELETE FROM public.tester_feedback    WHERE user_id = p_user;
  DELETE FROM public.tester_events      WHERE user_id = p_user;
  DELETE FROM public.waitlist           WHERE lower(email) = lower(p_email);
  UPDATE public.stripe_events SET user_id = NULL, email = NULL WHERE user_id = p_user OR lower(email) = lower(p_email);
  DELETE FROM public.entitlements       WHERE user_id = p_user;
  DELETE FROM public.trial_ledger       WHERE user_id = p_user;
  UPDATE public.play_events SET user_id = NULL WHERE user_id = p_user;
  DELETE FROM public.profiles           WHERE id = p_user;
END;
$$;
REVOKE ALL ON FUNCTION public.erase_user_data(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.erase_user_data(UUID, TEXT) TO service_role;
