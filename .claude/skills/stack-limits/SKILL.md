---
name: stack-limits
description: Quarterly check of the free-tier limits and prices of the services Vault-It runs on (Resend or Lettermint e-mail, Cloudflare Workers, Supabase, Sentry, PostHog) against the vendors' own pages, with the cost at 100, 1,000 and 10,000 users. Use each quarter (Feb, May, Aug, Nov), before paid ads or a launch, and when a vendor announces a pricing change. Read-only research; writes one dated report.
---

## Inputs to read first
- Last report: newest file in `docs/stack-limits/` (diff against it; say what changed).
- `docs/plans/2026-11-29-harness-and-backend.md` and `docs/hiring/2026-11-29-first-scan.md` for context (on branch `pitch/matt-black-deck`, `git show`).
- How we use each service: `wrangler.jsonc` (Worker, `run_worker_first`), `supabase/functions/` (which functions send e-mail), `docs/BETA_RUNBOOK.md`.

## Source order (stop at the first that works, label the tier)
1. **Vendor page** fetched with WebFetch (pricing and limits pages). Tier V.
2. **Vendor docs through a connector**: Cloudflare docs (`search_cloudflare_documentation`), Supabase `search_docs`, Sentry `search_docs`, PostHog `docs-search`. Tier V (docs pages carry a "last updated" date, quote it).
3. **Search results that quote the vendor page.** Tier S.
4. **Third-party blogs.** Tier T, always marked UNVERIFIED.
A cloud session often cannot reach vendor hosts (DNS fails). Say so, then use tier 2 and 3. Never fill a gap with a guess: write MISSING and the unlock (the exact page to open).

## Per service, record
Free limit (unit and period), what happens at the cap (blocked, paused, billed), first paid step and price, source tier and date seen.

## Usage model (state it in every report, change only with evidence)
Per user per month: 5 e-mails ongoing (about 4 sign-in codes plus reminders), 3 one-off for a new user (welcome and two trial reminders). Launch-day peak: 10 percent of users sign in on one day. Site: 20 percent daily active, 2 visits a day, 10 Worker requests a visit (to be replaced by Cloudflare analytics once read). Compute at 100, 1,000 and 10,000 users: monthly e-mails, peak e-mails a day, Worker requests a day, database size, and the cost on the cheapest plan that holds it. Show the working in one line each.

## Output
Write `docs/stack-limits/YYYY-MM-DD.md` (max 80 lines): a table (service, free limit, breaks at about N users, next plan and price, tier, date), the cost table at 100 / 1,000 / 10,000, "changed since last report", "owner decisions" (money or provider changes only), and MISSING items with unlocks. Reply with the five-line summary and the path.

## Rules
- Prices in the vendor's currency, with the date; no conversion without saying the rate.
- Sentry and PostHog are not in the app today. Adding either means a new outside host: the privacy notice and `tests/test_beta_client.js` must name it first. Report cost only; do not recommend wiring.
- Never create accounts, change plans, or touch secrets. British English, no em dashes.
