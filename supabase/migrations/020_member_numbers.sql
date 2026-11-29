-- Vault-It: member numbers for Lifetime accounts (owner, 29 Nov 2026: "keep lifetime and generted profile card which allow lifetime access"; answers: the
-- owner is "Founder #000", buyers are #001 to #100, numbered by "Order of payment"). Seeds NOTHING. Safe to run twice. Run order: after 018 (019 is not needed).
-- Needs only what 011 added to profiles (is_founder, paid_at, stripe_synced_at); it does not touch stripe_apply, so stripe-webhook needs no change.
--
--   public.member_numbers         one row per numbered account: user_id (the account; the row goes with it) · number (0 to 100, unique) · assigned_at.
--                                 Number 0 is the owner's, set by hand (see the statement at the foot). Buyers get 1, 2, 3 ... in order of payment.
--                                 Row level security on, no policy and no grant: neither anon nor a signed-in browser can read or write the table.
--   public.member_number_counter  one row: the last buyer number given out. Locked while a number is given (FOR UPDATE), so two payments at the same moment
--                                 are numbered one after the other, and a rolled-back payment hands its number back (no gaps from retries). It only ever
--                                 goes up: deleting an account never frees a number for someone else.
--   public.vi_assign_member_number(uuid)  SECURITY DEFINER, fixed search_path, nobody can call it but the database itself. Numbers a Lifetime account once; an
--                                 account that already has a number is left alone (re-runs, replays and refunds never renumber). A 101st buyer gets no number
--                                 and a warning line in the database log, never a duplicate and never a failed payment.
--   trigger profiles_member_number  after a profile becomes Lifetime (is_founder) WITH a Stripe record (stripe_synced_at): that is stripe_apply's founder path.
--                                 A Lifetime licence set by hand (no Stripe record) is not numbered: that is how the owner stays out of the buyers' 100.
--   public.vi_member_number()     SECURITY DEFINER, fixed search_path: the signed-in caller's OWN number, or null (no number, not Lifetime, or not signed in).
--                                 Execute for authenticated only.
-- Backfill: Lifetime accounts that already have a Stripe record and no number are numbered now, in order of payment (paid_at, then Stripe sync time, then id).
-- The count it numbers is printed as a notice. To see it first, run the SELECT at the foot (commented).

create table if not exists public.member_numbers (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  number      int  not null,
  assigned_at timestamptz not null default now(),
  constraint member_numbers_number_chk check (number between 0 and 100),
  constraint member_numbers_number_key unique (number)
);
create table if not exists public.member_number_counter (
  one  boolean primary key default true check (one),
  last int not null default 0 check (last between 0 and 100)
);
alter table public.member_numbers enable row level security;
alter table public.member_number_counter enable row level security;
revoke all on table public.member_numbers from public, anon, authenticated;
revoke all on table public.member_number_counter from public, anon, authenticated;

create or replace function public.vi_assign_member_number(p_user uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_user is null then return null; end if;
  select number into n from public.member_numbers where user_id = p_user;
  if found then return n; end if;                                        -- already numbered: never renumber
  insert into public.member_number_counter(one, last) values (true, 0) on conflict (one) do nothing;
  perform 1 from public.member_number_counter where one for update;       -- one payment at a time
  select number into n from public.member_numbers where user_id = p_user; -- numbered while this one waited for the lock
  if found then return n; end if;
  select last + 1 into n from public.member_number_counter where one;
  if n > 100 then
    raise warning 'vi_assign_member_number: all 100 Lifetime numbers are taken; account % has no number', p_user;
    return null;
  end if;
  update public.member_number_counter set last = n where one;
  insert into public.member_numbers(user_id, number) values (p_user, n);
  return n;
end;
$$;
revoke all on function public.vi_assign_member_number(uuid) from public, anon, authenticated;

create or replace function public.profiles_member_number() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Numbering must never stop a payment: this trigger runs inside stripe_apply's UPDATE, so an error here would fail the webhook and the buyer would
  -- not become Lifetime. The block is a subtransaction: on any error the counter bump is rolled back too, and the account is left without a number.
  begin
    perform public.vi_assign_member_number(new.id);
  exception when others then
    raise warning '020: member number not given to %: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.profiles_member_number() from public, anon, authenticated;
drop trigger if exists profiles_member_number on public.profiles;
create trigger profiles_member_number after insert or update of is_founder, stripe_synced_at on public.profiles
  for each row when (new.is_founder is true and new.stripe_synced_at is not null) execute function public.profiles_member_number();

create or replace function public.vi_member_number()
returns int language sql stable security definer set search_path = public as $$
  select m.number from public.member_numbers m join public.profiles p on p.id = m.user_id
   where m.user_id = auth.uid() and p.is_founder is true;
$$;
revoke all on function public.vi_member_number() from public, anon, authenticated;
grant execute on function public.vi_member_number() to authenticated;

-- Backfill, in order of payment. The numbering function takes the lock, so this is as safe as a payment arriving.
do $$
declare r record; c int := 0;
begin
  for r in select id from public.profiles p
            where p.is_founder is true and p.stripe_synced_at is not null
              and not exists (select 1 from public.member_numbers m where m.user_id = p.id)
            order by p.paid_at nulls last, p.stripe_synced_at, p.id loop
    if public.vi_assign_member_number(r.id) is not null then c := c + 1; end if;
  end loop;
  raise notice '020 backfill: % Lifetime account(s) numbered', c;
end $$;

-- ── By hand, once, after this migration (the coordinator; never put the owner's email in the repository) ──
-- How many the backfill would number (run BEFORE the migration; it reads only):
--   select count(*) from public.profiles where is_founder is true and stripe_synced_at is not null;
-- The owner is Founder #000. Replace OWNER_EMAIL, run once:
--   insert into public.member_numbers(user_id, number)
--     select p.id, 0 from public.profiles p join auth.users u on u.id = p.id where lower(u.email) = lower('OWNER_EMAIL')
--   on conflict (user_id) do update set number = 0;
-- (If the owner's profile had been numbered by the backfill, this moves it to 0; that buyer number is not reused.)
