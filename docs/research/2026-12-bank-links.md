# Bank links: research (v0.97, Pro)

Researched 30 Nov 2026 (cloud, Research), revised the same day after the coordinator's correction. Owner's words: "research bank links". Feeds "Plan vs actual" (`docs/plans/2026-11-30-v097-pro-features.md`). Research only: no sign-ups, nobody contacted, no code.

**Evidence levels.** *Read* = a provider page or doc opened on 30 Nov 2026. *Summary* = a search result or third-party site (Open Banking Tracker, Softwr, forum threads), not confirmed on the provider's own page. Anything neither is **UNVERIFIED**. Re-check every figure with the provider before the owner commits.

## 0. Dropped: GoCardless Bank Account Data (ex-Nordigen)

Closed to new customers. Its own sign-up page says "New signups for Bank Account Data are currently disabled" (*read*, bankaccountdata.gocardless.com/new-signups-disabled). A Jun 2026 forum thread (*summary*) quotes GoCardless saying it no longer offers Bank Account Data as a standalone product to new customers. My first draft recommended it from stale search summaries; that was wrong and is withdrawn, along with its price and free-tier figures.

## 1. Shortlist (providers taking new UK customers)

Why a provider at all: reading a user's bank data is an "account information service" under the Payment Services Regulations 2017, so Vault-It cannot do it under its own name without FCA authorisation. The route is a provider that holds the permission.

| | Yapily (Yapily Connect) | TrueLayer Data API | Moneyhub Enterprise | Plaid UK | Enable Banking |
|---|---|---|---|---|---|
| Permission model | *Read:* unregulated firms use "delegated registration" through Yapily Connect Ltd, Yapily's FCA-registered entity (FRN 827001 per a *summary*). Yapily handles bank registration | *Read:* clients that are not regulated AISPs must use TrueLayer's hosted consent flow; consent is given to TrueLayer (FRN 901096) | *Read:* FCA AISP/PISP 809360. API terms mention "registered agents" of Moneyhub; whether a small firm is taken on as an agent is UNVERIFIED | *Read:* UK entity is Plaid Financial Ltd; customer model UNVERIFIED | *Read:* acts as an authorised AISP, registered in Finland (EBA register). Own-licence vs agent rates are a *summary*. UK banks under that authorisation: see coverage |
| Pricing | *Read:* pricing page shows no figures ("no hidden fees", scales with growth). **UNVERIFIED** | *Summary:* no pricing page found (404); per-connection or per-call, via sales. **UNVERIFIED** | *Summary:* no pricing page (404); sales-gated. **UNVERIFIED** | *Read:* Free (live data limited to 10 Items, 200 live calls per product). Custom: per-request pricing, "minimum spend and annual commitments may apply". Rates not published | *Read:* free only in sandbox or restricted production on your own linked accounts; production is volume-based "with a minimum invoicing per month", quote from sales, needs a contract and company checks (KYB) |
| UK bank coverage | *Read:* UK and Europe, one API. UK list UNVERIFIED | *Summary:* 70 institutions (Open Banking Tracker). Data v3 is UK-only (*summary*) | *Summary:* 27+ banks (tracker). UNVERIFIED | UNVERIFIED | Mixed. *Read:* its knowledge base lists only the 30 EEA countries. *Read:* its Feb 2026 changelog adds GB integrations (HSBC, NatWest, First Direct, Coutts, Mettle and others). A Jun 2026 user report says UK banks failed on its free tier. Treat UK as partial until confirmed |
| Data held | *Read:* sub-processor list and locations are in the Data Handling Agreement, Schedule 3; not read. Some processing may be outside UK/EEA with safeguards. **UNVERIFIED** | *Read:* AWS, United Kingdom and Ireland; "we primarily store your data within Europe (the EEA) and the UK" (Consumer Privacy Notice, 25 Sep 2025). Account Information is not stored for end users of the hosted flow (User Terms, 12 May 2026) | UNVERIFIED | Nothing found | UNVERIFIED |
| Sandbox | *Read:* preconfigured sandbox (Modelo) and mock; needs a registered account | *Summary:* free Console account, sandbox for anyone | *Read:* test banks and mock accounts documented; admin portal sign-up | *Read:* unlimited sandbox calls | *Read:* mock and bank sandboxes, free |
| Consent and 90 days | *Read:* UK AISPs must reconfirm consent every 90 days. For Yapily Connect customers, Yapily records it and you call its endpoint after the user reconfirms. Banks may still force a full re-login | *Read:* UK consent reconfirmed at least every 90 days (`/connections/extend`); authentication itself does not expire in the UK. EU banks need re-login every 90/180 days | *Read:* "for ongoing access we request re-consent every 90 days"; revocable any time | UNVERIFIED | *Read:* end users manage and end consents on its own page |
| How data reaches us | Server API. Hostnames UNVERIFIED | Server API; Data v3 `connection_id` model. Hostnames UNVERIFIED | OpenID Connect plus REST data API; mTLS and private_key_jwt (FAPI 2.0 certified, *read*) | Server API | Server API at `api.enablebanking.com` (*read*) |
| Notes | Under its DHA of 1 Oct 2026 Yapily Connect is an *independent controller* of the data, not our processor: the DPIA and privacy notice must say so | Hosted consent means TrueLayer's screens, not ours | Consumer app closed 31 Jul 2026 (offer doc); whether the enterprise API takes new small customers is UNVERIFIED | Likely needs a commit; no price | Free tier is for personal or evaluation use only (Terms, 9 Jan 2026); no commercial use without a contract |

Also seen, not assessed: Lunch Flow (a forum reply says it works for UK users; consumer-style subscription) and open-banking.io (a self-promoting forum post). Neither was researched.

## 2. What Vault-It must change

1. **Outside host.** `tests/test_beta_client.js` (about lines 57 to 74) scans `index.html` and every edge function for hosts and fails on one it does not know. A server-only link adds the provider's API host to `supabase/functions/*/index.ts`, plus its consent-redirect host if the browser is sent there. Name it in the privacy notice first, then add it to `COVERED`.
2. **Privacy notice.** Name the provider and its role (see the Yapily note: it may be a separate controller). State what is read (account names, balances, transactions), why (budget actuals only), where it is held, how long, and how to unlink. It must match the code (`docs/BETA_RUNBOOK.md` review notes).
3. **FCA footer.** Keep "Not regulated by the FCA. Not financial advice." Add a plain line by the link button: bank data is read by [provider], authorised by the FCA; Vault-It never sees your bank login. Do not imply Vault-It itself is authorised. Confirm the permission model in writing first; under an agent model Vault-It may itself need registering.
4. **DPIA.** Required: new financial data, a new processor or controller, possible transfers outside the UK. Cover lawful basis, minimisation (only the accounts and fields budgets need; 12 months at most), retention, security, breach plan, processor or controller terms.
5. **Tokens.** Provider keys in Supabase secrets. Per-user tokens or connection ids in a table with row-level security, read only by the edge function, never sent to the browser.
6. **Unlink and delete.** Unlinking revokes the consent at the provider, deletes the stored token and every balance and transaction pulled, and confirms to the user. Account deletion does the same. Never clear data on a device. A new function or migration needs the owner's explicit yes (CLAUDE.md).
7. **Reconsent UX.** Show the next reconfirmation date and a "reconnect" prompt. No silent failure.

## 3. Cost per Pioneer user per year

**No provider that takes new UK customers publishes a per-connection price.** A cost per user cannot be calculated honestly. What can be said is what Vault-It could afford, against £49.99 a year (`docs/OFFER_AND_PRICING.md`).

Assumptions (mine): 40% of Pioneer users link a bank, two connections each (0.8 connections per user).

| Pioneer users | Revenue a year | 10% of revenue | Max all-in cost per connection per year at 10% (5%) | Monthly minimum that alone equals 10% |
|---|---|---|---|---|
| 100 | £4,999 | £500 | £6.25 (£3.12) | £42 |
| 1,000 | £49,990 | £4,999 | £6.25 (£3.12) | £417 |
| 10,000 | £499,900 | £49,990 | £6.25 (£3.12) | £4,166 |

Reading it: unless a provider quotes about £0.50 a connection a month or less with a small or no monthly minimum, bank links eat a tenth of Pioneer revenue. Enable Banking and Plaid both say minimums apply. At 100 users a minimum of more than about £42 a month already costs more than 10% of revenue. Payment-processing and AI costs from the offer doc are separate and not included.

## 4. Recommendation and the owner's decisions

**Recommendation.** Keep **CSV statement upload read on the device** as the v0.97 route for Plan vs actual: no new processor, no new host, no DPIA, and the evidence above does not show a bank link that is affordable at 100 users. Treat bank links as a later Pro add-on. If the owner wants to continue, ask **Yapily Connect, TrueLayer and Moneyhub** for written quotes (price per connection, monthly minimum, term, UK bank list, agent or hosted model, data location). Plaid and Enable Banking need a commit and come after. For a quick feel with no cost, the owner could link their own accounts in Plaid's free tier or Enable Banking's restricted mode (own accounts, evaluation only).

**Owner's decisions (one batch)**
1. Ship CSV upload first and defer bank links past v0.97? (recommended: yes)
2. Ask Yapily, TrueLayer and Moneyhub for quotes? Who asks: the owner, or a session after the owner's yes?
3. The ceiling: bank links must cost no more than about 10% of Pioneer revenue (about £0.50 per connection a month, small or no minimum)?
4. Would the owner accept TrueLayer's hosted consent screens (not Vault-It branded), or only an embedded flow?
5. Is Vault-It happy with a provider that is a separate controller of the data (Yapily Connect), which changes the privacy notice?
6. Who completes the DPIA and approves the privacy and footer wording (owner, a solicitor, or HexaTown with a lawyer)?
7. Bank links stay Pro only and unadvertised until a provider is chosen (as the brief says)?

**Questions for Ross (developer)**
- Which edge function holds the provider calls, and which `app.vault-it.co` path receives the consent redirect and callback?
- Table and row-level security design for tokens; how unlink and account deletion cascade; how the new host is added to `COVERED` in `test_beta_client.js`.
- How provider categories map to the budget categories, or whether to use our own rules.

**Questions for HexaTown (security partner)**
- Review of token storage, key rotation and logging so no bank data reaches logs.
- Review of the DPIA and a controller or processor contract checklist.
- Threat model for the redirect and callback (state and nonce handling).

## Sources (read 30 Nov 2026)
Read: bankaccountdata.gocardless.com/new-signups-disabled; yapily.com/pricing; docs.yapily.com/data/overview, /getting-started/integration-setup/registration, /data/financial-data-resources/financial-data-consents, /resources/sandbox/overview; yapily.com/legal/dha-faqs (1 Oct 2026); plaid.com/en-gb/pricing, plaid.com/en-gb/legal; docs.truelayer.com/docs/general-data-api-concepts; support.truelayer.com (90-day article, updated 29 May 2025); truelayer.com/legal/enduser_tos (12 May 2026); enablebanking.com/docs/faq, /terms (9 Jan 2026), /knowledge-base, changelog February 2026; moneyhub.com/policies/api-terms-of-use, /policies/security-and-trust-at-moneyhub; docs.moneyhubenterprise.com (llms.txt, use cases).
Summary only (third party, not confirmed on provider pages): openbankingtracker.com (TrueLayer, Moneyhub, Enable Banking pages, Nov 2026); ownpurse.com TrueLayer page (10 Oct 2026); apis.io Moneyhub plans (12 Oct 2026); softwr.com Enable Banking (17 Nov 2026); we-promise/sure discussion #2530 (29 Jun 2026); actualbudget.org GoCardless page.
