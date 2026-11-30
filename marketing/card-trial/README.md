# Business card: 30 days free, no card

Owner, 30 Nov 2026: "QR code business card that gives users 30 day free trial without putting in card details and only asked at the end." Decisions: **Vaulter monthly**, and on day 30 with no card the account **pauses and keeps the figures**.

## What happens

1. Someone scans the card and lands on vault-it.co/pete. New button: **Try Vault-It: 30 days free, no card**. It opens `app.vault-it.co/?trial=card`.
2. They create their account. The plan screen opens on Monthly and says "Vaulter is free for 30 days, no card needed" (see `plan-wall-from-card-390.png`).
3. "Start 30 days free" opens a Stripe checkout that asks for name and email only.
4. Before day 31 they can add a card, and the plan carries on at £3.99 a month during the beta (kept while they stay subscribed), or £5.99 a month for anyone who starts after the beta.
5. With no card by day 30, Stripe pauses the subscription. The app shows the plan screen again, their figures stay saved, and every plan is now charged at checkout. There is no second free trial.

The trial runs during and after the beta (owner, 30 Nov: "keep it going after beta at full price"). It is offered only to an account with no Stripe history.

## Done

- **Stripe (live account), two links, both switched off:**
  - Beta: `plink_1UhRCk9mgKf6Hntyt33l5wQq`, https://buy.stripe.com/28E9ANehE5QRbXf5KK2VG0o, Vaulter £3.99 a month (`price_1UYB4B9mgKf6HntykphmVwvp`).
  - After the beta: `plink_1UhTkc9mgKf6HntyfgRuqI6V`, https://buy.stripe.com/cNiaER2yWbbb4uN3CC2VG0p, Vaulter £5.99 a month (`price_1UbPbt9mgKf6HntyB1fL72qQ`).
  - Both: 30-day trial, no card collected, pause at trial end with no card. Metadata `tier=vaulter`, `interval=month`, so the stripe-webhook reads them with no change. The app picks the link by the beta date, the same switch as every other price.
- **App and card page:** `card-no-card-trial.patch`, against `brand-rollout` at 7bcce5c2 (checked: applies cleanly).
  - `src/app/paywall/stripe-config.js`: the link, `viCardTrial` / `viCardDone`, the terms line.
  - `src/app/paywall/plan-wall.js`: opens on Monthly and shows the no-card headline for card visitors.
  - `src/app/connections/connections.js`: remembers `?trial=card` and cleans the address.
  - `src/app/auth/sync.js`: mirrors `stripe_synced_at` as `vi_stripe_seen` (one trial per account).
  - `site/pete/index.html`: the new button.
  - Tests: new `tests/test_card_trial.js` (20 checks, including after the beta). `test_pete_card` checks the button. `test_plans` and `test_plan_tiers` now expect 17 links (was 15).
- **Tests run:** these 15 pass: test_card_trial, test_pete_card, test_plan_tiers, test_plans, test_card_wall (and _no_trial, _return, _trial_emphasis, _wording), test_tier_prices, test_tiers, test_tester_welcome, test_beta_client, test_stripe_server, test_site. The full suite has not been run.

No Supabase, migration, edge function or secret was changed. The existing database already treats `paused` as off a plan (migration 015).

## To release (owner)

1. On a branch off `brand-rollout`: `git apply marketing/card-trial/card-no-card-trial.patch`, then `node tools/build_app.js` (rebuilds `index.html`), then `bash scripts/run-tests.sh all`.
2. Release as usual.
3. **Switch the beta link on** in Stripe (the Vaulter £3.99 link with "30 days free, no card needed"). On the day the beta closes, switch it off and the £5.99 one on, with the other after-beta links.
4. **Turn on trial reminders** in Stripe: Settings, Billing, Subscriptions and emails, "Send a reminder email 7 days before a free trial ends", and switch on the customer portal so the email can carry an "add payment method" link. This is the "ask for the card at the end" step. UK subscription rules are tightening on trial reminders, so keep it on.
5. Scan the printed card on a phone and run it end to end with a test email.

## Worth knowing

- The printed QR codes don't change: they already open vault-it.co/pete.
- A paused subscription stays paused in Stripe. When the person later picks a plan, it's a new subscription. You can cancel old paused ones in the dashboard now and then.
- When the beta date moves to 28 Feb 2027 (`../BETA_DATE_CHANGE_BRIEF.md`), the switch to the £5.99 trial link moves with it. Nothing else to change.
