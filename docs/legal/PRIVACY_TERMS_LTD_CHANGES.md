# Privacy notice and terms: move to Vault-It Ltd (change list)

**Status: draft for the owner's review, 8 December 2026. Not released. Solicitor review of the wording is still outstanding.**
Branch `v098/privacy-ltd` (off `release/pioneer-v2`). Reuses the footer work from `claude/vault-it-ltd-footers` (three commits cherry-picked: docs/COMPANY.md, app footer plus guard test, website footers); the one change to it is the removal of its "Currently operated by PT Live Design ... while the business transfers" clause, because the notice now says Vault-It Ltd runs the service and the two must not contradict.

Facts used: Vault-It Ltd, company number 17616791, registered in England and Wales, incorporated 3 December 2026, registered office 116 Cannon Street, Lincoln LN2 5EF.

## Changed

| File | Line | Current wording | New wording |
|---|---|---|---|
| `src/app/shell/legal.js` | 11-12 | dates 13 Nov 2026 (terms), 29 Nov 2026 (privacy) | both 8 December 2026 |
| `src/app/shell/legal.js` | 18, 59 | "Vault-It private beta · last updated …" | "Vault-It · last updated …" |
| `src/app/shell/legal.js` | 20 | "Vault-It is run by PT Live Design (“we”), A57, 11 St Mary’s Street, Lincoln LN5 7EQ." | "Vault-It is run by Vault-It Ltd (“we”), a company registered in England and Wales, company number 17616791, registered office 116 Cannon Street, Lincoln LN2 5EF." |
| `src/app/shell/legal.js` | 22 | "service messages about the beta and your account" | "… about Vault-It and your account" |
| `src/app/shell/legal.js` | 44 | "During the beta the app records how it is used" | "The app records how it is used" |
| `src/app/shell/legal.js` | 50 | "or we end the beta" | "or we end the service" |
| `src/app/shell/legal.js` | 60 | "1. This is a beta" | "1. About Vault-It" |
| `src/app/shell/legal.js` | 61 | "early-access software run by PT Live Design" | "new software run by Vault-It Ltd, a company registered in England and Wales, company number 17616791, registered office 116 Cannon Street, Lincoln LN2 5EF" |
| `src/app/shell/legal.js` | 63 | "PT Live Design is not authorised or regulated by the Financial Conduct Authority" | "Vault-It Ltd is not authorised or regulated by the Financial Conduct Authority" |
| `src/app/shell/legal.js` | 73, 75 | "The beta is provided “as is”", "data lost during the beta", "end or pause the beta" | "Vault-It is provided “as is”", "data lost", "end or pause Vault-It" |
| `src/app/auth/login.html` | 29 | "Private beta · your data is private to your account · …" | "Your data is private to your account · …" |
| `tools/build_legal.js` | 22 | "How Vault-It, run by PT Live Design, uses your personal data." | "… run by Vault-It Ltd …" (the public /privacy and /terms pages are built from legal.js, so they follow) |
| `landing.html` | 26 | JSON-LD `legalName` "PT Live Design" | "Vault-It Ltd" |
| `landing.html` | 398 | "Built in the UK by PT Live Design." | "Built in the UK by Vault-It Ltd." |
| footers (`footer.html`, `landing.html`, `recover.html`, `site/trust.html`, `site/sign-up/*`, `tools/build_legal.js`) | – | "… Currently operated by PT Live Design … while the business transfers." | clause removed; company, number and registered office stay |
| `index.html` | – | built output | rebuilt with `node tools/build_app.js` |

Tests: new `tests/test_privacy_ltd.js` (failed first, 23 failures, then passed); updated `test_ltd_footers.js`, `test_signup_page.js` (trust block names Vault-It Ltd), `test_legal_pages.js` (footer shows the registered office).

## Left alone on purpose
- "Beta terms" as the name of the terms (link text in the app footer, landing, sign-up card, public footers, tests). The `/terms` address is unchanged. Renaming touches many pages; owner to say if wanted.
- "Beta list", "beta tester price", "beta price" and "first movers' price while the beta is open" (terms section 6, landing prices): they describe real code (`VI_BETA_OPEN`, `waitlist-join`) and pricing. Not changed.
- "© 2026 PT Live Design. All rights reserved." (app footer, landing, public footers, `LICENSE`, `tests/test_v092_copyright.js`): copyright follows who owns the work, so this waits on the IP deed.
- `src/app/paywall/stripe-config.js:3` comment "live, PT Live Design account": true until Stripe moves.
- `site/pete/index.html:91` "Published by PT Live Design" (logo): Pete's personal page.
- No ICO registration number, no takeover date, no retention periods beyond those the code already states.

## Not edited, listed (supabase/ is off limits to this branch; needs the owner's yes to deploy)
- `supabase/auth-templates/*.html` (6 files): footer "Vault-It is run by PT Live Design, A57, 11 St Mary's Street ..."; `tools/build_auth_templates.js` generates them.
- `supabase/functions/trial-reminders/email.ts:104`, `waitlist-join/index.ts:149` (founder note "I run PT Live Design") and `:269`, `waitlist-welcome/index.ts:91`, `send-auth-email/index.ts`: same footer or a copyright line.
- `docs/BETA_RUNBOOK.md` (lines 39-41, ICO and controller notes), `docs/OFFER_AND_PRICING.md`, `docs/research/*`, `VAULT_IT_CLAUDE_CODE_HANDOVER.md`: documents, update when the owner confirms the facts below.

## OWNER TO CONFIRM
1. **ICO registration number** for Vault-It Ltd (and that the data protection fee is paid). The notice states none; a code comment in `legal.js` marks where it would go if you want it shown.
2. **Takeover date**: when Vault-It Ltd became the controller and seller. The notice gives none.
3. **Retention periods**: the notice states only what the code does (saved versions about 180 days, unconfirmed beta-list requests 30 days, provider logs "within days"). Confirm nothing more is promised.
4. **DPA status of each supplier** (Supabase, Stripe, Resend or Lettermint, Cloudflare, Anthropic, Google and the rest): whether each data processing agreement is in the company's name. The notice says they process data "for us" and relies on "the safeguards those companies provide".
5. **PT Live Design as a trading name**: whether it stays, and whether the "Published by PT Live Design" logo and "Built in the UK" lines should follow.
6. **Copyright line and IP deed**: when "© 2026 PT Live Design" can become Vault-It Ltd.
7. **Stripe merchant and bank**: the terms say payment is taken by Stripe; confirm the Stripe account that takes it is in the company's name before release.
8. **"Beta terms" name** and the beta-price wording: keep or rename (see above).
9. **Solicitor review** of the wording, still outstanding.
