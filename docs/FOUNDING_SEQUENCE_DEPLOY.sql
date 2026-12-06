-- Founding Member email sequence: the daily schedule. Run ONCE in the Supabase SQL editor, with the owner's yes, AFTER
--   1) supabase/migrations/022_founding_sequence.sql is applied, and
--   2) the founding-sequence function is deployed with its secrets FOUNDING_SEQUENCE_KEY and FOUNDING_SEQUENCE_STEPS (docs/FOUNDING_SEQUENCE.md).
-- Not run by any test. Safe to re-run: the schedule is replaced by name. Written 6 Dec 2026; NOT RUN.
--
-- pg_cron runs in UTC, so the job is scheduled at 08:00 and 09:00 UTC and only calls the function when it is 09:00 in London (09:00 UK time all year).

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- The key lives in Vault (same value as the FOUNDING_SEQUENCE_KEY function secret). Make one with: openssl rand -hex 32
-- Replace <the key>, run this statement once, then clear it from the editor.
-- select vault.create_secret('<the key>', 'founding_sequence_key', 'x-sequence-key for the founding-sequence edge function');

select cron.schedule('founding-sequence-daily', '0 8,9 * * *', $job$
  select net.http_post(
    url     := 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/founding-sequence',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-sequence-key', (select decrypted_secret from vault.decrypted_secrets where name = 'founding_sequence_key')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000)
  where extract(hour from now() at time zone 'Europe/London') = 9;
$job$);

-- Checks
-- select jobid, jobname, schedule, active from cron.job where jobname = 'founding-sequence-daily';
-- select id, status_code, left(content::text, 300), created from net._http_response order by created desc limit 5;
-- Dry run now (lists who would get what, sends and records nothing; run it BEFORE scheduling):
-- select net.http_post(url := 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/founding-sequence?dry=1',
--   headers := jsonb_build_object('Content-Type', 'application/json', 'x-sequence-key', (select decrypted_secret from vault.decrypted_secrets where name = 'founding_sequence_key')),
--   body := '{}'::jsonb, timeout_milliseconds := 120000);
-- Stop: select cron.unschedule('founding-sequence-daily');
