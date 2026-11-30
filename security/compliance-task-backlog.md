# Security and compliance task backlog

For loading into the compliance platform (Vanta assumed, see note). Built from `docs/plans/TRUST_CENTRE_ISO27001_PLAN.md` on `release/pioneer-v2`, plus what the "best money app 2027" outreach adds: reviewers getting accounts, a public press kit and more sign-ups.

Framework: ISO 27001:2022. Annex A references are a suggested mapping for the platform to confirm at scoping, not a Statement of Applicability.

Owner on every task: Pete, unless noted. Priority: P1 before the first outreach email goes out, P2 before the trust page is public, P3 before Stage 1 audit.

## P1: before outreach starts (this week)

| # | Task | Why | Annex A | Done when |
|---|---|---|---|---|
| 1 | Connect the stack: Supabase, Cloudflare, Stripe, Sentry, GitHub | Automated evidence from day one. Ask about GitHub and Resend support (still open from the 11 Nov call) | A.5.9, A.5.23 | Integrations green in the platform |
| 2 | MFA on every admin account: Google Workspace, GitHub, Supabase, Cloudflare, Stripe, Resend, Gmail | Reviewers and press will look us up. Admin takeover is the biggest single risk | A.5.17, A.8.5 | Platform test passes for each account |
| 3 | Reviewer account process: who creates it, what plan, how it is removed after 90 days | Outreach offers free Pioneer accounts to around 50 people | A.5.15, A.5.18 | Written steps, reviewer accounts listed and dated |
| 4 | Record the account-switch fix (ba5b713) and sample-data fix (d2a368a) as evidence. Both are on `release/pioneer-v2` (checked 30 Nov). Re-test on a phone: new email after an old one, and Google sign-in | A reviewer signing in on a shared device must never see someone else's figures | A.8.25, A.8.32 | Phone test recorded, tests green |
| 5 | Write up the November sample-data leak and account-switch fault as incidents 001 and 002 | Auditors want the record, and it shows the process works | A.5.24, A.5.26, A.5.27 | Incident records in the platform with timeline and fix |
| 6 | Press kit check: no secrets, no tester or real user data in screenshots | Press assets will be public | A.5.12, A.8.11 | Signed off (demo persona only, checked 30 Nov) |
| 7 | security@vault-it.co live (Cloudflare Email Routing) and security.txt published | More attention means more people probing. Give them a way to tell us | A.5.5, A.6.8 | Test email received |

## P2: before the trust page goes live

| # | Task | Annex A | Done when |
|---|---|---|---|
| 8 | ICO data protection fee check and registration for PT Live Design | A.5.31, A.5.34 | Registration number on file |
| 9 | Supplier register with signed data processing terms: Supabase, Cloudflare, Stripe, Resend, Anthropic, GitHub, Google | A.5.19, A.5.20, A.5.21 | Register uploaded, DPA links saved |
| 10 | Set auth log and Resend log retention to the minimum we need | A.8.15, A.5.33 | Settings screenshot as evidence |
| 11 | Adopt policies from platform templates: information security, access control, acceptable use, supplier, incident response, backup, change and secure development, retention and deletion, business continuity, remote working | A.5.1, A.5.37 | Policies approved and published internally |
| 12 | Asset inventory: code, domains, Supabase project, Cloudflare Worker, laptops and phones | A.5.9 | Inventory in the platform |
| 13 | Risk register and treatment plan | Clause 6.1 | Register in the platform, risks scored |
| 14 | Trust page v1 wording approved (`docs/plans/TRUST_PAGE_V1_COPY.md`). Says "building towards ISO 27001, not certified" | A.5.34 | Owner sign-off, then build through ship-item |
| 15 | Backup restore test from Supabase daily backup | A.8.13 | Restore recorded with date and result |

## P3: towards audit (target around March 2027, per Vanta's estimate)

| # | Task | Annex A / clause | Done when |
|---|---|---|---|
| 16 | DPIA for the money data we sync, including what goes to Anthropic for portfolio vision | A.5.34 | Drafted, reviewed by a data protection adviser |
| 17 | CREST penetration test: app, edge functions, Supabase RLS, Worker. Get scope and price in writing first | A.8.8, A.8.29 | Report received, fixes logged, retest passed |
| 18 | Statement of Applicability draft, all 93 controls marked | Clause 6.1.3 | SoA in the platform |
| 19 | Quarterly access review and secrets inventory with rotation notes | A.5.18, A.8.2 | First review recorded |
| 20 | Security awareness training for Pete and any helpers | A.6.3 | Completion recorded |
| 21 | Name an independent reviewer for internal audit (Workstreet offered this in week 4) | Clause 9.2 | Internal audit report |
| 22 | Management review | Clause 9.3 | Minutes recorded |
| 23 | Get a UKAS-accredited certification body quote, then book Stage 1 and Stage 2 | Clause 9, 10 | Booking confirmed |

## Decisions still with Pete (from the plan)

- Confirm the platform and get the written quote before signing (Vanta quoted about $10,500 a year by email, not in writing).
- ISO scope: Vault-It app only, or all of PT Live Design.
- Legal entity name before the MSA, DPIA sign-off and certificate scope.
- Pen test budget and a window for testing production.
- FCA is a separate track. The compliance platform does not cover it.

## Outreach rules that come from this

- Never say "secure", "certified" or "compliant" in pitches, the press kit or reviews. "Building towards ISO 27001" only once tasks 1 to 13 are under way.
- Reviewer accounts get Pioneer with test figures. Never share a real user's account or data in a demo.
