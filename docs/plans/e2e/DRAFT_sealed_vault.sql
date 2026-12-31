-- DRAFT ONLY. NOT A MIGRATION. Not applied anywhere. Lives outside supabase/migrations on purpose.
-- Plan: docs/plans/E2E_ENCRYPTION.md. Needs the owner's explicit yes, a number, tests and review before it moves.
-- The server stores sealed (encrypted) rows and wrapped keys. It never receives a key, a recovery code or readable figures.
-- Assumes 001, 006, 008, 011, 012 and 015 are applied (check with list_migrations first).

-- 1) One row per account that uses sealing: the vault key, wrapped by a key made from the recovery code on the device.
create table if not exists public.vault_keys (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  key_version  integer not null default 1 check (key_version >= 1),
  wrapped_key  text not null check (char_length(wrapped_key) between 40 and 400),   -- base64: IV + wrapped key + tag
  kdf          text not null default 'HKDF-SHA256' check (kdf in ('HKDF-SHA256')),
  salt         text not null check (char_length(salt) between 20 and 100),
  created_at   timestamptz not null default now(),
  sealed_at    timestamptz                                                         -- set once, by vault_seal_finish()
);
alter table public.vault_keys enable row level security;
revoke all on public.vault_keys from anon, authenticated;
grant select on public.vault_keys to authenticated;
grant insert (user_id, wrapped_key, salt) on public.vault_keys to authenticated;    -- no update: a new code goes through a reviewed function
create policy "own key read"   on public.vault_keys for select to authenticated using ((select auth.uid()) = user_id);
create policy "own key create" on public.vault_keys for insert to authenticated with check ((select auth.uid()) = user_id);

-- 2) Sealed rows. A separate table, so an older app build can never mistake a sealed row for an empty area and overwrite it.
create table if not exists public.vault_sealed (
  user_id     uuid not null references public.vault_keys(user_id) on delete cascade,
  key         text not null check (char_length(key) between 1 and 40),
  key_version integer not null default 1,
  iv          text not null check (char_length(iv) = 16),                           -- 96-bit IV, base64
  ct          text not null check (char_length(ct) between 24 and 4000000),
  updated_at  timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.vault_sealed enable row level security;
revoke all on public.vault_sealed from anon, authenticated;
grant select, insert, update, delete on public.vault_sealed to authenticated;
create policy "own sealed data" on public.vault_sealed for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 3) Version history for sealed rows: same rules as 006 (deletes and big shrinks always, edits once per 5 minutes, 180 days).
create table if not exists public.vault_sealed_history (
  id bigint generated always as identity primary key,
  user_id uuid not null, key text not null, key_version integer not null, iv text not null, ct text not null,
  row_updated timestamptz, archived_at timestamptz not null default now(), reason text
);
create index if not exists vault_sealed_history_lookup on public.vault_sealed_history (user_id, key, archived_at desc);
alter table public.vault_sealed_history enable row level security;
revoke all on public.vault_sealed_history from anon, authenticated;
grant select on public.vault_sealed_history to authenticated;
create policy "own sealed history" on public.vault_sealed_history for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.vault_sealed_archive() returns trigger
language plpgsql security definer set search_path = public as $$
declare why text;
begin
  if tg_op = 'UPDATE' and new.ct = old.ct then return new; end if;
  if tg_op = 'DELETE' then why := 'deleted';
  elsif length(new.ct) < length(old.ct) / 2 then why := 'shrunk';
  elsif not exists (select 1 from public.vault_sealed_history h where h.user_id = old.user_id and h.key = old.key
                     and h.archived_at > now() - interval '5 minutes') then why := 'edited';
  end if;
  if why is not null then
    insert into public.vault_sealed_history(user_id, key, key_version, iv, ct, row_updated, reason)
      values (old.user_id, old.key, old.key_version, old.iv, old.ct, old.updated_at, why);
    delete from public.vault_sealed_history h where h.user_id = old.user_id and h.key = old.key and h.archived_at < now() - interval '180 days';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function public.vault_sealed_archive() from public, anon, authenticated;
drop trigger if exists vault_sealed_archive_trg on public.vault_sealed;
create trigger vault_sealed_archive_trg before update or delete on public.vault_sealed
  for each row execute function public.vault_sealed_archive();

-- 4) Finish sealing. The app calls this only after it has read every sealed row back and opened it. It refuses unless each readable
--    row has a sealed twin at least as new, then removes the readable rows, their history and the profile answers. One transaction.
create or replace function public.vault_seal_finish() returns timestamptz
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select sealed_at into at from public.vault_keys where user_id = uid for update;
  if not found then raise exception 'no vault key'; end if;
  if at is not null then return at; end if;
  -- the same lock the guard in part 5 takes, so a write from another device cannot slip in between the check and the delete
  perform pg_advisory_xact_lock(hashtext('vault_seal:' || uid::text));
  if exists (select 1 from public.vault_data d where d.user_id = uid
              and not exists (select 1 from public.vault_sealed s where s.user_id = uid and s.key = d.key and s.updated_at >= d.updated_at)) then
    raise exception 'not every area is sealed';
  end if;
  delete from public.vault_data         where user_id = uid;
  delete from public.vault_data_history where user_id = uid;       -- after the delete above, whose trigger archives once more
  delete from public.nw_history         where user_id = uid;
  update public.profiles set phone = null, job = null, dream = null, goal = null, save_arch = null, spend_arch = null where id = uid;
  update public.vault_keys set sealed_at = now() where user_id = uid returning sealed_at into at;
  return at;
end;
$$;
revoke all on function public.vault_seal_finish() from public, anon;
grant execute on function public.vault_seal_finish() to authenticated;

-- 5) Once sealed, no readable figures come back, even from an old app build or another device still running one.
create or replace function public.vault_plain_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('vault_seal:' || new.user_id::text));
  if exists (select 1 from public.vault_keys k where k.user_id = new.user_id and k.sealed_at is not null) then
    raise exception 'this account is sealed: update the app' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.vault_plain_guard() from public, anon, authenticated;
drop trigger if exists vault_plain_guard_trg on public.vault_data;
create trigger vault_plain_guard_trg before insert or update on public.vault_data for each row execute function public.vault_plain_guard();

-- The app writes these profile answers at every sign-in (auth.js, _completeAuth). For a sealed account they are dropped, not refused.
create or replace function public.profiles_sealed_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.vault_keys k where k.user_id = new.id and k.sealed_at is not null) then
    new.phone := null; new.job := null; new.dream := null; new.goal := null; new.save_arch := null; new.spend_arch := null;
  end if;
  return new;
end;
$$;
revoke all on function public.profiles_sealed_guard() from public, anon, authenticated;
drop trigger if exists profiles_sealed_guard on public.profiles;
create trigger profiles_sealed_guard before insert or update on public.profiles for each row execute function public.profiles_sealed_guard();

-- 6) Sponsored places. Readable by Vault-It on purpose (who has a place, until when). No figures and no form answers here.
create table if not exists public.sponsors (
  id smallint generated always as identity primary key,
  name text not null unique,                                       -- 'Vault-It' until a named sponsor has signed
  created_at timestamptz not null default now()
);
create table if not exists public.sponsored_places (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  sponsor_id smallint not null references public.sponsors(id),
  place      text not null check (place in ('two_year', 'one_year', 'discount')),   -- UNCONFIRMED place types and numbers
  starts_on  date not null default current_date,
  ends_on    date
);
alter table public.sponsors enable row level security;
alter table public.sponsored_places enable row level security;
revoke all on public.sponsors, public.sponsored_places from anon, authenticated;

-- 7) What a sponsor may be told: how many places are taken, nothing about a person. Groups under p_min show as null ("fewer than 10").
--    Service role only. Vault-It sends the numbers; no sponsor gets a sign-in to the database.
create or replace function public.sponsor_counts(p_sponsor smallint, p_min integer default 10)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('minimum_group', greatest(p_min, 10),
                            'places_taken', case when count(*) >= greatest(p_min, 10) then count(*) end)
    from public.sponsored_places where sponsor_id = p_sponsor;
$$;
revoke all on function public.sponsor_counts(smallint, integer) from public, anon, authenticated;
grant execute on function public.sponsor_counts(smallint, integer) to service_role;

-- 8) Still to write when this becomes a real migration (left out so the draft cannot be mistaken for finished):
--    * erase_user_data (latest copy: 012) must also delete vault_sealed, vault_sealed_history (twice: the trigger archives), vault_keys, sponsored_places
--    * restore of a sealed version, a new recovery code (re-wrap), and "start again" for someone who has lost every key
--    * a size cap per account on sealed rows and history
