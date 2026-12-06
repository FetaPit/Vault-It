# Trust Center claims and evidence

Checked 6 Dec 2026 against `origin/release/pioneer-v2` (3de8b48b) by Michael (read-only). `Pioneer_v3` does not contain production, so claims are judged against release.

## Claims on the page

| Claim | Evidence | Status |
|---|---|---|
| HTTPS, HSTS, enforced CSP, no framing on vault-it.co, app and trust hosts | `worker/index.mjs` (SECURITY, CSP) | TRUE. The older GitHub Pages address sends none of these, and the page says so. |
| Worker keeps no request or IP log | `wrangler.jsonc` observability off; Worker reads no cookies or bodies | TRUE in code. Dashboard log settings not checked. |
| Row-level security on every table; private per-user models bucket | Live project: RLS on all 21 public tables; migration 021 | TRUE |
| PIN: six digits, salted PBKDF2-SHA256, pepper outside the database; 5 tries then 15 minute lock that doubles | `supabase/functions/pin-auth` | TRUE |
| PIN tries counted before the check; delete needs PIN or a sign-in in the last 15 minutes; abuse counters hashed; export omits tokens | `pin-auth`, `send-auth-email`, `your-data.js` | TRUE |
| Sign-in emails rate limited per address, network and overall | `send-auth-email`, migration 008 | TRUE, but fails open on a database error and Supabase's own `/auth/v1/otp` bypasses it until its CAPTCHA is on |
| Turnstile "built and being switched on" | Only enforced if `TURNSTILE_SECRET` is set; `docs/CUTOVER.md` step 5 not done | Worded to match. The privacy notice (`legal.js:40`) still says it runs. |
| Secrets not in code | Pattern scan of all commits: placeholders and fixtures only | TRUE as far as checked |
| Daily backups | Runbook says Supabase Pro | **Pete to confirm** (Dashboard, Database, Backups). Not on the page as a hard promise beyond "daily backups". |
| Tests on every code change; backup branch before release | `ci.yml` (skips docs, markdown and backups) | TRUE. The earlier "only the owner moves production" sentence is removed, see below. |
| Delete removes account, data, saved versions, PIN, models | `pin-auth` delete path, migrations 012, 017-021 | TRUE |
| Saved versions "aim to clear after about 180 days" | Purged only when the same key is archived again (migration 008) | Reworded to "aim". A scheduled purge would make it firm. |
| Suppliers | `src/app/shell/legal.js`, 29 Nov 2026 | TRUE. `tests/test_trust_center.js` checks names and dates against the notice. |

## Removed from the draft because they were not true today

1. "Production moves only when the owner moves it". `auto-release.yml` can push `release/pioneer-v2` on a `ready/*` tag, and the branch is unprotected.
2. "Scanned with an independent security platform". Aikido reads `main`, which holds no app code, and the findings are unread. Now shown as "Being set up".
3. "Turnstile runs on every sign-in".

## Decisions and actions that need Pete

1. **Release branch.** Add a GitHub ruleset on `release/pioneer-v2` (Pete only, no force push) and limit `ready/*` tags, or delete `auto-release.yml`. Then the owner-only sentence can come back.
2. **Turnstile.** Set `TURNSTILE_SECRET` and turn on Supabase CAPTCHA (CUTOVER step 5). Update the privacy notice line too.
3. **GitHub Pages.** It still serves the live app at the old address with no CSP or frame protection. Unpublish it or point it at a "moved" page.
4. **Aikido.** Point it at `release/pioneer-v2`, triage the 3 High issues, then the scan line can return. **The data-room wording "Scanned with an independent security platform" has the same problem and should wait for this.**
5. **180-day purge.** Add a scheduled delete (a migration), or keep the "aim" wording.
6. **ConvertKit and Shibarium RPC.** Both are allowed in the Worker CSP and exempted in `test_beta_client.js`, and neither is named in the privacy notice. ConvertKit has live code. Remove them or name them in the notice.
7. **Who is the company?** The notice, terms and page footer say PT Live Design. The PDF header and the data room say Vault-It Ltd, 17616791 (incorporated 3 Dec). Settle which is the controller and change the notice to match.
8. **Breach wording and controller** are for a solicitor or data protection adviser, not for me.
9. **Security contact.** The page uses hello@vault-it.co, as the live security.txt does. A monitored security@ address would be better.
10. **Dates in the decks.** The decks give an "ISO 27001 audit-ready Oct 2027" date. The plan says not to quote one without a written quote, so the page gives none. Make the two agree.
11. **Backups, ICO registration, signed supplier data terms.** Not claimed. Confirm, then add.
12. **DNS.** Check no stale `trust` record exists before the custom domain is attached. The `/trust` 301 is permanent, so browsers will cache it.
