# Vault-It Ltd: where the company is named, and what waits for the move

**Company:** VAULT-IT LTD, company number **17616791**, registered in England and Wales, incorporated 3 December 2026 (certificate of incorporation).
**Registered office:** 116 Cannon St, Lincoln, LN2 5EF (owner, 4 Dec 2026, via the exec assistant session). It is in every footer; change it with one find and replace, then re-run `node tests/test_ltd_footers.js`. UK law requires the name, number, place of registration and registered office on the website.

## Done today (owner, 4 Dec 2026: "Add Vault-It Ltd. On app footers and website.")
Footer wording, true today: "Vault-It is a product of Vault-It Ltd, registered in England and Wales, company number 17616791. Registered office: 116 Cannon St, Lincoln, LN2 5EF. Currently operated by PT Live Design, A57, 11 St Mary’s Street, Lincoln LN5 7EQ, while the business transfers." Added to the app footer (`src/app/shell/footer.html`), `landing.html`, `site/sign-up/*`, `site/trust.html`, the public privacy and terms pages (`tools/build_legal.js`) and `recover.html`. "Not regulated by the FCA. Not financial advice." stays. Guard: `tests/test_ltd_footers.js`.

## Stays PT Live Design until the business has moved
These describe who runs the service and controls the data today. Do not change them until the IP deed is signed and Stripe and the ICO registration are moved to the company.

| Where | Line today | Proposed wording at the move (owner to approve) |
|---|---|---|
| `src/app/shell/legal.js:20` privacy notice | "Vault-It is run by PT Live Design (“we”), A57 ... We decide how your personal data is used, which makes us the data controller." | "Vault-It is run by Vault-It Ltd (“we”), company number 17616791, registered office [address]. We decide ..." |
| `src/app/shell/legal.js:61` beta terms | "early-access software run by PT Live Design" | "run by Vault-It Ltd" |
| `src/app/shell/legal.js:63` advice disclaimer | "PT Live Design is not authorised or regulated by the FCA" | "Vault-It Ltd is not authorised or regulated by the FCA" |
| `tools/build_legal.js:22` | "How Vault-It, run by PT Live Design, uses your personal data." | "... run by Vault-It Ltd ..." |
| Footer copyright, `landing.html`, sign-up pages, `tests/test_v092_copyright.js`, email footers in `supabase/functions/*` and `supabase/auth-templates/*` | "© 2026 PT Live Design. All rights reserved." | "© 2026 Vault-It Ltd. All rights reserved." once the IP deed is signed (copyright follows the owner of the work) |
| Footer sentence (all pages above) | "... Currently operated by PT Live Design ... while the business transfers." | Delete the "Currently operated" clause. |
| `landing.html` JSON-LD `legalName` | "PT Live Design" | "Vault-It Ltd" |
| `LICENSE`, `src/app/paywall/stripe-config.js`, `docs/BETA_RUNBOOK.md` (ICO, controller), `docs/OFFER_AND_PRICING.md`, `docs/research/rules_uk_law.md` | name PT Live Design as licensor, Stripe merchant, ICO registrant or trader | Update when Stripe, the ICO and the IP deed have moved. Supabase functions need the owner's yes to deploy. |

Switch checklist (owner): IP deed signed, Stripe account and payment links moved, ICO registration moved, new bank and insurance in the company name, then ask a session to apply this table in one commit (app, site and emails need a release).
