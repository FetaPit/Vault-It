-- QR trial reminder emails (day 23 and day 29): the daily schedule. Run ONCE in the Supabase SQL editor, with the owner's yes, AFTER
--   1) supabase/migrations/019_trial_reminders.sql is applied, and
--   2) the trial-reminders function is deployed with its secret TRIAL_REMINDERS_KEY (supabase/functions/README.md, "Trial reminders").
-- Not run by any test. Safe to re-run: the schedule is replaced by name.
--
-- pg_cron runs in UTC, so the job is scheduled at 08:00 and 09:00 UTC and only calls the function when it is 09:00 in London.
-- That gives 09:00 UK time daily all year round, across the clock changes.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- The key lives in Vault (same value as the TRIAL_REMINDERS_KEY function secret). Make one with: openssl rand -hex 32
-- Replace <the key> below, run this statement once, then clear it from the editor. To rotate: vault.update_secret(id, '<new key>'), set the
-- function secret to the same value (the stop links in emails already sent stop working when the key changes).
-- select vault.create_secret('<the key>', 'trial_reminders_key', 'x-reminders-key for the trial-reminders edge function');

select cron.schedule('trial-reminders-daily', '0 8,9 * * *', $job$
  select net.http_post(
    url     := 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/trial-reminders',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-reminders-key', (select decrypted_secret from vault.decrypted_secrets where name = 'trial_reminders_key')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000)
  where extract(hour from now() at time zone 'Europe/London') = 9;
$job$);

-- Checks
-- select jobid, jobname, schedule, active from cron.job where jobname = 'trial-reminders-daily';
-- select * from cron.job_run_details where jobid in (select jobid from cron.job where jobname = 'trial-reminders-daily') order by start_time desc limit 10;
-- select id, status_code, left(content::text, 300), created from net._http_response order by created desc limit 5;
-- Dry run now (lists who would get what, sends nothing):
-- select net.http_post(url := 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/trial-reminders?dry=1',
--   headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminders-key', (select decrypted_secret from vault.decrypted_secrets where name = 'trial_reminders_key')),
--   body := '{}'::jsonb, timeout_milliseconds := 120000);
-- Stop: select cron.unschedule('trial-reminders-daily');
