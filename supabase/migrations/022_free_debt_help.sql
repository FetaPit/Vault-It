-- Vault-It 022 (written as 016 on 3 Dec; renumbered 6 Dec because live 016 to 021 came from the release line, 016 being the e-mail
-- free-access list, a separate feature): free debt help access by partner code (owner, 3 Dec 2026: "for those coming for debt advice, engaging in debt advice,
-- such as Step Charity or National Debt Line, they can use the tool for free, but just the dashboard, budgeting and debt tabs. The
-- rest are gated ... So the next step up would be Vaulter subscription." Decided 3 Dec: a partner code unlocks it, no card.
-- Brief: docs/briefs/FREE_DEBT_HELP_ACCESS.md.)
--   partner_codes            code, partner name, active, created. Nobody in the browser can read or list it (RLS on, no grants).
--   profiles.free_access     the partner's name once a good code is redeemed; free_access_at when. The browser cannot write them
--                            (profiles_paid_guard, as with tier). A paid plan always wins: the app reads is_pioneer / is_founder first.
--   redeem_partner_code(c)   signed-in callers only. Answers {status: ok | wrong | off | wait | paid | signin, partner?, retry_after?}.
--                            Six tries an hour per account (rate_hit from 008), so codes cannot be guessed.
-- Switching a code off stops new redemptions and leaves access already given (the owner can change this later).
-- Run order: the owner's yes, apply this migration, then release the app (an app without it reads no free_access: nobody gets free
-- access by accident; an app with it on a server without this migration steps back to the older columns). Safe to run twice.

create table if not exists public.partner_codes (
  code       text primary key check (code = upper(code) and code ~ '^[A-Z0-9]{4,40}$'),
  partner    text not null check (length(partner) between 1 and 80),
  active     boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.partner_codes enable row level security;
revoke all on public.partner_codes from public, anon, authenticated;

-- the codes the owner may switch on once a charity agrees (owner's call); created switched off
insert into public.partner_codes (code, partner, active) values
  ('STEPCHANGE', 'StepChange', false),
  ('NATDEBTLINE', 'National Debtline', false)
on conflict (code) do nothing;

alter table public.profiles
  add column if not exists free_access    text,
  add column if not exists free_access_at timestamptz;

-- The guard (replaces 015's, same columns plus the two new ones): the browser's hands off, silently.
create or replace function public.profiles_paid_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    new.is_pioneer := false; new.is_founder := false; new.plan := null; new.paid_at := null; new.paid_until := null;
    new.stripe_customer_id := null; new.stripe_subscription_id := null; new.stripe_synced_at := null; new.is_beta := false;
    new.tier := null; new.billing := null; new.pro_kept := false;
    new.free_access := null; new.free_access_at := null;
  else
    new.is_pioneer := old.is_pioneer; new.is_founder := old.is_founder; new.plan := old.plan; new.paid_at := old.paid_at;
    new.paid_until := old.paid_until; new.stripe_customer_id := old.stripe_customer_id;
    new.stripe_subscription_id := old.stripe_subscription_id; new.stripe_synced_at := old.stripe_synced_at; new.is_beta := old.is_beta;
    new.tier := old.tier; new.billing := old.billing; new.pro_kept := old.pro_kept;
    new.free_access := old.free_access; new.free_access_at := old.free_access_at;
  end if;
  return new;
end;
$$;
revoke all on function public.profiles_paid_guard() from public, anon, authenticated;

create or replace function public.redeem_partner_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); c text; pc public.partner_codes%rowtype; pr public.profiles%rowtype; ok boolean; wait integer;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into pr from public.profiles where id = uid;
  if found and (coalesce(pr.is_pioneer, false) or coalesce(pr.is_founder, false)) then return jsonb_build_object('status', 'paid'); end if;
  if found and pr.free_access is not null then return jsonb_build_object('status', 'ok', 'partner', pr.free_access); end if;
  select h.allowed, h.retry_after into ok, wait from public.rate_hit('partner:' || uid::text, 6, 3600) h;
  if not ok then return jsonb_build_object('status', 'wait', 'retry_after', wait); end if;
  c := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  select * into pc from public.partner_codes where code = c;
  if not found then return jsonb_build_object('status', 'wrong'); end if;
  if not pc.active then return jsonb_build_object('status', 'off'); end if;
  insert into public.profiles (id, free_access, free_access_at) values (uid, pc.partner, now())
  on conflict (id) do update set free_access = excluded.free_access, free_access_at = excluded.free_access_at;
  return jsonb_build_object('status', 'ok', 'partner', pc.partner);
end;
$$;
revoke all on function public.redeem_partner_code(text) from public, anon, authenticated;
grant execute on function public.redeem_partner_code(text) to authenticated;
