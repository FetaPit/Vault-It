-- Vault-It: the facts the renewal reminder needs (owner, 6 Dec 2026, "Build self-serve cancel now": a reminder 3 days before the first charge and
-- before each yearly renewal, so cancelling is not email-only). Database side only; the rule is supabase/functions/_shared/renewal-reminder-rule.ts,
-- the template renewal-reminder-email.ts, and the sender and send log belong to the email engine.
--   public.subscription_billing   one row per Stripe subscription: status (trialing | active | ...), cancel_at_period_end, the period end, the trial
--                                 end, billing (month | year) and the price in pence, as Stripe says. Private: row level security on, no policy, no
--                                 grant to the browser roles. profiles is NOT changed and stripe_apply is NOT changed.
--   stripe_note_subscription(...) written only by stripe-webhook (service role) after stripe_apply; ignores an older event than the one stored.
--   renewal_reminder_candidates(p_now)  the people with a trialing or active subscription whose next charge is within 5 days: address, status,
--                                 billing, tier, the cancel flag, the charge time and the price. No figures from anyone's vault. Which are due today
--                                 is decided by the rule (London days).
-- Run order: apply this migration, then deploy stripe-webhook; the reminder sender needs the email engine. Safe to run twice. Seeds nothing.

create table if not exists public.subscription_billing (
  sub_id               text primary key,
  customer_id          text,
  status               text,
  cancel_at_period_end boolean not null default false,
  current_period_end   timestamptz,
  trial_end            timestamptz,
  billing              text check (billing in ('month', 'year')),
  amount_pence         integer check (amount_pence is null or amount_pence >= 0),
  stripe_created       timestamptz,
  updated_at           timestamptz not null default now()
);
alter table public.subscription_billing enable row level security;
revoke all on table public.subscription_billing from public, anon, authenticated;

create or replace function public.stripe_note_subscription(
  p_sub text, p_customer text, p_status text, p_cancel boolean, p_period_end timestamptz, p_trial_end timestamptz,
  p_billing text, p_amount integer, p_created timestamptz)
returns void language sql volatile security definer set search_path = public as $$
  insert into public.subscription_billing as s (sub_id, customer_id, status, cancel_at_period_end, current_period_end, trial_end, billing, amount_pence, stripe_created)
  values (p_sub, p_customer, p_status, coalesce(p_cancel, false), p_period_end, p_trial_end,
          case when p_billing in ('month', 'year') then p_billing end, p_amount, p_created)
  on conflict (sub_id) do update set
    customer_id = coalesce(excluded.customer_id, s.customer_id), status = excluded.status, cancel_at_period_end = excluded.cancel_at_period_end,
    current_period_end = coalesce(excluded.current_period_end, s.current_period_end), trial_end = excluded.trial_end,
    billing = coalesce(excluded.billing, s.billing), amount_pence = coalesce(excluded.amount_pence, s.amount_pence),
    stripe_created = excluded.stripe_created, updated_at = now()
  where s.stripe_created is null or excluded.stripe_created is null or excluded.stripe_created >= s.stripe_created;
$$;
revoke all on function public.stripe_note_subscription(text, text, text, boolean, timestamptz, timestamptz, text, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.stripe_note_subscription(text, text, text, boolean, timestamptz, timestamptz, text, integer, timestamptz) to service_role;

create or replace function public.renewal_reminder_candidates(p_now timestamptz default now())
returns table (user_id uuid, email text, status text, billing text, tier text, cancel_at_period_end boolean, charge_at timestamptz, amount_pence integer)
language sql stable security definer set search_path = public as $$
  select p.id, u.email::text, s.status, s.billing, p.tier, s.cancel_at_period_end,
         case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end,
         s.amount_pence
    from public.subscription_billing s
    join public.profiles p on p.stripe_subscription_id = s.sub_id
    join auth.users u on u.id = p.id
   where s.status in ('trialing', 'active')
     and u.email is not null and btrim(u.email) <> ''
     and (case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end) > p_now
     and (case when s.status = 'trialing' then coalesce(s.trial_end, s.current_period_end) else s.current_period_end end) <= p_now + interval '5 days'
   order by 7, p.id;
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
