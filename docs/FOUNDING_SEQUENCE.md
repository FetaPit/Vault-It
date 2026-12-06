# Founding Member email sequence: how it sends (built 6 Dec 2026, NOT deployed)

Owner pick, 6 Dec 2026: "Email engine live". Copy and timing: `docs/marketing/FOUNDING_MEMBER_SEQUENCE.md`; the sendable copy is `supabase/functions/founding-sequence/email.ts`; read all five rendered in `docs/marketing/founding-previews/` (`node tools/render_founding_emails.js`).

## What it does
- Emails 1 to 5 on London days 0, 2, 5, 9, 14 after the person confirmed their address. Weekdays only, one a day at most, each once, in order. A step more than 7 days late is dropped, and a person who has had nothing only starts at email 1 within its window, so switching it on never mails old members mid-sequence.
- Only `status = 'confirmed'` and `marketing_consent = true` (double opt-in plus the news and offers tick). Never an unsubscribed person, never a plan holder or founder. Checked in SQL (migration 022), in code, and again at claim time, so an unsubscribe a second before sending still wins.
- Every mail: the signed unsubscribe link (same link and page as `waitlist-join`), `List-Unsubscribe` and one-click headers, "Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF", the FCA line.
- Fails closed: nothing live sends unless `FOUNDING_SEQUENCE_STEPS` lists the emails that are on. Email 3 still has three `[solicitor]` markers (life of the service, what it excludes, the 14 days): while a marker is in the copy it is never sent, whatever the switch says. Emails 4 and 5 go on their own days without it.
- Stops on or after 22 Feb 2027 (the copy names beta prices).
- Provider: through `_shared/mail.ts`: Resend until the secret `MAIL_PROVIDER=lettermint` is set (`docs/LETTERMINT_OWNER_CHECKLIST.md`).
- Beta-list welcome ("Why Vault-It exists", on confirming) is `waitlist-join` and the older `waitlist-welcome`: already on the same adapter, unchanged.

## Live steps (each needs the owner's own yes; nothing is done yet)
1. Lettermint steps 1 to 5 of `docs/LETTERMINT_OWNER_CHECKLIST.md` (account, domain, DNS records, verify, `LETTERMINT_API_TOKEN` secret entered by the owner).
2. Decide the copy: the three `[solicitor]` lines (solicitor's read), and whether anyone confirmed before today should be started (the sender will not).
3. Apply migration `022_founding_sequence.sql` (before deploying the function).
4. Set secrets, entered by the owner: `FOUNDING_SEQUENCE_KEY` (`openssl rand -hex 32`) and `FOUNDING_SEQUENCE_STEPS` (`1,2,4,5`; add `3` only after the markers are removed from the copy). `PIN_PEPPER` is only read, never changed.
5. Deploy `founding-sequence` with `--no-verify-jwt`.
6. Switch release: privacy notice naming Lettermint (`VI_MAIL_PROVIDER`, `site/trust.html`), then `MAIL_PROVIDER=lettermint` (checklist steps 6 to 7).
7. Dry run (`?dry=1`), read who would get what, then run `docs/FOUNDING_SEQUENCE_DEPLOY.sql` for the 09:00 London schedule.
Stop at any point: `select cron.unschedule('founding-sequence-daily');` or empty `FOUNDING_SEQUENCE_STEPS`.
