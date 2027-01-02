-- Vault-It: the facts the renewal reminder needs (owner, 6 Dec 2026, "Build self-serve cancel now": a reminder 3 days before the first charge and
-- before each yearly renewal, so cancelling is not email-only). Database side only; the rule is supabase/functions/_shared/renewal-reminder-rule.ts,
-- the template renewal-reminder-email.ts, and the sender and send log belong to the email engine.
--   public.subscription_billing   one row per Stripe subscription: the account (from the checkout event), status (trialing | active | ...), the cancel
--                                 flag, the period end, the trial end, billing (month | year), tier, the price in pence (times quantity) and whether
--                                 a discount applies. Private: row level security on, no policy, no grant to the browser roles. Rows go when the
--                                 account is deleted. profiles is NOT changed and stripe_apply is NOT changed.
--   stripe_link_subscription(...) records which account a subscription belongs to (checkout event), so a person with two subscriptions is reminded for both.
--   stripe_note_subscription(...) written only by stripe-webhook (service role) after stripe_apply; ignores an older event than the one stored; a
--                                 cancelled subscription is never reopened; two events in the same second keep cancel = true.
--   renewal_reminder_candidates(p_now)  trialing or active subscriptions whose next charge is within 5 days, with the account's address. No figures
--                                 from anyone's vault. Which are due today is decided by the rule (London days).
-- Run order: apply this migration FIRST, then deploy stripe-webhook. It does not need 022 (Google Play). Safe to run twice. Seeds nothing.

create table if not exists public.subscription_billing (
  sub_id               text primary key,
  user_id              uuid references auth.users(id) on delete cascade,
  customer_id          text,
  status               text,
  cancel_at_period_end boolean not null default false,
  current_period_end   timestamptz,
  trial_end            timestamptz,
  billing              text check (billing in ('month', 'year')),
  tier                 text check (tier in ('vaulter', 'pioneer')),
  amount_pence         integer check (amount_pence is null or amount_pence >= 0),
  discounted           boolean not null default false,
  stripe_created       timestamptz,
  updated_at           timestamptz not null default now()
);
alter table public.subscription_billing enable row level security;
revoke all on table public.subscription_billing from public, anon, authenticated;

create or replace function public.stripe_link_subscription(p_sub text, p_customer text, p_user uuid)
returns void language sql volatile security definer set search_path = public as $$
  insert into public.subscription_billing as s (sub_id, customer_id, user_id)
  select p_sub, p_customer, u.id from auth.users u where u.id = p_user and p_sub is not null
  on conflict (sub_id) do update set user_id = excluded.user_id, customer_id = coalesce(excluded.customer_id, s.customer_id), updated_at = now();
$$;
revoke all on function public.stripe_link_subscription(text, text, uuid) from public, anon, authenticated;
grant execute on function public.stripe_link_subscription(text, text, uuid) to service_role;

create or replace function public.stripe_note_subscription(
  p_sub text, p_customer text, p_status text, p_cancel boolean, p_period_end timestamptz, p_trial_end timestamptz,
  p_billing text, p_amount integer, p_created timestamptz, p_tier text default null, p_discounted boolean default false)
returns void language sql volatile security definer set search_path = public as $$
  insert into public.subscription_billing as s (sub_id, customer_id, status, cancel_at_period_end, current_period_end, trial_end, billing, amount_pence, stripe_created, tier, discounted)
  values (p_sub, p_customer, p_status, coalesce(p_cancel, false), p_period_end, p_trial_end,
          case when p_billing in ('month', 'year') then p_billing end, p_amount, p_created,
          case when p_tier in ('vaulter', 'pioneer') then p_tier end, coalesce(p_discounted, false))
  on conflict (sub_id) do update set
    customer_id = coalesce(excluded.customer_id, s.customer_id), status = excluded.status,
    cancel_at_period_end = case when s.stripe_created = excluded.stripe_created then s.cancel_at_period_end or excluded.cancel_at_period_end else excluded.cancel_at_period_end end,
    current_period_end = coalesce(excluded.current_period_end, s.current_period_end), trial_end = excluded.trial_end,
    billing = coalesce(excluded.billing, s.billing), amount_pence = coalesce(excluded.amount_pence, s.amount_pence),
    tier = coalesce(excluded.tier, s.tier), discounted = excluded.discounted,
    stripe_created = excluded.stripe_created, updated_at = now()
  where s.status is distinct from 'canceled'
    and (s.stripe_created is null or excluded.stripe_created is null or excluded.stripe_created >= s.stripe_created);
$$;
revoke all on function public.stripe_note_subscription(text, text, text, boolean, timestamptz, timestamptz, text, integer, timestamptz, text, boolean) from public, anon, authenticated;
grant execute on function public.stripe_note_subscription(text, text, text, boolean, timestamptz, timestamptz, text, integer, timestamptz, text, boolean) to service_role;

create or replace function public.renewal_reminder_candidates(p_now timestamptz default now())
returns table (user_id uuid, email text, status text, billing text, tier text, cancel_at_period_end boolean, charge_at timestamptz, amount_pence integer, sub_id text, discounted boolean)
language sql stable security definer set search_path = public as $$
  select u.id, u.email::text, s.status, s.billing, coalesce(s.tier, p.tier), s.cancel_at_period_end,
         case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end,
         s.amount_pence, s.sub_id, s.discounted
    from public.subscription_billing s
    join auth.users u on u.id = coalesce(s.user_id, (select x.id from public.profiles x where x.stripe_subscription_id = s.sub_id limit 1))
    left join public.profiles p on p.id = u.id
   where s.status in ('trialing', 'active')
     and u.email is not null and btrim(u.email) <> ''
     and (case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end) > p_now
     and (case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end) <= p_now + interval '5 days'
   order by 7, u.id, s.sub_id;
$$;
revoke all on function public.renewal_reminder_candidates(timestamptz) from public, anon, authenticated;
grant execute on function public.renewal_reminder_candidates(timestamptz) to service_role;

-- The once-only send record (the email engine's own log is for its marketing sequence, so this is a separate one, the same shape as migration 019):
--   public.renewal_reminder_sends  one row per reminder sent: user_id (deleted with the account) · key ('user:kind:chargeDate') · sent_at.
--   renewal_reminder_claim(p_user, p_key)    true when this call recorded it (first time), false when already recorded; claimed before the send.
--   renewal_reminder_release(p_user, p_key)  undoes a claim when the send failed, so the next run tries again.
create table if not exists public.renewal_reminder_sends (
  user_id uuid not null references auth.users(id) on delete cascade,
  key     text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.renewal_reminder_sends enable row level security;
revoke all on table public.renewal_reminder_sends from public, anon, authenticated;

create or replace function public.renewal_reminder_claim(p_user uuid, p_key text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  insert into public.renewal_reminder_sends(user_id, key) values (p_user, p_key) on conflict (user_id, key) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end;
$$;
revoke all on function public.renewal_reminder_claim(uuid, text) from public, anon, authenticated;
grant execute on function public.renewal_reminder_claim(uuid, text) to service_role;

create or replace function public.renewal_reminder_release(p_user uuid, p_key text)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.renewal_reminder_sends where user_id = p_user and key = p_key;
$$;
revoke all on function public.renewal_reminder_release(uuid, text) from public, anon, authenticated;
grant execute on function public.renewal_reminder_release(uuid, text) to service_role;

-- the keys already sent to each candidate, for the rule's "sent" list
create or replace function public.renewal_reminder_sent(p_users uuid[])
returns table (user_id uuid, key text) language sql stable security definer set search_path = public as $$
  select user_id, key from public.renewal_reminder_sends where user_id = any(p_users);
$$;
revoke all on function public.renewal_reminder_sent(uuid[]) from public, anon, authenticated;
grant execute on function public.renewal_reminder_sent(uuid[]) to service_role;
