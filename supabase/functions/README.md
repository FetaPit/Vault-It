> E-mail goes through `_shared/mail.ts`: Resend by default, Lettermint when the `MAIL_PROVIDER=lettermint` secret is set (`LETTERMINT_API_TOKEN`). Switch-over, DNS and rollback: `docs/LETTERMINT.md`.

# Vault-It — Supabase Edge Functions

## send-auth-email

Sends branded magic-link sign-in emails via Resend HTTP API.  
Bypasses Supabase SMTP entirely — zero SMTP configuration needed.

### Deploy (one-time setup)

**1. Install Supabase CLI**
```bash
npm install -g supabase
```

**2. Link to your project**
```bash
cd /path/to/Vault-It
supabase login
supabase link --project-ref legpubblzgknxdtvsant
```

**3. Set secrets**
```bash
# Your Resend API key (Resend dashboard → API Keys)
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx

# From address — must be verified in Resend, or use onboarding@resend.dev for testing
supabase secrets set FROM_EMAIL="Vault-It <noreply@yourdomain.com>"

# App redirect URL after magic link click
supabase secrets set APP_URL=https://fetapit.github.io/Vault-It/
```

**4. Deploy the function**
```bash
supabase functions deploy send-auth-email --no-verify-jwt
```

That's it. The app will automatically use the Edge Function for all sign-in emails.

### How it works

1. User enters email in app → app calls `supabase.functions.invoke('send-auth-email')`
2. Edge Function uses Supabase Admin API to generate a secure magic link
3. Resend delivers the branded email directly
4. User clicks link → Supabase auth completes → app unlocks

### Resend free tier note

On Resend's free plan, `FROM_EMAIL` must be `onboarding@resend.dev` and you can only
send to email addresses you've verified in the Resend dashboard. To send to any address,
add and verify your own domain in Resend → Domains.

### Abuse limits

This endpoint creates accounts and sends e-mail, so it is metered (migration `008_auth_rate_limit.sql`, `rate_hit()`):
per mailbox 8/hour (`+tags`, Gmail dots and googlemail.com count as one mailbox), per IP 60/hour (an IPv6 address counts as its /64), whole service 200/hour.
The cheap, bounded keys are checked first (IP, then service, then mailbox) so a flood of junk addresses writes almost nothing. A refused request returns `429 { error: 'rate_limited', retryAfter }`
and the app shows the wait instead of falling back. Tunable with secrets `RATE_EMAIL_PER_HOUR`, `RATE_IP_PER_HOUR`,
`RATE_GLOBAL_PER_HOUR` (a room of testers shares one public IP, so keep the per-IP number generous). Counters are keyed by a salted hash,
never a raw address or IP. If the limiter table is missing the function **fails open** (and logs) rather than locking everyone out —
so apply migration 008 **before** relying on it. Addresses are validated strictly and HTML-escaped in the e-mail body.

Resend's free plan allows 100 e-mails/day: for a launch-night room of testers, upgrade Resend (and keep `RATE_GLOBAL_PER_HOUR` below your quota).

### Human check (Cloudflare Turnstile)

Set the secret `TURNSTILE_SECRET` (the widget's secret) to require a Turnstile token (`captchaToken` in the request) — `403 { error: 'captcha' }` without a valid one,
`503 { error: 'captcha_unavailable' }` if Cloudflare cannot be asked (it never skips the check then). The token's site must be in `TURNSTILE_HOSTNAMES`
(default `app.vault-it.co,fetapit.github.io`). Order: per-IP counter → human check → service-wide and per-mailbox counters, so a script that cannot pass the check cannot use up the shared allowances.
Leave the secret unset until the client that sends tokens is live (see `docs/CUTOVER.md`). Also enable CAPTCHA (Turnstile) in Supabase → Authentication → Attack Protection so the built-in
`/auth/v1/otp` endpoint is not a way round it.

### Fallback

If the Edge Function is not deployed or fails (5xx / timeout), the app falls back to
Supabase's built-in `signInWithOtp` (only while the human check is **off**; with it on there is no fallback) (rate-limited to ~4 emails/hour per project). It does **not** fall back when our own limit says 429.


## waitlist-welcome

The landing page's join form. `POST { email }` saves the address to `public.waitlist` (a repeat address is not an error and gets the
same answer) and e-mails a short welcome with the beta link, from `hello@vault-it.co` with replies to `hello@vault-it.co`
(`WELCOME_FROM`, `WELCOME_REPLY_TO`, `APP_URL` override). Limits through `rate_hit` (migration 008): 20 an hour per IP, 3 a day per
mailbox (+tags and Gmail dots count as one), 100 an hour overall (`RATE_WL_*`). If the e-mail cannot be sent the address is still
saved and the answer says `emailed: false`; if the function is unreachable the page saves the address directly.
Deploy: `supabase functions deploy waitlist-welcome --no-verify-jwt`. Needs `RESEND_API_KEY` and the `vault-it.co` domain verified in Resend.

## pin-auth

Email + PIN sign-in for returning users on any device.

1. Run `supabase/migrations/004_user_pins.sql` once (SQL Editor, or `supabase db push`). It creates the
   locked-down `user_pins` table and the atomic `pin_begin_attempt` / `pin_reset_attempts` functions.
2. Deploy: `supabase functions deploy pin-auth --no-verify-jwt`
   (optional: `supabase secrets set PIN_PEPPER=<random>`; defaults to the service-role key).

Actions: `status` (does this email have a PIN?), `set` / `remove` (JWT **plus** re-authentication: a sign-in within the last
15 minutes, or the current PIN in `current` — same lockout; a token alone can no longer install its own PIN),
`login` (email + 6-digit PIN → one-time code the app exchanges for a real session) and
`delete` (JWT + PIN → erases the account and everything stored about it, see below).
PINs are PBKDF2-hashed server-side; 5 wrong tries lock the account for 15 min, doubling every further 5. `set` refuses trivially
guessable PINs (`400 pin_weak`: all-same, runs, repeats, a short list of the most common).

`status` and `login` are also metered per IP (migration 008): 300 and 60 per 10 min by default (`RATE_PIN_STATUS_PER_10MIN`,
`RATE_PIN_LOGIN_PER_10MIN`) → `429 { error: 'rate_limited', retryAfter }`, checked *before* a PIN attempt is spent.

`delete` (GDPR erasure): requires the user's own JWT. If the account has a PIN it must be supplied and is checked with the same
lockout as sign-in; if it has none, the sign-in must be within the last 15 minutes (`403 recent_login`). It calls
`erase_user_data()` (migration 008 — order matters because `vault_data` archives rows into `vault_data_history` when deleted) and
only then deletes the auth user (`500 partial` if that step fails — the data is already gone, a retry completes it) and sweeps once more.
Limited to 10 per IP per hour.

`delete` also ends the account's plan at Stripe (owner, 2 Jan 2027), after the identity checks and **before** anything is erased:
`_shared/stripe-cancel.ts` cancels every live subscription of the account at once (no proration, no refund). The ids come from `profiles` and
`subscription_billing` (migration 023; skipped while that table does not exist), plus Stripe's own list for each of those customers. Answers:
`{ok:true, cancelled:n}`; `502 {error:'billing'}` when a plan could not be cancelled (nothing erased; pressing delete again is the retry); any error
answer carries `cancelled:n` when n is above 0. Secret: `STRIPE_CANCEL_KEY`, a restricted Stripe key with Subscriptions: Write only. Without it an account
with a Stripe record cannot be deleted (`billing`), so set the secret **before** deploying. Google Play plans are not cancelled here.
Also run: `supabase/migrations/008_auth_rate_limit.sql` once (before deploying either function).


## portfolio-vision

Reads holdings out of screenshots of an investing app, as an alternative to connecting a platform.

1. Run `supabase/migrations/005_vision_usage.sql` once (daily per-user cap table + `vision_take()`).
2. Set the secret: `supabase secrets set ANTHROPIC_API_KEY=<key>` (optional: `VISION_MODEL`, `VISION_DAILY_CAP`, default 30 images/user/day).
3. Deploy: `supabase functions deploy portfolio-vision --no-verify-jwt`

Needs the signed-in user's JWT. Sends 1–4 images to Claude (vision, forced tool call), then looks up ticker
candidates on Yahoo Finance. Nothing is stored. The app turns value ÷ live price into a share count.

## house-3d

Relay for Meshy AI text-to-3D, used by House Builder → "Generate with AI". Meshy's API does not accept
browser (CORS) requests, so the app calls this function, which forwards to `api.meshy.ai` and streams the finished
GLB back. The user's Meshy key (⚙ Settings, stored on their device) is sent per request; an optional project secret
`MESHY_API_KEY` is used only when a request carries no key. Downloads are limited to `https://*.meshy.ai/…` URLs.

Actions: `create` (preview shape, `auto_size` real-world metres, GLB) → `status` → `refine` (textures) → `status` →
`download`. Deployed with `--no-verify-jwt`.

> Note (Oct 2026): the GitHub Action "Deploy Supabase Edge Functions" fails with `401 Invalid access token` —
> the repository secret `SUPABASE_ACCESS_TOKEN` needs renewing (Supabase dashboard → Account → Access Tokens, then
> GitHub → Settings → Secrets and variables → Actions). house-3d v1 was deployed directly on 20 Oct 2026.

## waitlist-join

The beta list behind `vault-it.co/sign-up` (migration `009_waitlist_optin.sql` must be applied first). Double opt-in: `join` stores a pending request and
e-mails a confirmation link (`SITE_URL` + `sign-up/confirm?t=…`); `confirm` applies the person's choices (testing, marketing) and records the consent
wording version and time; `unsubscribe` needs the HMAC-signed link from any of our e-mails. Limits per IP / overall / mailbox (`RATE_WAITLIST_*`) use
`rate_hit` (migration 008); Turnstile is checked when `TURNSTILE_SECRET` is set (allowed hostnames `WAITLIST_TURNSTILE_HOSTNAMES`, default `vault-it.co`). A join with no token (the page could not load the check) is still accepted, on a stricter allowance: `RATE_WAITLIST_NOTOKEN_IP_PER_HOUR` (default 5) and `RATE_WAITLIST_NOTOKEN_GLOBAL_PER_HOUR` (default 60); a token that is present but wrong is refused. Lower the global one if unsolicited confirmation mails become a concern.
Uses `RESEND_API_KEY`, `FROM_EMAIL`, `PIN_PEPPER` (signs unsubscribe links — never change it, or old links stop working).

```
supabase functions deploy waitlist-join --no-verify-jwt
```
Tests: `tests/test_waitlist_server.js` (function), `tests/test_009.mjs` (SQL on pglite), `tests/test_signup_page.js` (pages in a browser).


## E-mail templates (brand, 30 Oct 2026)

`send-auth-email` (sign-in code), `waitlist-join` (beta list confirm) and `waitlist-welcome` (older single-step welcome) share the same inline
`brandShell()`: Night palette from the brand book (background `#080808`, card `#080D14`, text `#E8E8E8`, teal `#44C0B9`, gold button `#E8C56A`),
the Vault-It wordmark with the brick as the hyphen, the tagline, and a footer with "Not regulated by the FCA. Not financial advice." and the trader
address. Tables and inline styles only; no web fonts or images, so nothing is fetched when an e-mail opens (Syne, DM Sans and Share Tech Mono are
named first in the font stacks and used where installed). The shell is pasted into each function rather than imported, because the server tests
transform each `index.ts` on its own. Preview: `node shots/_email_preview.js` after copying it from the session scratchpad, or render the
functions' HTML with the tests' esbuild stub. Deploying the three functions is a production change and needs the owner's explicit yes.

## stripe-webhook (secure paid gateway)

The only way an account becomes paid. Stripe sends payment events here; the function checks the `Stripe-Signature` header
(HMAC-SHA256 with the endpoint's signing secret, 5-minute window) before reading anything, then applies the event once through
`stripe_apply` (migration 011). The browser can no longer set `is_pioneer`, `is_founder`, `plan`, `paid_until`, `is_beta` or the
Stripe ids on its profile: a trigger silently keeps the server's values.

Handled: `checkout.session.completed` and `checkout.session.async_payment_succeeded` (the account comes from `client_reference_id`,
which the app adds to every Payment Link; else the Stripe customer; else the checkout e-mail), `customer.subscription.created`,
`.updated`, `.deleted` (renewals, late payments, cancellations). A payment says its **tier** (`vaulter`, `pioneer`, `founder`) and **billing**
(`month`, `year`, `once`), read from our own Payment Link and price ids, then `metadata.tier` + `metadata.interval` (what the 13 Nov 2026 links,
prices and subscriptions carry), then the old `metadata.plan` names (monthly = Vaulter monthly, yearly = Pioneer yearly). The interval alone is
never used to guess a tier. A checkout whose tier cannot be told changes nothing; a subscription event whose tier cannot be told still updates
status and dates and leaves the tier as recorded. Test-mode events are ignored unless `STRIPE_ALLOW_TEST=1`.

**A payment for a deleted account (2 Jan 2027).** When nobody matched a checkout and the account it names no longer exists, its new subscription is
cancelled with the same helper and key (no refund: the log line says to check whether money was taken). If the account lookup or the cancel fails the answer
is 500 and Stripe sends the event again. Without `STRIPE_CANCEL_KEY` it is logged, to cancel by hand. Test: `tests/test_delete_cancels_plan.mjs`.

**Tier and billing (migration 015, 13 Nov 2026; written and tested, not applied).** `profiles.tier`, `profiles.billing` and `profiles.pro_kept`;
`plan` stays as a mirror for older app builds (vaulter = monthly, pioneer = yearly, founder = founder). `pro_kept` is true for an account already on
Vaulter when 015 is applied (owner, 13 Nov: "Gate, testers keep"): it keeps the Pro features while it stays on that subscription. Run order, needs
Pete's yes for each production step: apply `015_plan_tier.sql`, then deploy `stripe-webhook` (an older database refuses the new arguments, so the
function must not go first), then release the app, then switch the new Payment Links on (they are inactive in Stripe until then).

**Go-live order (needs Pete's yes; production database and functions).** Done 31 Oct 2026: steps 1 to 3 (endpoint `we_1UWd6t9mgKf6Hntyhibk3fEK`) and 5; step 4 (the secret) is Pete's, in the Supabase dashboard.
1. Apply `supabase/migrations/011_paid_gateway.sql`.
2. Deploy: `supabase functions deploy stripe-webhook --no-verify-jwt` (Stripe sends no Supabase token; the signature is the check).
3. Stripe Dashboard → Developers → Webhooks → Add endpoint `https://legpubblzgknxdtvsant.supabase.co/functions/v1/stripe-webhook`,
   events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`. Copy its signing secret (`whsec_…`).
4. `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_…` (comma-separate two while rotating).
5. Release the app (it detects the new columns and switches to the profile by itself; on an older server it behaves as before).
6. Check: `select id, kind, result, received_at from stripe_events order by received_at desc limit 20;` A `no_user` row has the
   checkout e-mail so it can be linked by hand: `update profiles set is_pioneer = true, plan = 'monthly', tier = 'vaulter', billing = 'month' where id = '…';` (Pioneer yearly: `plan = 'yearly', tier = 'pioneer', billing = 'year'`; Lifetime: `is_founder = true, plan = 'founder', tier = 'founder', billing = 'once'`)

Tests: `tests/test_011.mjs` and `tests/test_015.mjs` (database, real Postgres), `tests/test_stripe_server.js` (function), `tests/test_paid_gateway.js` (app).

## Tester feedback (tester-feedback, feedback-digest)

The in-app Feedback sheet, targeted questions, short surveys and the activity log for beta testers, and the owner's daily and weekly
digests. Spec and owner's decisions: `docs/TESTER_FEEDBACK.md`. Tables and limits: migration `012_tester_feedback.sql` (RLS on, no
client policies; only these functions read or write, with the service role).

**tester-feedback** (`POST`, the signed-in user's `Authorization: Bearer` token, checked with `auth.getUser`):
- `{kind:'feedback', text, rating, moment, question, choice, screenshot, context}` → `{ok, id}`. Valid with at least one of text
  (up to 4,000), rating (1 to 5) or choice (up to 60). `question` is a targeted question id (`[a-z0-9_]`, up to 40). The screenshot is a
  `data:image/jpeg;base64,` string up to 700 KB with figures already hidden by the app; context up to 32 KB.
- `{kind:'survey', survey:'day3'|'day14'|'day25'|..., answers:[{q, choice?, text? (1,000), score? 0 to 10}] (1 to 8), context}` →
  `{ok, id}`, one row with `survey` + `answers` (the text column holds a short joined summary for search).
- `{kind:'events', session:<uuid>, events:[{t, ev, tab, el, ms}] (up to 200)}` → `{ok, n}`; `ev` is one of `session_start`,
  `session_end`, `tab`, `feature`, `error`.
- Errors: 400 bad body, 401 not signed in, 413 too large, 429 limited (20 feedback or surveys a day, 60 event batches an hour per tester,
  enforced in the database with a per-tester lock). Amounts and digits are stripped from the action trail and event labels on the server too.
- After storing, Claude triages the row (`{type, severity 1-4, area, summary, steps}`, surveys also `sentiment` -2..2 and
  `honest_takeaway`), after the answer is sent where the runtime allows. A failed or unusable reply leaves the row untriaged for the
  digest. Severity 4 e-mails `OWNER_EMAIL` at once. The screenshot goes to Claude only with `FEEDBACK_VISION=1`.

**feedback-digest** (`POST`, header `x-digest-key` compared in constant time with `FEEDBACK_DIGEST_KEY`; without that secret it refuses
everything): `{mode:'daily'}` triages up to 20 untriaged rows, applies retention (events after 120 days, screenshots after 180 days),
then e-mails the last 24 hours grouped by severity, survey and targeted-question choice counts, and activity totals. `{mode:'weekly'}`
asks Claude for themes ranked by severity and frequency (grouped by area if the AI is unavailable), stores the report in
`feedback_reports` and e-mails it. Read the newest report with
`select body from feedback_reports where period = 'weekly' order by created_at desc limit 1;`

Secrets (`ANTHROPIC_API_KEY` and `RESEND_API_KEY` exist already):
```
supabase secrets set OWNER_EMAIL=<owner's address> FEEDBACK_DIGEST_KEY=<openssl rand -hex 32>
# optional: FEEDBACK_MODEL (default claude-haiku-5-5), FEEDBACK_VISION=1 (send screenshots to Claude; default off),
#           FEEDBACK_VIEW_URL (link in e-mails, {id} is replaced), FEEDBACK_PER_DAY (20), FEEDBACK_EVENT_BATCHES_PER_HOUR (60),
#           FROM_EMAIL (shared with the other mail functions)
```

**Go-live order (production; needs the owner's yes):**
1. Apply `supabase/migrations/012_tester_feedback.sql` (check first with the connector's `list_migrations`).
2. Set the secrets above.
3. Deploy both. `tester-feedback` checks the user's token itself and `feedback-digest` is called by pg_cron with the digest key
   (no Supabase token), so both need `--no-verify-jwt`:
   ```
   supabase functions deploy tester-feedback --no-verify-jwt
   supabase functions deploy feedback-digest --no-verify-jwt
   ```
4. Store the same digest key in Vault and add the schedule: `docs/TESTER_FEEDBACK_DEPLOY.sql` (pg_cron + pg_net, 07:41 UK daily,
   Monday 07:47 UK weekly, key read from `vault.decrypted_secrets`).
5. Release the app with the Feedback button and the updated privacy notice.

Tests: `tests/test_012.mjs` (database on pglite), `tests/test_feedback_server.js` (both functions, with stubs).

## Trial reminders (trial-reminders)

The QR trial reminder emails, day 23 and day 29 (owner, 28 and 29 Nov 2026), from `hello@vault-it.co` through Resend, the way `send-auth-email` sends. Database side: migration `019_trial_reminders.sql`
(once-only record, opt-out, four service-role functions). The function has three files: `logic.ts` (who is due: London calendar days from `qr_trials.started_at`; not on a plan, not on the
free-access list, not opted out, not sent already), `email.ts` (the two emails, prices equal to `VI_PLANS`), `index.ts` (the handler).

- `POST` with header `x-reminders-key` (constant-time check against `TRIAL_REMINDERS_KEY`; without that secret everything is refused) is the daily run, called by pg_cron. `?dry=1` lists who would get what (addresses masked) and sends and records nothing.
- `GET` or `POST` with `?stop=<user id>.<signature>` is the stop link in every email (also sent as `List-Unsubscribe` with one-click POST). The signature is an HMAC of the user id under `TRIAL_REMINDERS_KEY`. The answer is plain text (Supabase serves HTML from the function address as text).
- No figures from anyone's vault are read. The emails carry the day reached, what Vault-It is for and the plan prices.
- Secrets: `TRIAL_REMINDERS_KEY` (new, required), `RESEND_API_KEY` (already set); optional `REMINDER_FROM` (default `Vault-It <hello@vault-it.co>`, which needs the vault-it.co domain verified in Resend), `APP_URL`.
- Order, each with the owner's yes: apply 019, set the secret, `supabase functions deploy trial-reminders --no-verify-jwt`, a dry run, then the schedule in `docs/TRIAL_REMINDERS_DEPLOY.sql`. Full steps: `docs/CANCEL_AND_REMINDERS_DEPLOY.md`.

## Renewal reminders (renewal-reminders)

Before the first charge and each yearly renewal. Database side: migration `023_renewal_reminders.sql`, filled by `stripe-webhook`. Secret `RENEWAL_REMINDERS_KEY`. Deploy, dry run, schedule and undo: `docs/CANCEL_AND_REMINDERS_DEPLOY.md`.

## Help centre (help-ask; tester-feedback for unanswered questions)

The in-app help (? in the header): guided tour, FAQs and a help chat. Answers come first from the FAQ list and the tester's own
numbers on the device; nothing leaves the device for those.

**help-ask** (`POST`, the signed-in user's `Authorization: Bearer` token): `{question (up to 400), history? (last 6 turns, text only),
guide (the FAQ list as text, up to 24 KB)}` → `{ok, answer, show, unsure}`. Claude (`HELP_MODEL`, default `claude-haiku-5-5`, low effort,
1,024 tokens) answers only from the guide and replies `[[unsure]]` when the guide does not cover it. Amounts and long numbers are
stripped from the question and history (the app strips them first). `show` is a tour step id for the app's "Show me" button.
Errors: 400 / 401 / 413, 429 after `HELP_PER_DAY` (40) questions a day per tester (`rate_hit`, migration 008), 502 when the AI fails
(the app falls back to its built-in answer), 503 without `ANTHROPIC_API_KEY`.

**Unanswered questions** go to `tester-feedback` as `{kind:'feedback', moment:'help_unanswered', text}`. Each one is e-mailed to
`OWNER_EMAIL` at once and filed with a fixed triage (`area: help`, severity 1, no AI call), so it also shows in the daily digest.
They count towards the tester's 20 feedback items a day.

**Go-live (production; needs the owner's yes):** no new secrets or migrations. Deploy both:
```
supabase functions deploy help-ask --no-verify-jwt
supabase functions deploy tester-feedback --no-verify-jwt
```
Until then the app answers from the FAQ list only, and unanswered questions still reach the live `tester-feedback` (daily digest)
but without the instant e-mail.

Tests: `tests/test_help_server.js` (both functions, with stubs), `tests/test_help_centre.js` (the app).

## Google Play Billing: play-verify, play-rtdn, play-reconcile (built 11 Dec 2026, not deployed)

Owner, 11 Dec 2026: "building both, actually. I want both because then it will lower the friction for people who want to subscribe initially."
Stripe on the web stays exactly as it is; Play Billing is added in the Android app (package `co.vaultit.app`), one account either way.
Migration `022_entitlements.sql` holds the Play rows (`entitlements`, `play_events`, `trial_ledger`, `play_apply`, `vi_access`).
Shared code: `_shared/play-state.ts` (maps Google's subscriptionsv2 answer) and `_shared/play-core.ts` (Google sign-in, read, acknowledge, apply).
Every Google field, URL path and error code these files use was confirmed against Google's API reference and developer.android.com on 11 Dec 2026 (marked CONFIRMED). Purchase account tag (owner, 11 Dec 2026): the app tags each purchase (setObfuscatedAccountId) with the lowercase hex SHA-256 of the lower-case Supabase user id (64 characters, Google's limit; no personal data, as Google asks), never the plain id. `play-verify` refuses a purchase whose tag is not the caller's hash; `play-rtdn` asks the database which account a tag belongs to (`play_account_for_tag`, service role only, migration 022).

- `play-verify`: the app posts `{ purchaseToken }` with the user's sign-in straight after a purchase. Read from Google, written to the caller, acknowledged. A purchase with no account tag is refused (403 `no_account_tag`, nothing written, not acknowledged; owner, 12 Dec 2026).
- `play-rtdn`: Real-time developer notifications through a Pub/Sub push to `.../functions/v1/play-rtdn?token=<PLAY_RTDN_SECRET>`. Final outcomes answer 200; Google or database trouble answers 500 so Pub/Sub retries.
- `play-reconcile`: the daily re-read of live and recently ended Play rows (never a refunded one), header `x-reconcile-secret`. Code only: no schedule yet.

Products in Play Console (owner, 12 Dec 2026; our naming, must match `PLAY_PLANS`): eight subscription products, one base plan each, at the web prices; the product id alone decides the tier and the billing period. No founder product.

| Product id | Tier | Billing | Free-trial offer |
| --- | --- | --- | --- |
| `vaulter_month` | Vaulter | monthly | none |
| `vaulter_year` | Vaulter | yearly | none |
| `pioneer_month` | Pioneer | monthly | none |
| `pioneer_year` | Pioneer | yearly | none |
| `vaulter_month_trial` | Vaulter | monthly | 30 days (P30D) |
| `vaulter_year_trial` | Vaulter | yearly | 30 days (P30D) |
| `pioneer_month_trial` | Pioneer | monthly | 30 days (P30D) |
| `pioneer_year_trial` | Pioneer | yearly | 30 days (P30D) |

Each product's single base plan is monthly or yearly to match its id; the base plan id itself is recorded but decides nothing.

Free trial (owner, 11 Dec 2026, replacing "no Google trial at launch"): only for accounts that have never had a trial (no `trial_ledger` row: no QR, Stripe or Play trial before).
The web page buys by product id only (Digital Goods API and Bubblewrap: no documented way to pick a base plan or offer), so the trial sits on separate products:
- The four `_trial` products, at the same web prices as their plain twins.
- A free-trial offer of 30 days (P30D; owner, 11 Dec 2026: the same as the web) on the base plan of each `_trial` product only. The length lives in Play Console only: the code reads the free-trial phase and the end date from Google and hard-codes no length. The four plain products keep no offer.
- Eligibility, Google's own "new customers" rule aside: the app asks `vi_trial_eligible()` (signed-in caller only, true or false) and shows the trial products only on true. The server is the check that counts: `play_apply` refuses a trial product purchase that is in a free-trial phase on an account that already has a ledger row (`trial_ineligible`, nothing written; owner, 11 Dec 2026: a paying resubscriber with no free time is kept and acknowledged as normal), `play-verify` answers 403 `trial_used` and does not acknowledge it, so Google refunds it within three days. A trial phase sets the ledger (source `play`).

**Go-live order (each step needs Pete's yes):**
1. Apply `supabase/migrations/022_entitlements.sql` (check `list_migrations` first: 001 to 021 applied).
2. Deploy: `supabase functions deploy play-verify`, `supabase functions deploy play-rtdn --no-verify-jwt`, `supabase functions deploy play-reconcile --no-verify-jwt`.
3. Secrets: `PLAY_SERVICE_ACCOUNT_JSON` (the service account key from Play Console API access), `PLAY_RTDN_SECRET`, `PLAY_RECONCILE_SECRET`. `PLAY_ALLOW_TEST=1` only while testing with licence testers.
4. Play Console: the eight products in the table above, one base plan each (the 30-day (P30D) free-trial offer on the four `_trial` products only); Monetisation setup, Real-time developer notifications topic; a Pub/Sub push subscription to the `play-rtdn` URL.
5. The daily `play-reconcile` schedule (pg_cron and pg_net, like `docs/TRIAL_REMINDERS_DEPLOY.sql`).
6. Release the app change that calls `play-verify` and reads `vi_access` (later steps).

Tests: `tests/test_play_state.js` (mapper), `tests/test_play_server.js` (the three functions), `tests/test_entitlements_sql.js` (database, real Postgres).
