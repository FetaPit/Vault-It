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

## The owner's steps (nothing here was done by Claude)
Order: A, then B, then C. Everything in a browser, signed in to Stripe (live mode).

**A. Check the portal does what the new wording says** (dashboard.stripe.com, Settings, Billing, Customer portal)
1. Open the portal configuration `bpc_1Ufpyk9mgKf6Hnty0SXE4Xka` (the one linked at `…/p/login/4gM9AN3D0gvv5yR7SS2VG00`).
2. Cancellations: on, "Cancel at end of billing period" (a trial then ends with no charge). Cancellation reasons on.
3. Update payment method on, invoice history on, plan switching off (as now). Nothing to change if it already reads this way.
4. Test with a test-mode subscription (toggle Test mode, same steps): start a trial through a test Payment Link, open the portal login, cancel, and confirm the subscription shows "cancels on <trial end>" and no invoice is created.

**B. Webhook events** (Developers, Webhooks, the endpoint for `stripe-webhook`)
1. Confirm it listens to `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` (it already must, for plans). No new event types.

**C. Release gates (ask Claude in a session, each needs your yes)**
1. Apply migration 023 (after the email engine's 022), then deploy `stripe-webhook`.
2. Set the secret `RENEWAL_REMINDERS_KEY` (Supabase, Edge Functions, Secrets), deploy `renewal-reminders` with `--no-verify-jwt`, and try `?dry=1`.
3. Release the app and sign-up page (laptop, `/release`).
4. Schedule the function daily at 09:00 London with pg_cron, like `docs/TRIAL_REMINDERS_DEPLOY.sql` (a copy for this function is a follow-up once you say yes).
5. **Backfill, or existing trials get no reminder.** `subscription_billing` is filled only by Stripe subscription events that arrive after the webhook is deployed, so every subscription already running (including any trial whose first charge is soon, such as the one due 26 Dec) has no row. After step 1, in Stripe (Developers, Webhooks, the `stripe-webhook` endpoint, Event deliveries) open the latest `customer.subscription.updated` event for each live subscription and press Resend; or ask Claude to insert the rows once from Stripe's own data, with your yes. Without this those people get no reminder (their charge is unaffected).
6. A subscription with no price from Stripe is skipped by the rule (no email that names no amount).
Until steps 1 and 2 are done nothing is sent; the webhook logs a warning and carries on.

## Company name in the email footer
The reminder footer says "Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF" (owner's 6 Dec brief, from the email-engine session). The app, terms and sign-up page still say PT Live Design; switching them is a separate item for the owner's word.
