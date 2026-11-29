# Staging environment: the gold standard for Vault-It

Owner, 29 Nov 2026: "what would be a gold standard workflow for a staging environment", then "yes write it up and queue it". Queue line: "Gold standard staging environment" in `docs/QUEUE.md`.

The aim is one path from code to live. The exact build that was tested goes live, and it is tested against copies of every service production uses, never the real ones.

## The flow

1. **Branch and CI.** Every change is built and tested on its own branch (ship-item, rollout-qc). Nothing moves on until CI is green on that exact commit.
2. **Integration branch.** Changes are merged one at a time, and CI goes green again on the merged commit. `v09x/catchup-merges` already works this way.
3. **Staging deploys itself.** A green integration commit goes to a private staging address (for example `staging.vault-it.co`), built the same way as production (`npm run build:site`, same Worker config).
4. **Smoke test on staging.** A short Playwright run against the staging address checks sign-in, sync between two browsers, a Stripe test-mode payment, a 3D upload and download, and the privacy notice. It uses the real staging services, not test stand-ins.
5. **Owner sign-off.** The owner checks on phone and laptop against a list of what changed in the round.
6. **Promote, do not rebuild.** The same build goes live, after the backup branch (`/release`). Then the live `version.json` and the smoke test run against production.
7. **Rollback in one step.** Go back to the previous Worker version. Every migration is safe while the older app is still live: add first, remove only in a later release.

## What staging must have

| Part | Staging | Production |
|---|---|---|
| Web app and landing page | Worker environment `staging`, its own route, behind Cloudflare Access, `noindex` | Worker `vault-it`, app.vault-it.co and vault-it.co |
| Database, sign-in, storage, functions | Separate Supabase project, EU (Frankfurt), same migrations applied here first | `legpubblzgknxdtvsant` |
| Payments | Stripe test mode and test payment links | Live Stripe links |
| Human check | Turnstile test keys | Live site key |
| E-mail | Mail provider in test mode, or sending only to the owner's address | Resend (or Lettermint via `MAIL_PROVIDER`) |
| Data | Made-up test accounts only, plus a reset script | Real users |
| Secrets | Their own values, never copied from production (`PIN_PEPPER` included) | Supabase secrets |

Staging must match production in fonts, hosts, limits and headers, so that "works on staging" means "works live". `test_beta_client` already guards the host list. Run it against the staging build too.

## Where Vault-It stands (29 Nov 2026)

What already exists:

- CI on every push: server tests plus three browser shards.
- ship-item with rollout-qc before every app commit.
- Backup branches, the owner's phone sign-off and the `/release` checks.
- Cloudflare preview builds for every branch.

The gaps, worst first:

1. **Previews and local builds use the production Supabase.** `src/app/auth/auth.js` has one fixed `_SUPA_URL` and `_SUPA_KEY`. `docs/CUTOVER.md` notes that previews are public copies wired to production, and that signing in on a preview link is deliberately impossible. So nobody can test signed-in flows anywhere except production. Migrations (019, 020, 021 this round) are tried for the first time on the live database.
2. **A release redeploys the branch rather than promoting the tested build.** It is usually the same bytes, but nothing proves it.
3. **No smoke test against a deployed address.** Every test opens `file:///…/index.html` with stand-ins, so real network, CSP, Worker routing and service-worker caching are only checked by hand. Today's CI fix found the service worker serving the real supabase-js in place of a test stand-in. That kind of difference only shows on a real deployment.

## Build steps, in order

Each step that creates a Cloudflare, Supabase or Stripe resource needs the owner's yes first.

1. **Supabase staging project.** EU, Frankfurt. Apply migrations 001 onwards in order, deploy the edge functions with staging secrets, and keep `PIN_PEPPER` different from production. Owner: confirm the cost on the current plan first, whether that is a second project or a Supabase branch. No price is assumed here.
2. **Per-environment config at build time.**
   - `tools/build_site.js` puts the Supabase URL and publishable key, the Turnstile site key and the Stripe links into the build, from an environment name (`production` or `staging`).
   - `auth.js` reads them instead of fixed strings.
   - The production values stay the default, so nothing changes until staging is used.
   - Test: a staging build must not contain the production project id, and the reverse.
3. **Staging Worker environment.**
   - `wrangler.jsonc` gets `env.staging` with its own route.
   - Cloudflare Access (owner and named testers only) and `noindex`.
   - Workers Builds deploys staging from the integration branch, never with plain `npx wrangler deploy`.
   - Production stays on `release/pioneer-v2`.
4. **Stripe test mode and Turnstile test keys for staging.**
   - Update `docs/OFFER_AND_PRICING.md` with the test links.
   - `test_signup_page` keeps checking the live prices on production.
5. **Smoke test against an address.**
   - `tests/smoke_remote.js` takes a base URL and two seeded test accounts.
   - It covers sign-in, sync, a 3D upload, a test payment and the privacy notice.
   - A CI job runs it after each staging deploy.
6. **Promote in `/release`.**
   - Record the staging build's version and commit.
   - Release that same commit.
   - Check the live `version.json` matches.
   - Then run the smoke test against production, using read-only checks with no test payments.
7. **Seed and reset.** A script makes the test accounts and sample data on staging and wipes them back. Real user data never goes to staging.

Steps 1 and 2 give most of the benefit: signed-in testing and migrations tried before production. Steps 3 to 7 can follow one at a time.

## Rules that do not change

- Never clear data on a user's device.
- Production database, function, secret, Stripe and Cloudflare changes still need the owner's explicit yes.
- No new outside hosts: staging uses the same companies under different projects.
- Releases only from the laptop, via `/release`.
