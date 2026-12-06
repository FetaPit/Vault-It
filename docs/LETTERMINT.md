# Lettermint e-mail switch

Owner, 29 Nov 2026, on a developer's advice: "Use Letter mint instead of resend". Built behind a switch. **Nothing is deployed and no secret is set**; Resend stays the default until you flip it.

## What changed in the code
- One adapter, `supabase/functions/_shared/mail.ts`. It picks the provider from the `MAIL_PROVIDER` secret: unset or anything else = Resend (as today); `lettermint` = Lettermint.
- Every function that e-mails someone now goes through it: `send-auth-email` (sign-in codes), `waitlist-join` (confirm and welcome), `waitlist-welcome`, `tester-feedback` and `feedback-digest` (owner alerts). No function calls a provider directly (a test enforces it).
- If Lettermint is selected but `LETTERMINT_API_TOKEN` is missing, the functions report "not configured" rather than quietly falling back to Resend.
- The privacy notice names the provider in use through `VI_MAIL_PROVIDER` in `src/app/shell/legal.js` (value `'resend'` today). `tests/test_beta_client.js` checks the notice names that company and not the other.
- Tests: `tests/test_mail_adapter.js` (both providers, mocked HTTP), plus the existing function tests and `test_beta_client`.

## Checked against Lettermint's own pages (29 Nov 2026)
Read from lettermint.co/docs (send API and OpenAPI file, domains, SPF), /pricing and /dpa. The adapter matches all of it, so no code change was needed:
- `POST https://api.lettermint.co/v1/send`, header `x-lettermint-token` with a **project** token (a team token is refused).
- Required: `from`, `to` (array), `subject`. Optional: `html`, `text`, `reply_to` (array), `headers` (object of strings), `tag`, `metadata`. Success is **202** with `{"message_id","status":"pending"}`. Errors: 401 bad token, 422 validation, 429 rate limited (`Retry-After`), 500.
- An optional `Idempotency-Key` header makes a repeat send within 24 hours return the first result. Not used yet: the functions do not retry a send.
- Data: Lettermint says it processes and stores e-mail data only in the EU. Its data processing agreement (updated 9 Oct 2026) applies to every customer automatically and is countersigned on request (legal@lettermint.co). Message data is kept 28 days. Its sub-processor list (lettermint.co/subprocessors) was not read: owner to read it.
- Lettermint is quoted in euros; Resend in dollars.

**Still unconfirmed (check with the first real send):**
- `List-Unsubscribe` and `List-Unsubscribe-Post`. Lettermint passes any custom header through, but its docs do not name these two. Send a beta-list confirmation to a Gmail address and check "Show original" for the header.
- The exact DKIM target values and the DMARC wording: Lettermint shows them in its dashboard once the domain is added.

## DNS records to add in Cloudflare (you do this, in Lettermint first)
Add `vault-it.co` in Lettermint (Domains), open its DNS page and copy the values from there. Lettermint recommends a sending sub-domain such as `mail.vault-it.co`; the root domain also works here, because none of its three names clash with the Email Routing records. Expect:
1. **DKIM**: two CNAME records, `lm1._domainkey` and `lm2._domainkey`. Keep both: Lettermint rotates between them.
2. **Return path (also does SPF)**: CNAME `lm-bounces` pointing to `bounces.lmta.net`. No `include:` is needed in the apex SPF record, so leave the Email Routing SPF alone.
3. **DMARC**: `_dmarc` already exists (`v=DMARC1; p=none;`, `docs/CUTOVER.md`). Keep it. Lettermint only blocks verification if DMARC says `aspf=s`; ours has no `aspf`, so it passes. If the dashboard shows "Needs update", change `aspf=s` to `aspf=r`.

Every CNAME must be **DNS only** (grey cloud), not Proxied. Resend's records (`resend._domainkey`, `send`, `rsend-euw1`) stay until the rollback window ends. Then press "Verify all" in Lettermint; DNS can take minutes, up to 48 hours. Check from a terminal: `dig CNAME lm-bounces.vault-it.co +short` should print `bounces.lmta.net.`

## Secrets (you set these in Supabase, never in chat or code)
- `LETTERMINT_API_TOKEN`: the project's Sending API token from Lettermint.
- `MAIL_PROVIDER` = `lettermint`: the switch itself.
- `FROM_EMAIL`: keep `Vault-It <noreply@vault-it.co>` (the domain is now verified in both). If unset under Lettermint the default is `Vault-It <hello@vault-it.co>`.
- `RESEND_API_KEY`: leave it in place until the rollback window ends.
Never touch `PIN_PEPPER`.

## Switch-over order (each step needs your yes; Claude does not deploy)
1. Create the Lettermint account and project; check the data processing agreement and where data is stored.
2. Add the domain and DNS records above; wait for Verified.
3. Set `LETTERMINT_API_TOKEN` in Supabase secrets. `MAIL_PROVIDER` stays unset: nothing changes yet.
4. Deploy the five functions from this branch (`send-auth-email`, `waitlist-join`, `waitlist-welcome`, `tester-feedback`, `feedback-digest`). They still send through Resend. The adapter lives in `_shared/`: deploy with the CLI (`supabase functions deploy <name> --no-verify-jwt`), which bundles it, or make sure the connector's file list includes `_shared/mail.ts`. Check a sign-in code still arrives.
5. Release the app with `VI_MAIL_PROVIDER = 'lettermint'` (privacy notice names Lettermint, not Resend), through the normal release steps.
6. Straight after the release, set `MAIL_PROVIDER=lettermint`. Send yourself a sign-in code and a beta-list confirmation; check "Show original" for SPF, DKIM and DMARC pass and that the unsubscribe link works.
7. Keep Resend for about a week, then remove `RESEND_API_KEY` and the Resend domain.

## Rollback
Delete the `MAIL_PROVIDER` secret (or set it to `resend`): the next send uses Resend again, no deploy needed, as long as `RESEND_API_KEY` is still set. Then set `VI_MAIL_PROVIDER` back to `'resend'` and release so the notice matches. If sign-in e-mails fail, the app already falls back to Supabase's own mailer for codes.

## Free tier and cost (Lettermint prices from its pricing page, 29 Nov 2026, in euros)
Lettermint: Free is 300 e-mails a month, a hard cap, one domain. Starter is 10,000 for EUR 10, 50,000 for EUR 40; overage EUR 1.50 per 1,000 (Growth and Pro cost a little more and add domains and features). Paid plans pause at a spend limit you set instead of billing overage. Resend's figures (free 100 a day and 3,000 a month, paid from about USD 20) are from earlier repo notes and **not re-checked** today.

Volume assumed: about 4 sign-in codes a user a month plus one beta-list e-mail. A guess, not a measurement; replace it with real counts from the function logs.

| Users | E-mails a month | Lettermint plan | Lettermint cost |
| --- | --- | --- | --- |
| 100 | about 500 | over the free 300, so Starter 10k | EUR 10 a month |
| 1,000 | about 5,000 | Starter 10k | EUR 10 a month |
| 10,000 | about 50,000 | Starter 50k | EUR 40 a month |

Resend's free tier is bigger, so Lettermint is not cheaper at 100 users. The reasons to move are EU-only e-mail processing and your developer's advice. Re-check both vendors with the `stack-limits` skill.
