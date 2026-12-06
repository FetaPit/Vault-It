# Company move runbook: Vault-It to Vault-It Ltd

Owner pick, 6 Dec 2026: "Company move runbook". Vault-It Ltd, company 17616791, incorporated 3 Dec 2026. Branch `v097/stack-transfer`.

**This file changes nothing live.** No account was opened, no setting changed, no code touched. Every step below needs the owner's yes on the day. Built to be followed on a phone.

**How facts are marked.** "Read" means a vendor's own page was read on 6 Dec 2026 in this session. "Research doc" means it comes from `docs/research/2026-12-06-stack-transfer-and-eu-residency.md` (read on the same day, not re-read here). **UNVERIFIED** means no source was read: check it before you rely on it. Legal and tax points say **ASK COBBLE** (Ryan, Cobble Accountants) or **ASK A SOLICITOR**. They are not decided here.

## Part A. Decisions the owner must make first (one page)

Answer these before any step. Items 1 to 4 block the start.

1. **Ltd e-mail for every company account.** A Ltd address (for example `pete@vault-it.co`), not Gmail. Open since 2 Dec. Needs vault-it.co mail working first (Google Workspace for vault-it.co is a separate open question, and a Workspace paid seat is a cost: UNVERIFIED price).
2. **Tide business account open, and the UTR (Corporation Tax) letter from HMRC.** Stripe payouts, Supabase Pro billing and every card need the company account. Nothing in Part C starts until this is true.
3. **IP deed signed** (assignment of the app, brand and domain from Pete / PT Live Design to the Ltd). Waiting on Ryan at Cobble. **ASK COBBLE** whether the transfer needs a valuation or has tax effects. Do not change the "© PT Live Design" lines until it is signed.
4. **Takeover day.** One date on which the Ltd becomes the controller and trader. The privacy notice, terms, footers, e-mails and ICO registration must all flip on that day (UK GDPR: whoever decides the purposes is the controller, per the research doc). **ASK A SOLICITOR** whether the day should wait for the first Ltd Stripe payout or the 60-day domain lock.
5. **Stripe route:** convert the existing account (only if Stripe says it can) or open a new one (Part C step 7, both paths written out).
6. **Supabase Pro now?** About $25 a month plus compute (research doc). The org is on Free today: no daily backups, pauses after a week idle. Recommended: yes, before takeover day.
7. **GitHub organisation name** (for example `vault-it`) and Free or Team plan. Price of Team: UNVERIFIED.
8. **Resend to Lettermint** (owner decided 29 Nov). Budget about €10 a month: UNVERIFIED (third-party table in the research doc, vendor page timed out).
9. **Anthropic has no EU option** (research doc, from Anthropic's pages). Keep the AI features on, and keep the privacy wording as is?
10. **Cloudflare global edge processing** accepted (Free plan cannot restrict to the EU, research doc)?
11. **Move the domain from Wix to Cloudflare Registrar after the lock?** And who is the registrant at Wix today, Pete or PT Live Design (UNVERIFIED, not visible to any session)?
12. **Who owns today:** Resend, Anthropic Console, Meshy, Kit, Sentry, PostHog. Used or not? Close the unused ones (Kit is an empty shell per the research doc).
13. **Customer notice:** send it, to whom, and when (Part E). **ASK A SOLICITOR** whether a notice is a legal duty or courtesy for the controller change.
14. **PT Live Design stays?** It keeps ptlive.design, its own Workspace, and any sole-trader Stripe history. Confirm nothing else moves.

## Part B. Rules for the whole move

- One session or the owner does each step. Mark it done in this file's checklist only after its "Check" passes.
- Never change `PIN_PEPPER`. Every PIN would stop working. A Supabase project transfer does not touch secrets (read, Supabase docs).
- Never clear data on a user's device.
- Do a quiet-day move, not a release day. Take `backup/release-pioneer-v2-YYYYMMDD-HHMM` before any release (CLAUDE.md rule).
- Secrets go straight into the vendor's dashboard. Never into chat, a commit or this file.
- Where it says "Git Bash", use the laptop repo `~/Projects/Vault-It`, one command per line.

## Part C. Ordered checklist

Legend. Where: B = browser page, G = Git Bash in `~/Projects/Vault-It`, A = the Claude Code app chat. Who: O = owner, S = a session (owner says yes first). Time: estimates are mine, not read from a source, except where marked.

### Step 1. Tide business account and UTR (owner, outside the repo)
- Where / who: B, O. Tide's own sign-up and HMRC's letter. Not a session job.
- Time: UNVERIFIED (Tide's and HMRC's processing times not read).
- Cost: UNVERIFIED (Tide plan fees not read).
- Check: Tide shows account number and sort code in the name VAULT-IT LTD; UTR letter in hand.
- Undo: close the account at Tide. Nothing else depends on it yet.
- Unblocks: Stripe payout bank, Supabase Pro card, every subscription. **ASK COBBLE** which card and account pays what, and whether to set up VAT (threshold and timing: UNVERIFIED).

### Step 2. IP deed signed (owner and Cobble)
- Where / who: O with Ryan at Cobble. Document signing, not a session job.
- Time / cost: UNVERIFIED (Cobble's fee not known to any session).
- Check: signed deed saved in a private place (not this public repo).
- Undo: not applicable once signed. **ASK A SOLICITOR** if you need to unwind.
- Why before the rest: the Ltd cannot sensibly sign supplier contracts for software it does not own, and the copyright line follows the owner of the work (docs/COMPANY.md, 4 Dec).

### Step 3. Company accounts e-mail ready
- Where / who: B, O. Make `pete@vault-it.co` (Cloudflare Email Routing today forwards `hello@`, per `docs/CUTOVER.md`; a real mailbox needs Workspace or similar, UNVERIFIED cost).
- Time: under 1 hour once chosen.
- Check: you can receive a test mail at the Ltd address and sign-in codes can go there.
- Undo: remove the address. No service uses it yet.

### Step 4. Supabase: Pro organisation and project transfer (the big one)
Facts read in Supabase's project transfer pages on 6 Dec 2026:
- Needs: you are Owner of the source org, a member of the target org, and the same login in both. An overdue invoice, a GitHub connection or a feature the target lacks can block it. Transfer is one project at a time, cannot be undone, and cannot change region.
- The project **keeps its data, default URL and API keys**. Edge Functions and their secrets, the JWT secret and signing keys stay the same. A Free to Pro move keeps Nano compute and causes no downtime. The Auth service restarts only for a move to Free.
- Billing: the old org pays up to the transfer, the new org after it. Payment method and billing e-mail never move: add the Ltd card (Tide) in the new org.
- After: personal access tokens scoped to the old org stop working. Make a new one scoped to the new org and update the GitHub secret `SUPABASE_ACCESS_TOKEN` (used by `.github/workflows/deploy-edge-functions.yml`). Re-authorise the Supabase connector and any MCP client.
- Where: B (Supabase dashboard). Who: O does the clicks; S checks afterwards.
- Do in this order:
  1. B, O: Supabase, New organisation, name "Vault-It Ltd", plan Pro, Ltd card from Tide. Invite your own login as Owner.
  2. A, S: take a manual backup first. Ask the session: "take a db dump of project legpubblzgknxdtvsant to a private place". Needs the owner's yes (CLAUDE.md: shared production database).
  3. B, O: project `legpubblzgknxdtvsant`, Project Settings, General, Transfer project, pick Vault-It Ltd, confirm the warnings.
  4. B, O: create a new access token in the new org. Then GitHub, Settings, Secrets, update `SUPABASE_ACCESS_TOKEN`.
  5. A, S: check the connector `list_migrations` and `list_edge_functions` still work.
- Time: 30 to 60 minutes (my estimate). Cost: Pro about $25 a month plus compute (research doc, not re-read).
- Check: https://app.vault-it.co signs in, syncs a changed figure, PIN login works on a second device, and a code e-mail arrives. Run `bash scripts/run-tests.sh test_pin_server` in Git Bash (`~/Projects/Vault-It`) for the server side.
- Undo: cannot be undone by Supabase's own words. A move back is another transfer. This is why the dump is taken first.
- Later, same dashboard: pin edge functions to a Frankfurt region and switch on Pro backups (research doc). Pinning needs a code change to the callers: separate queue item.
- Not read: the custom auth domain add-on price (UNVERIFIED). Google's sign-in screen shows the supabase.co address until it is bought.

### Step 5. GitHub organisation and repo transfer
- Where: B. Who: O.
- Do: GitHub, New organisation (name from decision 7). Then repo `FetaPit/Vault-It`, Settings, Danger zone, Transfer. GitHub's own steps were not read: UNVERIFIED, check the transfer page.
- After: reconnect Cloudflare Workers Builds (Workers, `vault-it`, Settings, Builds), re-add the repo secrets (`SUPABASE_ACCESS_TOKEN`, `RELEASE_PUSH_TOKEN` if used), and update your laptop remote in Git Bash:
  ```
  cd ~/Projects/Vault-It
  git remote set-url origin https://github.com/<org>/Vault-It.git
  git fetch origin
  ```
- Also update: CLAUDE.md and docs that name `fetapit/vault-it` and the Pages address, and the Claude Code environment's repo attachment (a session task).
- Check: a push to `Pioneer_v3` runs CI green (`.github/workflows/ci.yml`), and a Cloudflare preview build starts.
- Undo: transfer back to the personal account (GitHub's redirect behaviour: UNVERIFIED).
- Cost: Free or Team (Team price UNVERIFIED).

### Step 6. Resend to Lettermint (follow `docs/LETTERMINT.md`)
- Where: B (Lettermint, Cloudflare DNS, Supabase secrets). Who: O for accounts and secrets, S to code and test.
- Order (from the doc): Ltd Lettermint account, DNS records added in Cloudflare as DNS only (grey cloud), set `LETTERMINT_API_TOKEN` in Supabase secrets, deploy the functions (needs the owner's yes), set `MAIL_PROVIDER=lettermint`, release the app with `VI_MAIL_PROVIDER = 'lettermint'` so the privacy notice names Lettermint. Keep `RESEND_API_KEY` for the rollback window, then close Resend about a week later (research doc).
- Time: 1 to 2 hours plus the DNS wait. Cost: free 300 a month, from about €10 for 10,000: UNVERIFIED.
- Check: a real sign-in code reaches a Gmail address, and "Show original" shows SPF, DKIM and DMARC pass. `bash scripts/run-tests.sh test_beta_client`.
- Undo: delete the `MAIL_PROVIDER` secret (or set it to `resend`). No deploy needed while `RESEND_API_KEY` is set (docs/LETTERMINT.md).
- Can be done before or after takeover day. Cleaner before.

### Step 7. Stripe (two paths)
Read from Stripe's own docs on 6 Dec 2026: each Stripe account is tied to one legal entity and one tax ID, and a separate legal entity needs its own account ("Multiple separate accounts"). Stripe offers a PCI-safe transfer of card data between two Stripe accounts, and its Migrations team handles it (migration overview page; the self-serve page itself was not opened). **Not read: whether an existing account's entity can be changed from sole trader to limited company. Stripe's support pages did not load here: UNVERIFIED.**

**First, either path:**
1. B, O: Stripe Dashboard, Help, contact support. Ask: "Account acct_1TbIoF9mgKf6Hnty is PT Live Design (sole trader). Can the legal entity be changed to VAULT-IT LTD, company 17616791, keeping customers, cards, subscriptions and Payment Links? If not, how do I copy customers and cards to a new account?" Save the reply.
2. **ASK COBBLE** about the effect of changing who receives income, and VAT.

**Path A: Stripe says the entity can be changed (UNVERIFIED until they answer)**
- B, O: follow Stripe's instructions; supply Companies House details, directors, the Tide bank account.
- Then add the Ltd bank for payouts and the Ltd statement descriptor. Payment Links keep their URLs, so `src/app/paywall/stripe-config.js` need not change.
- Check: a live £ test with a card you control (refund after), payout lands in Tide.
- Undo: ask Stripe support. UNVERIFIED if reversible.

**Path B: new Stripe account for the Ltd**
1. B, O: Stripe, click the account name, New account, name "Vault-It Ltd", Ltd details (Stripe's own page, "Multiple separate accounts").
2. B, O: add the Tide account for payouts. Complete verification (Companies House number, directors, identity). Time: UNVERIFIED.
3. A, S, in test mode first: recreate products and prices at the **same amounts** as today (`docs/OFFER_AND_PRICING.md` has the exact list, section dated 13 Nov). Prices must match the sign-up page (`bash scripts/run-tests.sh test_signup_page`).
4. B, O: ask Stripe's Migrations team to copy customers and cards from the old account to the new one (PAN copy, Stripe's own page "Transfer PAN data from one Stripe account to another"). Lead time and fee: UNVERIFIED.
5. S: recreate subscriptions at the same price and renewal date on the new account. Do not charge twice: pause or cancel on the old account only after the new subscription is confirmed. This is money logic: use the `fintech-dev` agent on Opus (owner's model policy).
6. A, S: swap in the new Payment Link slugs in `src/app/paywall/stripe-config.js` and the webhook endpoint secret `STRIPE_WEBHOOK_SECRET` in Supabase secrets (owner's yes). Release the app.
7. B, O: leave the old account open, no new sales, until the last old subscription has renewed once on the new account.
- Check: a live £ test through each Payment Link, webhook marks the test user paid, payout appears in Tide.
- Undo: keep the old links live until cutover. Switching back is a revert of `stripe-config.js` plus the webhook secret.
- Cost: Stripe fees apply to both accounts as normal (rates UNVERIFIED here).

### Step 8. Cloudflare account for the Ltd
- Cloudflare has no zone transfer (research doc). Build a new account, then switch nameservers.
- Where: B (Cloudflare), A (a session through the connector). Who: O creates the account, S deploys with a scoped token.
- Do: new Cloudflare account on the Ltd e-mail. Add `vault-it.co` as a zone (pending). Copy DNS records (including the Lettermint records from step 6). Remake Email Routing (`hello@vault-it.co`). Deploy the Worker (`vault-it`, `wrangler.jsonc`) from the new account. Make a **new Turnstile widget**: it gives a new site key and secret. The site key sits in `index.html` via `src/app/auth/auth.js`, and `TURNSTILE_SECRET` plus Supabase Auth CAPTCHA must change together (docs/CUTOVER.md steps a and b). Update Workers Builds to deploy `release/pioneer-v2` from the new GitHub org. Then change nameservers at Wix.
- Time: a planned window of a few hours. Cost: Free plan; Workers paid $5 a month if the 100,000 daily request cap is hit (docs/CUTOVER.md).
- Check: `https://app.vault-it.co/version.json` loads, `https://vault-it.co/sign-up` loads, sign-in code e-mail arrives with the new Turnstile, `hello@vault-it.co` receives mail both ways.
- Undo: change the Wix nameservers back to the old Cloudflare pair. Keep the old account until everything has run for a week.
- Risk: a short sign-in and mail gap if the Turnstile keys and records are not matched first (research doc).

### Step 9. Domain registrant (Wix)
- Where: B (Wix domains). Who: O.
- Do: change the registrant to Vault-It Ltd. The research doc says a 60-day lock follows a registrant change (Cloudflare's FAQ, which can be declined at approval): confirm on the Wix screen, UNVERIFIED for Wix. Keep the registrant e-mail verified. Optional: transfer to Cloudflare Registrar after the lock, with the zone Active on the **new** Cloudflare account.
- Check: WHOIS / RDAP shows the Ltd (UNVERIFIED tool). Domain auto-renew is on.
- Undo: change the registrant back (lock may apply).
- **ASK A SOLICITOR** whether the registrant change should follow the IP deed.

### Step 10. Other keys reissued to the Ltd
Each is a new account in the Ltd's name, a new key in Supabase secrets, then the old key removed. Order does not matter, except Resend (step 6).
- Anthropic: new Console organisation for the Ltd, new `ANTHROPIC_API_KEY` secret (functions that use it: `portfolio-vision`, the help guide and feedback sorting).
- Google OAuth ("Vault-It" project, `docs/GOOGLE_SIGNIN_SETUP.md`): new Google account for the Ltd, new project, recreate the OAuth client, update the Supabase Google provider. Sign-in with Google stops for a few minutes during the swap.
- Meshy (`MESHY_API_KEY`, `house-3d`): only if still used.
- Poly Pizza: no account to move (key comes through the session proxy).
- Close: Kit (empty), unused Sentry and PostHog, old Resend, the old keys.
- Check each: the feature that uses it works once (feedback sorts, help answers, Google sign-in, 3D upload).
- Undo: put the old key back in Supabase secrets until the old account is closed.
- Not read: each vendor's plan prices (UNVERIFIED).

### Step 11. ICO registration for Vault-It Ltd
- Where: B (ico.org.uk). Who: O. **ASK COBBLE** if the fee is paid through the accountant.
- Read on 6 Dec: ICO says organisations using personal information, including sole traders, must pay the data protection fee unless exempt. The page did not show the fee tiers or whether a new controller needs a new registration: **UNVERIFIED**, check on the ICO site.
- Do: register the Ltd as the data controller, using the registered office. Save the registration number. Check whether PT Live Design's own registration stays (it does for PT Live Design's other work).
- Check: certificate or number received.
- Undo: not applicable. Registration is a legal filing.
- Must be done **before** takeover day: the privacy notice should quote the number once the owner wants it (see Part D).

### Step 12. Takeover day (Part D). Everything above is done and stable.

### Step 13. After takeover
- Update the supplier list with the Ltd as customer on each: new data processing terms (DPA) with Supabase, Stripe, Cloudflare, Lettermint and Anthropic (research doc; each vendor's DPA page UNVERIFIED).
- Turn off GitHub Pages when nobody uses the old address (docs/CUTOVER.md item 8).
- Update `docs/COMPANY.md`, `docs/BETA_RUNBOOK.md`, `docs/OFFER_AND_PRICING.md` and `docs/research/rules_uk_law.md` (listed in Part D).

## Part D. Takeover-day switch: files and lines

Source: `origin/claude/vault-it-ltd-footers` (the branch with `docs/COMPANY.md`), a grep for "PT Live Design" read on 6 Dec 2026. **Line numbers are from that branch. Re-run this on the day, because lines move:**
```
cd ~/Projects/Vault-It
git grep -n "PT Live Design" -- . ':!docs/QUEUE.md' ':!brand' ':!docs/creative' ':!docs/marketing'
```
`index.html` is built output: edit the parts, then `node tools/build_app.js`, commit both. Emails and `supabase/` need the owner's yes to deploy and a release for the app. All app-code edits go through the `ship-item` skill and rollout-qc (CLAUDE.md).

### D1. Controller, terms, disclaimer
| File and line | Today | Becomes |
|---|---|---|
| `src/app/shell/legal.js:20` privacy notice | "Vault-It is run by PT Live Design (“we”), A57, 11 St Mary’s Street, Lincoln LN5 7EQ. We decide how your personal data is used, which makes us the data controller." | "Vault-It is run by Vault-It Ltd (“we”), company number 17616791, registered office 116 Cannon St, Lincoln, LN2 5EF. We decide ... data controller." Add the ICO registration number if the owner wants it shown. Confirm the registered office on Companies House first: UNVERIFIED here. |
| `src/app/shell/legal.js:39` | provider name via `VI_MAIL_PROVIDER` | set to `'lettermint'` once step 6 is live (a different edit, from `docs/LETTERMINT.md`) |
| `src/app/shell/legal.js:43` Anthropic paragraph | keep wording | keep |
| `src/app/shell/legal.js:61` beta terms | "early-access software run by PT Live Design" | "run by Vault-It Ltd" |
| `src/app/shell/legal.js:63` advice disclaimer | "PT Live Design is not authorised or regulated by the FCA" | "Vault-It Ltd is not authorised ..." Keep "Not regulated by the FCA. Not financial advice." visible. |
| `tools/build_legal.js:22` | "How Vault-It, run by PT Live Design, uses your personal data." | "... run by Vault-It Ltd ..." |
| `tools/build_legal.js:36-37` | footer | drop the "Currently operated by PT Live Design" clause and the copyright name |
| `index.html` lines 33159, 33200, 33202 (build output) | same strings | regenerate with `node tools/build_app.js`, never hand edit |

### D2. Footers (delete the "Currently operated by" clause everywhere)
Files carrying the Ltd footer today: `src/app/shell/footer.html:5`, `landing.html:512`, `recover.html:239`, `site/sign-up/confirm.html:27`, `site/sign-up/thanks.html:15`, `site/sign-up/unsubscribe.html:11`, `site/trust.html:82`, `tools/build_legal.js:36`. Footer today: "Vault-It is a product of Vault-It Ltd ... Currently operated by PT Live Design, A57, 11 St Mary’s Street, Lincoln LN5 7EQ, while the business transfers." Becomes: the first two sentences only. Guard to update at the same time: `tests/test_ltd_footers.js`.

### D3. Copyright and licence (only after the IP deed is signed)
`src/app/shell/footer.html:5` ("© 2026 PT Live Design. All rights reserved."), `site/trust.html:83`, `LICENSE:1,4,6`, `supabase/functions/send-auth-email/index.ts:111`, `supabase/functions/waitlist-join/index.ts:112,177`, `supabase/functions/waitlist-welcome/index.ts:69`, `supabase/functions/trial-reminders/email.ts:77,106`. Change to "© 2026 Vault-It Ltd. All rights reserved." **ASK A SOLICITOR** whether the licence text wants any other change.

### D4. E-mail sender identity and trader lines
| File and line | Change |
|---|---|
| `supabase/functions/send-auth-email/index.ts:120` (`TRADER`) | "Vault-It is run by Vault-It Ltd, 116 Cannon St, Lincoln LN2 5EF ..." |
| `supabase/functions/waitlist-join/index.ts:121, 149, 176` | same trader line, and check the founder paragraph at 149 for a name |
| `supabase/functions/waitlist-welcome/index.ts:78, 91` | same |
| `supabase/functions/trial-reminders/email.ts:60, 104` | same |
| `tools/build_auth_templates.js:11` and the six files in `supabase/auth-templates/*.html` (change-email, confirm-signup, invite, magic-link, reauthentication, reset-password) | same; regenerate the templates with the tool, then paste into Supabase Auth, Email templates (owner's yes) |

Postal address: the e-mails show a trader address. For marketing e-mail, UK rules want a sender identity and a postal address (`docs/research/rules_uk_law.md:155`). The registered office is acceptable for company identity; **ASK A SOLICITOR** whether it also serves as the contact address.

### D5. Structured data and the sign-up page
- `landing.html:26` JSON-LD Organization `legalName`: "PT Live Design" becomes "Vault-It Ltd". `landing.html:27` (SoftwareApplication) check its publisher or author field.
- `landing.html:398`: "Built in the UK by PT Live Design." becomes "Built in the UK by Vault-It Ltd."
- Guard: `tests/test_signup_page.js:52` checks for "PT Live Design" and must change at the same time.
- Also check `site/llms.txt` and `site/pete/index.html` (named in the grep; owner decides whether the personal page keeps PT Live Design).

### D6. Stripe and docs
- `src/app/paywall/stripe-config.js:3` comment "live, PT Live Design account", and the slugs (step 7).
- Docs naming PT Live Design as trader, controller or registrant: `docs/BETA_RUNBOOK.md:39-41`, `docs/OFFER_AND_PRICING.md:111`, `docs/research/rules_uk_law.md:59,155,202`, `docs/COMPANY.md` (move the "Stays PT Live Design" table to "Done").
- Other tests holding the old name that must be updated with their file: `tests/test_ltd_footers.js` (lines 3, 13, 20, 26, 29, 30), `tests/test_v092_copyright.js` (lines 1, 9, 25), `tests/test_trial_reminders.js:83`, `tests/test_waitlist_server.js:66`.

### D7. Left alone on purpose
`ptlive.design`, the `.claude/agents/exec-assistant.md` and `pedro.md` descriptions (internal), pitch pages under `site/pitch-eligent/` (owner decides per deck), the old marketing and handover docs. They describe the person's separate business or history, not the service.

### D8. Prepared but unmerged branch
- Branch name: `ltd/takeover-switch`, cut from `Pioneer_v3` on the day (do not create it early: the lines move). Never push it to `release/pioneer-v2`, and do not add it to the Cloudflare build trigger.
- Commits, one per group: D1 legal, D2 footers, D3 copyright, D4 e-mails, D5 JSON-LD, D6 docs and tests. Run the named tests after each: `bash scripts/run-tests.sh test_ltd_footers test_v092_copyright test_signup_page test_trial_reminders test_waitlist_server test_beta_client`.
- Branch description (paste into the commit body or the PR if the owner asks for one):

  > Takeover day. Vault-It Ltd (company 17616791) replaces PT Live Design as controller, trader and copyright holder. Changes: privacy notice controller and ICO number, beta terms, FCA line, footers (the "Currently operated by" clause removed), copyright and LICENSE, e-mail trader lines and auth templates, landing JSON-LD, Stripe config comment, docs and the tests that guard each. Needs: IP deed signed, Stripe and ICO moved, Tide account open, auth template and edge function deploys approved by the owner. Release through `/release`: CI green on the exact commit, owner phone sign-off, backup branch first.

- Order on the day: (1) owner confirms the checks in Part F, (2) merge the branch into `Pioneer_v3`, (3) deploy the edge functions and paste the auth templates (owner's yes), (4) `/release` from the laptop, (5) send the customer notice (Part E), (6) check live: `https://app.vault-it.co/version.json` and the privacy notice in the app (Settings, Privacy).

## Part E. Customer notice: draft wording (owner to approve; ASK A SOLICITOR first)

In the owner's plain tone, British English, no em dashes.

**Subject:** Vault-It now belongs to Vault-It Ltd

> Hi,
>
> A quick one. From [date], Vault-It is run by Vault-It Ltd, company number 17616791, registered in England and Wales. It used to be run by me as PT Live Design.
>
> What changes: the name on your receipts and in our privacy notice. Vault-It Ltd is now the company that looks after your data.
>
> What does not change: the app, the address (app.vault-it.co), your sign-in, your PIN, your saved data and your price. Your data stays where it was, in Frankfurt.
>
> If you pay by subscription, your card is [charged by Vault-It Ltd from now. **Path A**: nothing to do] / [moved across for you. **Path B**: nothing to do, we will tell you if your bank asks you to confirm].
>
> You can read the new privacy notice in the app under Settings, or at vault-it.co/privacy. Questions: hello@vault-it.co.
>
> Pete
> Vault-It. Not regulated by the FCA. Not financial advice.

Notes: send only from the Ltd sender once Lettermint (or the current provider) is set up; follow marketing e-mail rules (sender identity, address, unsubscribe link): `docs/research/rules_uk_law.md`. Whether to say "Frankfurt" depends on the notice wording at the time. Do not claim anything about card moves until Stripe has said how it works.

## Part F. Takeover-day checks (all must be true first)
- [ ] Tide account open, UTR in hand (step 1)
- [ ] IP deed signed (step 2)
- [ ] Supabase project is in the Vault-It Ltd org on Pro, sign-in and sync verified (step 4)
- [ ] Stripe moved or converted, a live test payment passed (step 7)
- [ ] ICO registration number saved (step 11)
- [ ] Anthropic, Google, Meshy keys reissued, or consciously left until later (step 10)
- [ ] E-mail provider decided and working (step 6)
- [ ] Cloudflare and domain either moved, or consciously left until after takeover (steps 8, 9)
- [ ] Backup branch `backup/release-pioneer-v2-YYYYMMDD-HHMM` taken
- [ ] CI green on the exact commit
- [ ] Owner's phone check

## Part G. What I could not read at source (UNVERIFIED list)
- Stripe: whether an existing account's entity can be changed; the PAN copy lead time and fee; Stripe fees. (Stripe's support and docs hosts did not load in this session. A search tool gave two Stripe doc pages about separate entities and migrations.)
- ICO: fee tiers, and whether a new controller needs a fresh registration.
- Supabase: exact Pro price today, the custom auth domain add-on price (the transfer facts themselves were read).
- GitHub: org transfer steps, Team price, redirect behaviour.
- Wix: whether a 60-day lock applies, and who the current registrant is.
- Lettermint: pricing and DPA. Resend, Anthropic Console and Meshy: who owns the accounts and on which e-mail.
- Tide, HMRC, Cobble: times and fees. Companies House: that the registered office in `docs/COMPANY.md` (116 Cannon St, Lincoln, LN2 5EF) is what is on file today.
- Whether Sentry, PostHog and Ahrefs are used for anything the product needs.

## Part H. Sources
Read in this session on 6 Dec 2026: `docs/research/2026-12-06-stack-transfer-and-eu-residency.md`, `docs/CUTOVER.md`, `docs/LETTERMINT.md` (headings), `docs/COMPANY.md` and `src/app/shell/legal.js` on `origin/claude/vault-it-ltd-footers`, the grep above, Supabase's project transfer and "what changes" pages (supabase.com/docs/guides/platform/project-transfer), the ICO data protection fee page (ico.org.uk), and two Stripe doc pages through the Stripe documentation search (docs.stripe.com/get-started/account/multiple-accounts and docs.stripe.com/get-started/data-migrations/overview).
