# Self-serve cancel: what was built and what the owner approves

Owner, 6 Dec 2026: "Build self-serve cancel now". Branch `v097/self-serve-cancel` (off `v097/round`). Nothing deployed, no migration applied, no Stripe setting changed.

## Built
1. **Manage plan** (Settings, Your plan) already opens the Stripe customer portal (25 Nov). Unchanged; `tests/test_manage_plan.js`.
2. **Wording**: "Cancel any time online before day 31 for no charge" now replaces "To cancel, email hello@vault-it.co" on the sign-up page (with a portal link anyone can use), plan terms, plan wall, welcome offer, campaign modal, help and Terms section 6. hello@vault-it.co stays as the fallback.
3. **Reminder** (3 London days before the first charge, and before each yearly renewal; never monthly, never someone who has cancelled):
   - rule `supabase/functions/_shared/renewal-reminder-rule.ts`, template `renewal-reminder-email.ts` (FCA line, company footer, portal link, real amount and date);
   - migration `023_renewal_reminders.sql` (private table `subscription_billing`, `renewal_reminder_candidates`), written and tested on pglite, **not applied**;
   - `stripe-webhook` records the cancel flag, trial end and price after `stripe_apply` (best effort, `stripe_apply` untouched).
   - handler `supabase/functions/renewal-reminders` (not deployed): claims each reminder once (migration 023 `renewal_reminder_sends`, key `user_id:kind:chargeDate`), sends through the shared `mail.ts` adapter from hello@vault-it.co, releases the claim if the send fails, `?dry=1` lists who would get one. The email-engine session confirmed (6 Dec): use `sendMail()`, its own log is for the marketing sequence only, take the next free migration number (023 here; it holds 022).

## Switching it on
See `docs/CANCEL_AND_REMINDERS_DEPLOY.md` (brought up to date with the release on 1 January 2027, with the fixes from a second money review).

## Company name in the email footer
The reminder footer says "Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF" (owner's 6 Dec brief, from the email-engine session). The app, terms and sign-up page still say PT Live Design; switching them is a separate item for the owner's word.
