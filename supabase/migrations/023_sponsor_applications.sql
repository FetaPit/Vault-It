-- Applications for a membership sponsored by Vault-It (vault-it.co/apply, function sponsor-apply).
-- Only the server can read or write them. Answers older than 12 months are deleted.
create table if not exists public.sponsor_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null unique,
  first_name text not null,
  answers jsonb not null,
  privacy_version text not null
);
alter table public.sponsor_applications enable row level security;
revoke all on public.sponsor_applications from public, anon, authenticated;
grant select, insert, update, delete on public.sponsor_applications to service_role;

-- a repeat address keeps the first application (nobody can overwrite another person's answers)
create or replace function public.sponsor_apply(p_email text, p_first_name text, p_answers jsonb, p_privacy_version text)
returns void language sql security definer set search_path = public as $$
  delete from public.sponsor_applications where created_at < now() - interval '12 months';
  insert into public.sponsor_applications (email, first_name, answers, privacy_version)
  values (lower(p_email), p_first_name, p_answers, p_privacy_version)
  on conflict (email) do nothing;
$$;
revoke all on function public.sponsor_apply(text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.sponsor_apply(text, text, jsonb, text) to service_role;

-- the daily sweep, where pg_cron is available, so deletion does not wait for the next applicant
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('sponsor-applications-sweep', '17 3 * * *',
      $job$delete from public.sponsor_applications where created_at < now() - interval '12 months'$job$);
  end if;
end $$;
