-- Renewal reminder emails (before the first charge and each yearly renewal): the schedule. Run ONCE in the Supabase SQL editor, with the owner's
-- yes, AFTER
--   1) supabase/migrations/023_renewal_reminders.sql is applied,
--   2) stripe-webhook and renewal-reminders are deployed and the secret RENEWAL_REMINDERS_KEY is set, and
--   3) a dry run has been read (docs/CANCEL_AND_REMINDERS_DEPLOY.md).
-- Not run by any test. Safe to re-run: the schedule is replaced by name.
--
-- pg_cron runs in UTC, so the job is scheduled hourly from 08:00 to 13:00 UTC and only calls the function from 09:00 to 13:59 London time,
-- across the clock changes. Several runs a day: each run sends at most 100 and stops after 90 seconds, and the next run takes what is left.
-- A reminder already sent is never sent again.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- The key lives in Vault (same value as the RENEWAL_REMINDERS_KEY function secret). Make one with: openssl rand -hex 32
-- Replace <the key> below, run this statement once, then clear it from the editor.
-- select vault.create_secret('<the key>', 'renewal_reminders_key', 'x-reminders-key for the renewal-reminders edge function');

select cron.schedule('renewal-reminders-daily', '0 8-13 * * *', $job$
  select net.http_post(
    url     := 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/renewal-reminders',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-reminders-key', (select decrypted_secret from vault.decrypted_secrets where name = 'renewal_reminders_key')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000)
  where extract(hour from now() at time zone 'Europe/London') between 9 and 13;
$job$);

-- Checks
-- select jobid, jobname, schedule, active from cron.job where jobname = 'renewal-reminders-daily';
-- select status_code, content from net._http_response order by created desc limit 5;   -- "left" above 0 at 13:00 means more runs are needed
-- Undo
-- select cron.unschedule('renewal-reminders-daily');
