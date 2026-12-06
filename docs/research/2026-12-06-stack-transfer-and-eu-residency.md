# Moving the stack to Vault-It Ltd, and EU data residency

Research and decisions only. Owner ask, 6 Dec 2026. Vault-It Ltd, company 17616791, incorporated 3 Dec 2026. Branch `v097/stack-transfer`. **Nothing was changed**: no account, billing, DNS, Supabase project, secret or deployment. Every action below needs the owner's explicit yes.

How this was built: the repo (CLAUDE.md, docs/, `wrangler.jsonc`, workflows, edge functions, privacy notice in `src/app/shell/legal.js`), `docs/QUEUE.md` on `brand-rollout`, read-only calls to the connected accounts (Supabase, Cloudflare, Stripe, Sentry), and vendor documents read on 6 Dec 2026. Where I could not confirm something it says **unconfirmed**. Blocked from this session: lettermint.com, stripe.com and privacy.anthropic.com did not load, so those facts come from search results or the vendor's own pages through the search tool.

## 1. The table

"Owner today" is what the connectors show. Every account I could see is named **PT Live Design** (a sole trader), which stays separate from Vault-It Ltd.

| Service | Today | Move to Vault-It Ltd? | Where personal and finance data sits | Action | Owner decision |
| --- | --- | --- | --- | --- | --- |
| **Supabase** (db, auth, storage, edge functions) | Org "PT Live Design", **Free plan**, project `legpubblzgknxdtvsant`, eu-central-1 Frankfurt, Postgres 17 | **Yes**, first. Project transfer keeps data, URL and keys | Database and files: Frankfurt. Edge functions run in the region nearest the caller unless pinned | Create org "Vault-It Ltd" on **Pro**, transfer project, pin functions to an EU region, switch on backups | Pay for Pro (about $25 a month plus compute)? Which email owns the org? |
| **Cloudflare** (Worker, DNS, Turnstile, Email Routing, Workers Builds) | One account under ptlived@gmail.com, Free plan | **Yes**, but there is no one-click transfer: build a new account and move piece by piece | Global network. Free plan cannot restrict processing to the EU. IP seen at the edge | New account for the Ltd, add zone, Worker, Turnstile, Email Routing, then switch nameservers | Accept global edge processing (disclosed), or pay Enterprise for EU-only (not worth it now) |
| **Domain vault-it.co** | Registered at **Wix**; nameservers at Cloudflare | **Yes**: registrant must become the Ltd, then ideally move to Cloudflare Registrar | Registry data only | Change registrant to Vault-It Ltd at Wix, then transfer out | Move registrar to Cloudflare? (the .co 60-day lock after a registrant change applies) |
| **Stripe** (payments, Payment Links, webhook) | Account `acct_1TbIoF9mgKf6Hnty` "PT Live Design", live | **Yes**: a new Stripe account for the Ltd, or update this one if Stripe lets the legal entity change | Stripe processes in the US and EU under SCCs. No EU-only option | Ask Stripe support first. Then new account, copy customers and cards, recreate subscriptions, swap keys and links | Convert the existing account or open a new one? Pete's own call with Cobble on the bank account |
| **Resend** (e-mail, current default) | Account owner **unconfirmed**. Domain vault-it.co verified | Yes: new account under the Ltd, or drop it | **US storage** of message content and logs. EU sending region only changes where mail leaves from | Replace with Lettermint (built, not live) | Switch to Lettermint? |
| **Lettermint** (EU e-mail, built behind a switch, nothing live) | No account yet | Create it as the Ltd from day one | Netherlands and Germany, Dutch company, outside the US CLOUD Act (vendor statement) | Follow `docs/LETTERMINT.md` | Yes to switch, and which plan |
| **GitHub** (`FetaPit/Vault-It`) | Personal account FetaPit | **Yes**: create an organisation, transfer the repo | Microsoft, US, public-cloud. Code only, no customer data | New org "vault-it", transfer repo, reconnect Cloudflare Workers Builds and the two Actions secrets | Org name? Free or Team plan? |
| **Anthropic API** (help guide, feedback sort, screenshot reader) | Key in Supabase secrets. Console account owner **unconfirmed** | **Yes**: new Console organisation for the Ltd, new key | **No EU option.** Inference is global or US only, storage US only. API data deleted in about 30 days | Rotate to a key in the Ltd's organisation. Keep the privacy wording as is | Keep the AI features on, given US-only storage? |
| **Google** (sign-in OAuth project "Vault-It", Google Workspace for ptlive.design) | OAuth project under ptlived@gmail.com. Workspace is PT Live Design's | OAuth project: **yes** (new project under a Ltd account). Workspace for ptlive.design: **no** (stays with PT Live Design) | Google, US and global | Make a Ltd Google account, recreate the OAuth client, update the Supabase provider | Add vault-it.co to Workspace for pete@ and hello@ mail? (open since 2 Dec) |
| **Meshy** (photo to 3D, `house-3d`) | Account owner **unconfirmed**. Key `MESHY_API_KEY` | Yes if still used | Not documented here: **unconfirmed** | Re-register as the Ltd | Still needed? |
| **Sentry** | Org "pt-live-design", region `de.sentry.io` (Germany), project `vault-it`. **Not found in the app code** | Only if used | EU (Germany) | Confirm use. If not in use, close | Is it used? |
| **PostHog** | A connector exists. **Not found in the code**, and the privacy notice says there is no third-party analytics | Only if used | Unknown | Do not add without a privacy change | Used anywhere? |
| **Kit (ConvertKit)** | Empty shell account made 5 Oct 2026, lapsed trial, 0 subscribers (queue research, 27 Oct) | No: close it | US | Cancel and delete | Yes to close? |
| **Ahrefs, Figma, Canva, Framer, Notion, Monday, Atlassian, Sanity, PandaDoc** | Connectors on the owner's Claude account. **Not part of the app** | Tools for the business, not the product stack | Varies | Decide per tool which move to the Ltd's billing | Which are Ltd costs? |
| **Poly Pizza** (CC0 and CC-BY models) | Free API key through the session proxy | No account to move | Models are static files in the repo | Keep the credits in `models/CREDITS.md` | None |
| **Data feeds with no Vault-It account** | Yahoo Finance, CoinGecko, metals.live, ExchangeRate-API, Discogs, eBay, Reverb, PriceCharting, Openverse, Google Fonts and logos, jsDelivr | Nothing to move. API keys for eBay, Discogs and Reverb, if set, are in Supabase secrets: **unconfirmed** | Browser calls send the user's IP to these companies | Already in the privacy notice | None |
| **PT Live Design website** (ptlive.design, Squarespace Domains, Workspace) | PT Live Design | **No**, different business | n/a | Leave | None |

## 2. What must move, and how, in plain words

### Supabase (first, biggest)
- The org is on the **Free plan** (checked live). That means no daily backups and a pause after a week of inactivity. This is the one thing I would fix before anything else, whoever owns the org.
- The organisation to move to is a new "Vault-It Ltd" org on Pro. Supabase's transfer tool moves the project with its **data, URL and API keys unchanged**, so `PIN_PEPPER`, the publishable key in `src/app/auth/auth.js` and the Google redirect all keep working. You must be owner of both organisations from the same login, and no overdue invoice can exist.
- After the transfer: replace any access tokens scoped to the old org (the `SUPABASE_ACCESS_TOKEN` GitHub secret), and check the Supabase connector still sees the project.
- Risk: low if done on a quiet day. **Never change `PIN_PEPPER`.** A transfer does not touch secrets.

### Cloudflare
- Cloudflare does not move a zone between accounts. The Ltd's new account adds `vault-it.co` as a zone, you copy the records, then switch the nameservers. Email Routing records, Worker custom domains and Turnstile widgets are not copied and must be remade.
- Safest order: new account, add zone (pending), recreate records and Email Routing, deploy the Worker there, make a new Turnstile widget (new site key and secret, so `index.html` and `TURNSTILE_SECRET` change together), then switch nameservers at the registrar.
- Risk: a short sign-in and mail gap if Turnstile keys and records are not matched first. Do it in a planned window, with `hello@` mail checked both ways.

### Domain at Wix
- Change the registrant to Vault-It Ltd. ICANN style rules lock the domain for 60 days after a registrant change (Cloudflare's FAQ states it, and notes the lock can be declined at approval). A transfer to Cloudflare Registrar needs the zone Active on that account.
- Risk: losing the domain by letting it lapse or a wrong contact. Pete should keep the registrant e-mail verified.

### Stripe
- Stripe ties an account to one legal entity. Pete may be able to update this account to a limited company in settings (some write-ups say so, others say a new account is needed). I could not read Stripe's own page, so **ask Stripe support, quoting company 17616791, before doing anything**.
- If a new account is needed: Stripe copies customers and cards, subscriptions are recreated at the same price and date, then the app's `stripe-config.js` links, `STRIPE_WEBHOOK_SECRET` and the Payment Links change. Prices must match the sign-up page (`tests/test_signup_page.js`).
- The privacy notice and checkout receipts need the Ltd's name.

### E-mail, GitHub, Anthropic, Google, Meshy
Each is a new account in the Ltd's name plus a new key in Supabase secrets, then the old key removed. Order matters only for e-mail (`docs/LETTERMINT.md` has the switch order and rollback).

## 3. EU and UK data residency (what each vendor does today)

Sources are vendor pages read on 6 Dec 2026 unless marked.

| Service | Personal or finance data | EU or UK option | Outside UK or EU | Privacy notice today |
| --- | --- | --- | --- | --- |
| Supabase | User figures, profile, files, PIN hash, security logs: **Frankfurt**. The region cannot be changed later, only by migrating to a new project. London is also offered | Frankfurt now. London (`eu-west-2`) if "UK" is wanted | Supplier is Supabase Pte. Ltd. (Singapore) with a US sister company (third-party summary). Edge functions run near the caller unless pinned | Says EU Frankfurt, functions "may run outside the EU". True. Pin to fix it |
| Cloudflare | IP address, DNS, bot check | EU-only processing is the **Enterprise** Data Localisation Suite. Not on Free | Primarily US and EEA, global access (Cloudflare privacy policy) | Names Cloudflare. OK |
| Stripe | Card details, e-mail, payment records | No EU-only option found | Stripe stores in many regions, uses SCCs. Page did not load fully, **unconfirmed detail** | Names Stripe. OK |
| Resend | Address and message content | None for storage. **US storage**, EU region only for sending | US. SCCs, UK addendum, EU-US DPF (DPA read) | Names Resend, "some in the US". OK |
| Lettermint | Address and message content | **EU only** (Netherlands and Germany, own infrastructure, Dutch company), vendor statement | None stated | Switch via `VI_MAIL_PROVIDER` |
| Anthropic | Feedback text, help questions, screenshots | **None**: inference global or US, storage US. Contract is with Anthropic Ireland | US, SCCs with UK addendum | Names Anthropic, says may keep it under its own terms. OK |
| Google | Sign-in profile, logos requests | None | Global | Named. OK |
| GitHub | Code only | n/a | US | Named for the old Pages address. After the Ltd move, GitHub holds no user data |

What the privacy notice must say after the move:
1. **Controller**: it still says "PT Live Design, A57, 11 St Mary's Street, Lincoln". It must become Vault-It Ltd (company 17616791, registered office from Companies House) once the Ltd runs the service. This is also a UK GDPR duty: the controller is whoever decides the purposes, so the change must happen **on the day** the Ltd takes over.
2. **ICO fee**: the Ltd needs its own registration. Queue item 29 Nov covers it.
3. **Processors**: Resend becomes Lettermint if switched (`VI_MAIL_PROVIDER`; `tests/test_beta_client.js` checks the notice names the provider in use and not the other). Say "EU" only for what is true.
4. **A new DPA** with each vendor under the Ltd as customer (Supabase, Stripe, Cloudflare, Lettermint, Anthropic).

## 4. Alternatives and upgrades

### Supabase (stay, upgrade, or leave)
| Option | Cost | Migration effort | Risk | EU or UK |
| --- | --- | --- | --- | --- |
| **Stay on Supabase, move to Pro** | Pro about $25 a month plus compute. Daily backups 7 days. PITR add-on about $100 a month for 7 days | None: project transfer | Lowest | Frankfurt |
| Same plus London region | Same | New project, `pg_dump`, auth users and storage copy, new keys, every device re-signs in | Medium | UK |
| Self-host Supabase on Hetzner (Germany) | Server about €6 a month plus your time | Medium. You run backups, patches, uptime. No managed PITR | High for a one-founder team | Germany, German company |
| Nhost (Sweden) | Free, then from $25 a month | High: GraphQL, not `supabase-js`, so rewrite sync, auth and PIN code | High | EU company |
| Neon or Scaleway or Aiven (database only) | Neon about $77 to $91 a month always-on; Scaleway about €28 to €41; Aiven about $75 to $115 | Highest: you must replace auth, storage and the API | High | Neon US owned. Scaleway and Aiven EU companies |

**Recommendation: stay on Supabase, move the project to a Vault-It Ltd Pro org, pin functions to Frankfurt.** The code is built on Supabase (sync, RLS, PIN, edge functions, migrations), so a swap costs weeks and risks every user's saved data. The residency gap is the supplier's entity, not the data location, and that is a disclosure, not a blocker for a UK beta. Revisit at the Series A or when a customer demands an EU-company contract.

### E-mail
| Option | Cost | Data | Notes |
| --- | --- | --- | --- |
| **Lettermint** | Free 300 a month, from €10 for 10,000 (third-party table, **unconfirmed**) | EU, Dutch company, ISO 27001 (vendor) | Already built behind a switch |
| Scaleway TEM | 300 free, then €0.25 per 1,000 | France, own cloud | Smaller feature set |
| Brevo or Mailjet | Free tiers (Brevo 300 a day, Mailjet 6,000 a month) | EU on OVH or Google Cloud | Bigger marketing suites |
| Resend (now) | Free 3,000 a month, 100 a day cap. $20 for 50,000 | US storage | Best developer experience, wrong residency story |

**Recommendation: Lettermint**, as the owner already decided on 29 Nov. At 100 users Lettermint's free 300 a month is too small, so budget about €10 a month from day one.

### Other vendors
- **Anthropic**: no EU choice exists on the first-party API. Option: Anthropic models through Amazon Bedrock in an EU region (Ireland or Stockholm), which gives EU processing but is a second vendor and a rewrite of three functions. Not urgent: only feedback text, help questions and uploaded screenshots go there, never saved figures, and the notice says so. **Recommendation: keep, and keep the wording.**
- **Cloudflare**: stay on Free. EU-only processing needs Enterprise.
- **Stripe**: no alternative worth the move.

### Upgrades inside current vendors
1. Supabase Pro: backups (7 days), no auto pause, email rate limits better, a custom auth domain add-on so Google's screen shows vault-it.co instead of the supabase.co address.
2. Supabase PITR once paid users exist (a data-loss window of two minutes).
3. Pin edge functions to Frankfurt (`x-region` header or client `region` option).
4. Set `RATE_*` and Turnstile secrets as in `supabase/functions/README.md`.

## 5. Ordered plan (all steps wait for the owner's yes)

1. **Decide the account email** that will own every Ltd account (a Ltd address such as `pete@vault-it.co`, not Gmail; open item since 2 Dec).
2. **Supabase**: create Vault-It Ltd org on Pro, take a manual `db dump` backup first, transfer project, update the GitHub token, confirm the app signs in and syncs.
3. **Pin edge functions to Frankfurt** and update the notice wording ("run in the EU").
4. **Stripe**: ask Stripe support about converting the account. Then do it (or open a new one), with a test charge in test mode first. Do this when the bank account is ready.
5. **Lettermint**: Ltd account, DNS, deploy, switch (`docs/LETTERMINT.md`). Close Resend a week later.
6. **GitHub org** and repo transfer, reconnect Workers Builds and Actions secrets.
7. **Cloudflare** new account and the planned cutover (zone, Turnstile, Email Routing), only after steps 2 to 6 are stable.
8. **Domain**: registrant to the Ltd at Wix, then optional transfer to Cloudflare Registrar after the lock.
9. **Google, Anthropic, Meshy**: new Ltd accounts and keys.
10. **Privacy notice, terms and footers** name Vault-It Ltd, the ICO number and the real processors. Release through the normal path.
11. **Close**: Kit, any unused Sentry or PostHog, old Resend, old keys.

## 6. Questions for the owner

1. What e-mail will own the Ltd's accounts, and do you want vault-it.co mail on Google Workspace?
2. Do you want to pay for **Supabase Pro** now (backups matter even before paid users)?
3. Stripe: convert the existing account or open a new one? Is the Ltd's bank account open yet?
4. GitHub organisation name, and Free or paid?
5. Do you accept that **Anthropic has no EU option** and keep the AI features on?
6. Do you accept Cloudflare's global edge processing (Free), noting it is already in the notice?
7. Is **Sentry**, **PostHog**, **Meshy** or **Ahrefs** in use? Who pays for each?
8. Who owns the Resend, Anthropic Console and Meshy accounts today, and what email were they opened with? (Not visible to me.)
9. Do you want the registrar moved from Wix to Cloudflare?
10. Anything else on your list that I cannot see from the repo: Xero, bank, insurance, domain for `vaultit.co` (no hyphen), social accounts?

## 7. Not confirmed

- Stripe's own current page on entity change and data location (page would not load).
- Lettermint's pricing and DPA (pages timed out; figures are from a comparison page and the vendor's compare page).
- Who owns Resend, Anthropic Console and Meshy accounts and which plans they are on.
- Whether Sentry, PostHog and Ahrefs are used for anything the product depends on.
- Whether Supabase edge functions are currently pinned (the repo does not pin them).
- Whether the domain registrant at Wix is Pete or PT Live Design.
