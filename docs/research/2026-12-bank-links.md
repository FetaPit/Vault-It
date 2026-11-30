# Bank links: research (v0.97, Pro)

Researched 30 Nov 2026 (cloud, Research). Owner's words: "research bank links". Feeds "Plan vs actual" (`docs/plans/2026-11-30-v097-pro-features.md`). Research only: no sign-ups, nobody contacted, no code.

**How reliable this is.** The sandbox blocked every provider and regulator host (gocardless.com, truelayer.com, yapily.com, finexer.com, openbanking.org.uk), so **no primary page was read**. Everything below comes from web-search result summaries read on 30 Nov 2026. Several come from competitor blogs. Anything not confirmed on the provider's own page is marked **UNVERIFIED**. Re-check each figure on the provider's own site before the owner decides.

## 1. Shortlist

Rule that shapes all of it: reading a user's bank data is "account information service" under the Payment Services Regulations 2017. Vault-It must not do it under its own name without FCA authorisation. The practical route is a provider that holds the permission and lets a small firm use it (provider-regulated or agent model). Which model each provider offers for a firm like Vault-It is **UNVERIFIED** in every row except where stated.

| | GoCardless Bank Account Data (ex-Nordigen) | Yapily | TrueLayer (Data API) | Plaid (UK/EU) | Finexer |
|---|---|---|---|---|---|
| Permission model | Provider-regulated; says no own licence needed (UNVERIFIED) | Yapily Connect Ltd is FCA-authorised AISP/PISP (FRN 827001); its blog says you connect to banks "without your own AISP license" | FCA-authorised AISP (listed on the Open Banking register); customer model UNVERIFIED | FCA-authorised in UK; customer model UNVERIFIED | UK AIS provider, model UNVERIFIED |
| Pricing as published | Free: up to 50 connections a month. Paid: £100 a month plus £0.25 per connection per month (search summary of GoCardless pages; confirm on page) | Not public (G2 lists none). Volume tiers; competitor blogs claim enterprise contracts and minimums. **UNVERIFIED** | Public price list reported gone; per-connection or per-call, volume tiers. **UNVERIFIED** | Free tier: 200 live calls per product; "Scale" tier is custom. Transactions billed by subscription. Rates **UNVERIFIED** | Usage-based, claimed by its own blog. **UNVERIFIED** |
| UK bank coverage | Not stated in what I read. UNVERIFIED | Said to be nearly 2,000 banks in 19 European countries (Yapily blog); UK share UNVERIFIED | 70 institutions listed by Open Banking Tracker (third party) | UNVERIFIED | UNVERIFIED |
| Where data is held | UNVERIFIED | UNVERIFIED | UNVERIFIED | Nothing found | UNVERIFIED |
| Sandbox | UNVERIFIED | Free sandbox (Open Banking Tracker) | UNVERIFIED | UNVERIFIED | UNVERIFIED |
| History | Developer docs: up to 24 months and 90 days of access; a personal-finance page says 720 days. They disagree | UNVERIFIED | Up to 2 years of categorised data is Plaid's claim, not TrueLayer's | Up to 2 years (Plaid UK page) | UNVERIFIED |

**Consent and the 90-day rule (UK).** Source: Open Banking and provider notes from 2021 to 2022, not re-checked in 2026. Since the FCA's late-2021 change, banks no longer force the customer to log in again every 90 days. The AIS provider must instead get the customer to **reconfirm consent at least every 90 days**, and must stop reading the account until they do. Banks were expected to support this by 30 Sep 2022. Rollout was patchy, so some still need a full re-login. The Open Banking Customer Experience Guidelines expect the app to show the date reconfirmation is due. The FCA has since consulted on replacing this with a 90-day reauthorisation model; **I could not confirm whether that was finalised**. Design for a "reconnect" prompt either way.

**How data reaches the app.** Every provider here is a server API. Bank secrets and access tokens must sit on the server, so Vault-It would call the provider from a Supabase edge function, never from the browser. The exact API hostnames are UNVERIFIED and must be read from each provider's docs.

## 2. What Vault-It must change

1. **Outside host.** `tests/test_beta_client.js` (around line 57 to 74) lists every host found in `index.html` and the edge functions and fails on one it does not know. A server-only link would add the provider's API host to `supabase/functions/*/index.ts` only, plus its consent-redirect host if the browser is sent there. Add each to the privacy notice first, then to `COVERED`.
2. **Privacy notice.** Name the provider as a processor, state what is read (account names, balances, transactions), the purpose (budget actuals only), where it is held, how long, and how to unlink. It must match what the code does (`docs/BETA_RUNBOOK.md` review notes).
3. **FCA footer.** "Not regulated by the FCA. Not financial advice." stays. Add a plain line near the link button: bank data is read by [provider], who is authorised by the FCA; Vault-It does not hold your bank login. Do not imply Vault-It itself is authorised or that the provider's authorisation covers Vault-It's advice. The permission model must be confirmed with the provider first, because under an agent model Vault-It may itself need registering as an agent.
4. **DPIA.** Required: new financial data, a new processor, possibly international transfers. Cover lawful basis (consent), minimisation (read only the accounts and fields budgets need, 12 months at most), retention, security, breach plan and processor contract.
5. **Tokens.** Provider secret keys in Supabase secrets. Per-user access tokens or account ids in a table with row-level security, read only by the edge function, never sent to the browser. The existing rule on keys applies (CLAUDE.md, Supabase and secrets).
6. **Unlink and delete.** Unlinking must revoke the consent at the provider, delete the stored token and every transaction or balance pulled from that bank, and confirm to the user. Account deletion must do the same. Never clear data on a device. New function or migration means the owner's explicit yes (CLAUDE.md).
7. **Reconsent UX.** Show the next reconfirmation date and a "reconnect" prompt. No silent failure.

## 3. Cost per Pioneer user per year

Only GoCardless has usable published figures (from search summaries, **confirm on its page**): £100 a month base plus £0.25 per connection per month, free up to 50 connections.

Assumptions (mine, not facts): 40% of Pioneer users link a bank, two connections each. Pioneer price £49.99 a year (`docs/OFFER_AND_PRICING.md`). Paid plan used when connections exceed the free 50. Whether the base is charged for the whole year is UNVERIFIED.

| Pioneer users | Linked | Connections | GoCardless a year | Per Pioneer user | Share of £49.99 |
|---|---|---|---|---|---|
| 100 | 40 | 80 | £1,200 + £240 = £1,440 (or £0 if kept to 50 connections) | £14.40 (or £0) | 29% (or 0%) |
| 1,000 | 400 | 800 | £1,200 + £2,400 = £3,600 | £3.60 | 7% |
| 10,000 | 4,000 | 8,000 | £1,200 + £24,000 = £25,200 | £2.52 | 5% |

Other providers: no costing possible. They are quote-only or unverified. Payment-processing cost on £49.99 and the AI cost caps in the offer doc are separate and not included.

## 4. Recommendation and the owner's decisions

**Recommendation.** Do not build in v0.97. Plan vs actual ships first on **CSV statement upload read on the device** (already the plan's preference): no new processor, no new host, no DPIA. Treat bank links as a later Pro add-on. When the owner wants it, start with a **GoCardless Bank Account Data** sandbox trial because it has the only published price and a free tier. Verify the permission model, UK coverage and data location on its own pages first. Ask Yapily and TrueLayer for quotes in parallel.

**Owner's decisions (one batch)**
1. Defer bank links past v0.97 and ship CSV upload first? (recommended: yes)
2. Allow a no-cost trial with one provider, starting with GoCardless?
3. Who contacts providers for quotes and the permission-model answer: the owner, or a session after the owner's yes?
4. Accept paying about £1,200 a year as a base before the first linked user pays back (about 7% of Pioneer revenue at 1,000 users by the model above)?
5. Who completes the DPIA and approves the privacy notice and footer wording (owner, a solicitor, or HexaTown with a lawyer)?
6. Is the FCA wording acceptable: "Not regulated by the FCA. Not financial advice." plus "bank data read by [provider], authorised by the FCA"?
7. Do bank links stay Pro only and unadvertised until a provider is chosen (as the brief says)?

**Questions for Ross (developer)**
- Which edge function holds the provider calls, and where does the consent redirect land (`app.vault-it.co` path)?
- Table and row-level security design for tokens; how unlink and account deletion cascade; how `test_beta_client.js` `COVERED` should list the new host.
- Cost of matching provider categories to the budget categories versus our own rules.

**Questions for HexaTown (security partner)**
- Review of token storage, key rotation and logging so no bank data reaches logs.
- Review of the DPIA and a processor-contract checklist for the provider.
- Threat model for the redirect and callback (state and nonce handling).

## Sources (all search summaries read 30 Nov 2026; primary pages not opened)
- Yapily, 90-day reauthentication changes and UK AIS consent docs: yapily.com/blog/90-day-reauthentication-changes, docs.yapily.com/pages/knowledge/open-banking/uk_ais_consent_changes
- Open Banking Limited, FCA 90-day change news: openbanking.org.uk/news/fca-publishes-changes-to-90-day-reauthentication-rules
- TrueLayer 90-day explainer: truelayer.com/blog/explaining-changes-to-the-90-day-rule-for-open-banking-access
- GoCardless Bank Account Data pages: gocardless.com/bank-account-data, developer.gocardless.com/bank-account-data/overview
- Plaid UK/EU pricing: plaid.com/en-gb/pricing, plaid.com/docs/account/billing
- Open Banking Tracker comparisons: openbankingtracker.com/answers/cheapest-open-banking-api-uk (third party)
- Finexer blog articles on competitor pricing: blog.finexer.com (competitor, treat with caution)
