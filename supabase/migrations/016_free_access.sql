-- Vault-It: free access by a server-side list of e-mail addresses (owner, 28 Nov 2026: "I need to beable to access with [the owner's address]
-- without paying"; picked: a server-side free-access list, "option one but ensure new users with access get the onboarding always").
-- On the list: the owner (no end date) and named beta testers until launch (22 Feb 2027); "data kept" when access ends, and they then meet
-- the normal card wall. The repo is public, so this migration seeds NOTHING: the rows are added by hand in the SQL editor, with the
-- owner's yes (lower-case address, an end date or null for no end date, a reason).
--   public.free_access      email (lower case, the key) · until (null = no end date; access ends at that moment) · reason · added_at
--                           Row level security on and no policy, and no grant to the browser roles: nobody can read or change the list
--                           from the app. The owner's SQL editor (postgres) and the service role can.
--   public.vi_free_access() the only way the app learns anything: it answers for the signed-in caller's own address and nothing else,
--                           one row (free, until). An address that is not on the list, a row whose end date has passed, and anon all
--                           answer free = false and until = null, so the answer never says whether any other address is listed.
-- Free access is not a payment: nothing in profiles changes (is_pioneer, plan, tier and the Stripe columns stay as stripe_apply leaves
-- them), so the account never looks paid in Stripe terms, and a free-access account can still subscribe.
-- The app asks after the profile read (paywall/plan-wall.js, auth/sync.js). Before this migration is applied the call fails with
-- "function does not exist" and the app behaves exactly as before (no free access).
-- Run order: apply this migration, then add the rows. Safe to run twice.

create table if not exists public.free_access (
  email    text primary key check (email = lower(btrim(email)) and position('@' in email) > 1 and length(email) <= 254),
  until    timestamptz,
  reason   text,
  added_at timestamptz not null default now()
);
alter table public.free_access enable row level security;
revoke all on table public.free_access from public, anon, authenticated;

-- The caller's own answer. The address comes from auth.users for auth.uid() (the account's confirmed e-mail), not from anything
-- the browser sends, so it cannot be pointed at another address.
create or replace function public.vi_free_access()
returns table (free boolean, until timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_email text; v_until timestamptz; v_hit boolean := false;
begin
  if auth.uid() is null then return query select false, null::timestamptz; return; end if;
  select lower(btrim(u.email)) into v_email from auth.users u where u.id = auth.uid();
  if v_email is null or v_email = '' then return query select false, null::timestamptz; return; end if;
  select true, f.until into v_hit, v_until from public.free_access f
   where f.email = v_email and (f.until is null or f.until > now());
  if v_hit then return query select true, v_until; else return query select false, null::timestamptz; end if;
end;
$$;
revoke all on function public.vi_free_access() from public, anon, authenticated;
grant execute on function public.vi_free_access() to authenticated;
