# Switching on self-serve cancel and the reminder emails

One runbook for all of it. Written 1 January 2027 on branch `v099/cancel-and-reminders`. **Nothing here has been done.**

- **Self-serve cancel**: wording, and "Manage plan" (already live) through Stripe's portal.
- **Deleting an account cancels the plan** (owner, 2 January 2027): `pin-auth` cancels at Stripe first, then deletes.
- **Renewal reminders**: 3 days before the first charge and before each yearly renewal. Never for monthly renewals, cancelled plans or Lifetime.
- **QR trial reminders**: day 23 and day 29 of the no-card trial. The code is already on the release branch; the function is not deployed.

State checked on 1 January 2027 (read only): migrations up to 021 are applied, including `019_trial_reminders`. `022_entitlements` (Google Play) and `023_renewal_reminders` are not. `stripe-webhook` is version 6 and `pin-auth` version 9, both matching the release branch. Neither reminder function is deployed.

**023 is safe without 022.** It touches nothing 022 creates, and it was tested on a database without 022. Keep the number 023.

"Pete" steps are done by Pete in a browser. "Claude" steps are asked for in a Claude Code session and done only after Pete says yes.

## Part A. Check Stripe (Pete, browser, dashboard.stripe.com, live mode)

1. **Pete.** Settings, Billing, Customer portal. Cancellations on, **at the end of the billing period**; cancellation reasons on; update payment method on; invoice history on; plan switching off.
2. **Pete.** Open `https://billing.stripe.com/p/login/4gM9AN3D0gvv5yR7SS2VG00` in a private window. It must show an email sign-in for this account. Its last part is the same as a retired payment link's, so check it is the portal and not a checkout.
3. **Pete.** Developers, Webhooks, the `stripe-webhook` endpoint. It must listen to: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
4. **Pete.** Settings, Billing, subscriptions and emails. Turn **off** Stripe's own "trial ending" and "upcoming renewal" emails, or people get two (or keep Stripe's and skip Part D).
5. **Pete.** Keep these payment links **on** after 22 February 2027: ...VG09, ...VG02, ...VG0b, ...VG0m, ...VG0n. Anyone whose QR trial started before launch still buys through them at the beta price.
6. **Pete.** Check how many emails a day the Resend plan allows. Sign-in codes share the allowance.
7. **Pete.** Developers, API keys, **Create restricted key** (live mode), name it "Cancel on account deletion". Set **Subscriptions: Write** and leave every other permission at None. Then Supabase, Edge Functions, Secrets: add it as `STRIPE_CANCEL_KEY`. Do not paste it into a chat, a file or a commit.

## Part B. Server: cancel record and cancel on delete (before the app release)

The release in Part C says deleting cancels the plan, so this part must be live first. Do Part A step 7 before any of it: a release push that changes `supabase/functions/` redeploys `pin-auth` by itself (`deploy-edge-functions.yml`, not `stripe-webhook`), and without the key nobody with a Stripe record can delete.

1. **Claude, after Pete says yes.** Apply migration `023_renewal_reminders.sql`.
2. **Claude, after Pete says yes.** Deploy `stripe-webhook` with `--no-verify-jwt`. It now answers 500 if the reminder record cannot be saved, so Stripe sends the event again, and it cancels a subscription paid for an account that has been deleted. Uses `STRIPE_CANCEL_KEY` (Part A, step 7).
3. **Claude, after Pete says yes.** Record the subscriptions that already exist. Claude reads the live list from Stripe (read only) and, for each trialing or active one, calls `stripe_link_subscription` and `stripe_note_subscription` once. Without this, a second subscription on an account can be missed by the reminder and by cancel on delete. In the same pass Claude lists any account with two live subscriptions, and any stored Stripe reference that Stripe does not know (a test-mode one would stop that account being deleted): **Pete** decides what to do with each. Do not rely on resending old events: Stripe keeps them only for a limited time.
4. **Claude, after Pete says yes.** Deploy `pin-auth` with `--no-verify-jwt`. It also handles sign-in, so straight after: **Pete** signs in with his PIN. Never change `PIN_PEPPER`.
5. **Live test.** **Pete** makes a second account with a test email of his own, starts a free trial with his own card, then deletes the account in the app. **Claude (read only)** checks Stripe shows the subscription **canceled** (not "cancels on"), with no invoice charged.

How cancel on delete behaves:

- Order: cancel at Stripe first, delete second. If Stripe cannot be reached, refuses, or the key is missing while the account has a plan on record, **nothing is deleted** and the person is told to try again or email. Pressing delete again is the retry, and it is safe.
- Cancels straight away, with no proration, no new invoice and no refund. Stripe stops collecting unpaid invoices for it.
- Finds plans by the account's own Stripe references, never by email address, so a plan paid with a different email is still cancelled. A payment Stripe took that never matched an account is not found: cancel it by hand.
- **Delete requests by email:** cancel the subscription in Stripe yourself **before** deleting the account.
- A payment made through an old link after the account is gone is cancelled by the webhook, but money already taken is not refunded: its log says to check.
- A Google Play plan cannot be cancelled by us. The app and the public page tell the person how.
- A new Stripe account (Vault-It Ltd) needs a new `STRIPE_CANCEL_KEY`, and plans left on the old account make deletion stop with an error until cancelled by hand.

## Part C. App and website wording

1. **Claude, after Pete says yes.** Release this branch, after Part B: set `VI_PRIVACY_DATE` to the release day and update the three tests that pin it. `/release` (CI green on the exact commit, Pete's phone check, backup branch, Pete moves the release branch from the laptop).

## Part D. Renewal reminder emails (after Parts B and C)

1. **Pete.** Supabase, Edge Functions, Secrets: add `RENEWAL_REMINDERS_KEY` (a long random value). `RESEND_API_KEY` is already there. Optional: `PORTAL_URL`, `MAIL_PROVIDER`.
2. **Claude, after Pete says yes.** Deploy `renewal-reminders` with `--no-verify-jwt`.
3. **Claude, after Pete says yes.** Dry run: `POST .../functions/v1/renewal-reminders?dry=1` with header `x-reminders-key`. It sends and records nothing and lists masked addresses, the kind and the charge date. Compare with Stripe.
4. **Live test** (below). Do it before the schedule.
5. **Claude, after Pete says yes.** Run `docs/RENEWAL_REMINDERS_DEPLOY.sql` (hourly, 09:00 to 13:59 London). The key also goes into Supabase Vault as `renewal_reminders_key`; **Pete** pastes it.

### Live test

1. **Pete.** In the app, with a test email address of your own, start a Vaulter monthly free trial with your own card.
2. **Claude (read only).** Check the row in `subscription_billing`: your account, `trialing`, £3.99, not cancelled.
3. **Claude, after Pete says yes.** For that one row, set `trial_end` to 3 days from now. Dry run: only it should be new in the list. Then a real run (it also sends to anyone else who is genuinely due).
4. **Pete.** Check the email: amount, date, the button opens the portal. The date is the test date, not your real one.
5. **Pete.** Press Manage plan, sign in with the email you paid with, cancel. Stripe should show "cancels on" the trial end.
6. **Claude (read only).** The row now has `cancel_at_period_end` true and a dry run does not list it. No charge will follow.

## Part E. QR trial reminders

1. Migration `019_trial_reminders.sql` is already applied. Nothing to do.
2. **Pete.** Add the secret `TRIAL_REMINDERS_KEY` (long random value; changing it later breaks the stop links in emails already sent). Optional: `REMINDER_FROM`, `APP_URL`. The sending domain vault-it.co must be verified in Resend.
3. **Claude, after Pete says yes.** Deploy `trial-reminders` with `--no-verify-jwt`.
4. **Claude, after Pete says yes.** Dry run (`?dry=1`, header `x-reminders-key`).
5. **Claude, after Pete says yes.** Live test on Pete's own QR test account: set its `qr_trials.started_at` back 23 days, dry run, real run (it also sends to anyone else genuinely due). **Pete** checks the email and the stop link, then Claude restores the date.
6. **Claude, after Pete says yes.** Run `docs/TRIAL_REMINDERS_DEPLOY.sql` (09:00 London). **Pete** pastes the key into Vault as `trial_reminders_key`.

Before Google Play goes live (022), teach `trial-reminders` to skip people who pay through Play, or they will still be asked to choose a plan.

## How to undo

| What | Undo (each is **Claude, after Pete says yes**) |
| --- | --- |
| Renewal emails | `select cron.unschedule('renewal-reminders-daily');` then delete the `renewal-reminders` function or its secret |
| QR trial emails | `select cron.unschedule('trial-reminders-daily');` then delete the `trial-reminders` function or its secret |
| Webhook | Redeploy `supabase/functions/stripe-webhook` from the release commit before this one (version 6 behaviour) |
| Migration 023 | Leave it: nothing else reads it. To remove, drop its two tables and `stripe_link_subscription`, `stripe_note_subscription` and `renewal_reminder_*` functions, after the webhook is undone |
| App wording | Revert the release commit and release again |
| Cancel on delete | Release the old wording first, then redeploy `pin-auth` and `stripe-webhook` from the release commit before this one (pin-auth version 9), and **Pete** deletes the restricted key |
| Stripe settings | **Pete** switches them back in the dashboard |

Emails already sent cannot be recalled.

## Known limits

- **Deleting an account cannot cancel a Google Play plan**, and refunds nothing automatically.
- **Refunds and disputes** are not handled: a refunded plan stays active and can still be reminded. Cancel the subscription in Stripe when refunding; remove Lifetime access by hand.
- **Two subscriptions on one account**: both are reminded, but the account's access still follows only the latest one (this is how the live webhook already works). Cancel the spare one in Stripe if it happens.
- **Buying Lifetime while subscribed** does not cancel the subscription.
- A payment the webhook cannot match to an account (`no account matched` in its logs) gets no reminder.
- The portal sign-in uses the email paid with, which may differ from the Vault-It sign-in email.
- A new Stripe account for Vault-It Ltd would change the portal address, price ids and webhook secret.
