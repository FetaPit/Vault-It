# Lettermint: your checklist (one page)

Owner decision 29 Nov 2026: yes to Lettermint. Nothing is switched on until step 7. Full detail: `docs/LETTERMINT.md`.

| # | Step | Where |
| --- | --- | --- |
| 1 | Create a Lettermint account and one **project**. Free is fine to start (300 e-mails a month). Read the sub-processor list at lettermint.co/subprocessors; the data processing agreement applies automatically, and legal@lettermint.co will countersign it. | Browser: lettermint.co |
| 2 | Add the domain `vault-it.co` (Domains). Lettermint then shows its DNS page. | Browser: Lettermint dashboard |
| 3 | Add these in Cloudflare DNS for `vault-it.co`, copying the values from Lettermint's DNS page. All three are CNAMEs and must be **DNS only** (grey cloud): `lm1._domainkey`, `lm2._domainkey` (DKIM), and `lm-bounces` pointing to `bounces.lmta.net` (return path and SPF). Leave the existing `_dmarc` record (`v=DMARC1; p=none;`) and the Email Routing records alone. | Browser: dash.cloudflare.com, vault-it.co, DNS, Records |
| 4 | Press **Verify all** in Lettermint. Wait until the domain shows verified (minutes, up to 48 hours). | Browser: Lettermint dashboard |
| 5 | Copy the project's **Sending API token**. In Supabase, Edge Functions, Secrets, add `LETTERMINT_API_TOKEN` with it. Do not paste the token into chat. Do not add `MAIL_PROVIDER` yet. Do not change `PIN_PEPPER`. | Browser: supabase.com, project `legpubblzgknxdtvsant` |
| 6 | Tell Claude: "deploy the mail adapter". Claude deploys the five functions (they still send through Resend) and checks a sign-in code still arrives. This is your explicit yes to a production deploy. | Claude Code chat, phone or laptop |
| 7 | Tell Claude: "switch to Lettermint". Claude releases the app with the privacy notice naming Lettermint (through the normal release steps). Straight after, you add the secret `MAIL_PROVIDER` = `lettermint`. | Claude Code chat, then Supabase Secrets |
| 8 | Send yourself a sign-in code and join the beta list with a Gmail address. In Gmail, three dots, Show original: SPF, DKIM and DMARC should say PASS, and the beta e-mail should carry a List-Unsubscribe header. | Browser: app.vault-it.co, Gmail |
| 9 | After about a week with no problems, delete `RESEND_API_KEY` and the Resend domain. | Browser: Supabase Secrets, resend.com |

**Rollback at any point:** delete the `MAIL_PROVIDER` secret in Supabase. The next e-mail goes through Resend again, no deploy needed (keep `RESEND_API_KEY` until step 9). Then ask Claude to put the privacy notice back.

**Cost:** free up to 300 e-mails a month; EUR 10 a month from about 100 users, EUR 40 a month at about 10,000 users (estimates; real counts come from the logs).
