# Lettermint e-mail switch

Owner, 29 Nov 2026, on a developer's advice: "Use Letter mint instead of resend". Built behind a switch. **Nothing is deployed and no secret is set**; Resend stays the default until you flip it.

## What changed in the code
- One adapter, `supabase/functions/_shared/mail.ts`. It picks the provider from the `MAIL_PROVIDER` secret: unset or anything else = Resend (as today); `lettermint` = Lettermint.
- Every function that e-mails someone now goes through it: `send-auth-email` (sign-in codes), `waitlist-join` (confirm and welcome), `waitlist-welcome`, `tester-feedback` and `feedback-digest` (owner alerts). No function calls a provider directly (a test enforces it).
- If Lettermint is selected but `LETTERMINT_API_TOKEN` is missing, the functions report "not configured" rather than quietly falling back to Resend.
- The privacy notice names the provider in use through `VI_MAIL_PROVIDER` in `src/app/shell/legal.js` (value `'resend'` today). `tests/test_beta_client.js` checks the notice names that company and not the other.
- Tests: `tests/test_mail_adapter.js` (both providers, mocked HTTP), plus the existing function tests and `test_beta_client`.

## Not confirmed (this session could not open lettermint.co)
The session's network blocked `lettermint.co` and `docs.lettermint.co`, so the details below come from search results quoting Lettermint's docs. Check each against the dashboard and `lettermint.co/docs/api-reference/sending/send` before the first live send:
- Send endpoint `POST https://api.lettermint.co/v1/send`, token in header `x-lettermint-token` (a project "Sending API" token). Seen in the docs.
- Body fields `from`, `to`, `subject`, `html`, `text`, `headers`. `to` as an array and `reply_to` as an array are my reading; **unconfirmed**.
- Success is HTTP 202 with a message id. **Unconfirmed.** The adapter treats any 2xx as sent.
- Custom headers such as `List-Unsubscribe` and `List-Unsubscribe-Post` are passed through. **Unconfirmed.** Check "Show original" on a sign-up confirmation after the switch.
- Free plan size, prices and where Lettermint stores data (I believe the EU, **unconfirmed**; needed for the privacy notice and the DPA).

## DNS records to add in Cloudflare (you do this, in Lettermint first)
Add `vault-it.co` in Lettermint (Domains). It shows the exact values; copy them from there. Expect three things (names from Lettermint's docs, values come from the dashboard):
1. **DKIM**: two records, selectors `lm1` and `lm2` (`lm1._domainkey`, `lm2._domainkey`). Keep both: Lettermint rotates between them.
2. **Return path** (this also does SPF): a CNAME on a sub-domain such as `lm-bounces` pointing to `bounces.lmta.net`. No `include:` is needed in the apex SPF record, so leave the Cloudflare Email Routing SPF alone.
3. **DMARC**: `_dmarc` already exists (`v=DMARC1; p=none;`, see `docs/CUTOVER.md`). Keep it. Tighten later, once reports are clean.

In Cloudflare set every CNAME to **DNS only** (grey cloud). Resend's records (`resend._domainkey`, `send`, `rsend-euw1`) can stay until the rollback window ends; they do not clash. Then press Verify in Lettermint and wait for the domain to show verified.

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

## Free tier and cost (estimates; confirm on the pricing pages)
Sending volume assumed: about 4 sign-in codes a user a month plus one beta-list e-mail. It is a guess, not a measurement; replace it with real counts from the function logs.

| Users | E-mails a month | Resend (as in the repo notes: free 100 a day, 3,000 a month) | Lettermint (free Developer plan about 300 a month, paid tiers from 10,000 a month; **prices unconfirmed**) |
| --- | --- | --- | --- |
| 100 | about 500 | free tier is enough | over the free 300, so a paid tier is needed |
| 1,000 | about 5,000 | paid plan (the daily cap would bite on a busy launch day) | first paid tier (10,000) |
| 10,000 | about 50,000 | larger paid plan | paid tier above 10,000 |

So Lettermint is not cheaper at 100 users, because Resend's free tier is bigger. The reasons to move are EU data handling and your developer's advice, not price. Re-check both vendors with the `stack-limits` skill when it exists.
