-- Vault-It: the Founding Member email sequence, five emails (owner, 6 Dec 2026 pick "Email engine live"; copy: docs/marketing/FOUNDING_MEMBER_SEQUENCE.md).
-- The emails are sent by the founding-sequence edge function; this migration is only the database side. WRITTEN, NOT APPLIED: it needs the owner's yes.
--   public.founding_sequence_sends   one row per email sent: waitlist_id (deleted with the list row) · step 1 to 5 · sent_at. The primary key
--                                    (waitlist_id, step) is what makes each email go at most once. Private: row level security on, no policy, no
--                                    grant to the browser roles.
--   founding_sequence_candidates(p_now)  the people who may be mailed: status 'confirmed' AND marketing_consent (PECR: only double opt-in
--                                    subscribers who ticked the news and offers box; email 1 is promotional too). Returns the address, status, consent, confirmed_at,
--                                    the steps already sent, the time of the last send, and on_plan (an account with the same address is on a
--                                    plan or is a founder: they are not sent offers for a plan they already hold). Reads no figures.
--   founding_sequence_claim(p_id, p_step)  true when this call recorded the send (first time), false when it was already recorded OR the person has
--                                    unsubscribed or lost consent since the list was read: the function claims before it sends, so two runs at once
--                                    cannot both send and nobody who just unsubscribed is mailed. founding_sequence_release undoes a claim when the
--                                    send failed, so the next run tries again.
-- Unsubscribing uses the existing waitlist_unsubscribe (migration 009) through the signed link, so it needs nothing new here.
-- All three functions are service-role only (SECURITY DEFINER, fixed search_path). The repo is public, so this migration seeds nothing.
-- The daily schedule needs a secret, so it is not here: docs/FOUNDING_SEQUENCE_DEPLOY.sql, run by hand with the owner's yes.
-- Run order: after 021; apply this migration, then deploy founding-sequence and set its secrets, then the schedule. Safe to run twice.

create table if not exists public.founding_sequence_sends (
  waitlist_id uuid     not null references public.waitlist(id) on delete cascade,
  step        smallint not null check (step between 1 and 5),
  sent_at     timestamptz not null default now(),
  primary key (waitlist_id, step)
);
alter table public.founding_sequence_sends enable row level security;
revoke all on table public.founding_sequence_sends from public, anon, authenticated;

create or replace function public.founding_sequence_candidates(p_now timestamptz default now())
returns table (id uuid, email text, status text, marketing_consent boolean, confirmed_at timestamptz, sent int[], last_sent_at timestamptz, on_plan boolean)
language sql stable security definer set search_path = public as $$
  select w.id,
         w.email::text,
         w.status::text,
         w.marketing_consent,
         w.confirmed_at,
         coalesce((select array_agg(s.step::int order by s.step) from public.founding_sequence_sends s where s.waitlist_id = w.id), '{}'::int[]),
         (select max(s.sent_at) from public.founding_sequence_sends s where s.waitlist_id = w.id),
         exists (select 1 from auth.users u join public.profiles p on p.id = u.id
                  where lower(btrim(u.email)) = lower(btrim(w.email)) and (coalesce(p.is_pioneer, false) or coalesce(p.is_founder, false)))
    from public.waitlist w
   where w.status = 'confirmed' and w.marketing_consent = true and w.confirmed_at is not null and w.confirmed_at <= p_now
   order by w.confirmed_at, w.id;
$$;
revoke all on function public.founding_sequence_candidates(timestamptz) from public, anon, authenticated;
grant execute on function public.founding_sequence_candidates(timestamptz) to service_role;

create or replace function public.founding_sequence_claim(p_id uuid, p_step int)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  if p_step is null or p_step < 1 or p_step > 5 then raise exception 'bad step'; end if;
  insert into public.founding_sequence_sends(waitlist_id, step)
  select w.id, p_step from public.waitlist w where w.id = p_id and w.status = 'confirmed' and w.marketing_consent = true
  on conflict (waitlist_id, step) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end;
$$;
revoke all on function public.founding_sequence_claim(uuid, int) from public, anon, authenticated;
grant execute on function public.founding_sequence_claim(uuid, int) to service_role;

create or replace function public.founding_sequence_release(p_id uuid, p_step int)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.founding_sequence_sends where waitlist_id = p_id and step = p_step;
$$;
revoke all on function public.founding_sequence_release(uuid, int) from public, anon, authenticated;
grant execute on function public.founding_sequence_release(uuid, int) to service_role;
