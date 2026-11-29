# White-labelling engine for B2B licensing: plan

Owner, 29 Nov 2026, after the staging plan: "As well as Whitelabelling Engine for b"B Licencing". Queue line: "White-labelling engine for B2B licensing" in `docs/QUEUE.md`.

The aim is to give a partner (a lender, building society, broker or employer) its own branded copy of Vault-It. That means one codebase and one release, with a small settings file per partner, never a fork. This is the "Partner Edition" in `docs/plans/INVESTOR_ROADMAP.md`. The price ideas there and in `docs/research/B2B_ROUTE_TO_MARKET_QUESTIONNAIRE.md` are the owner's figures, marked as such, and are not repeated or changed here.

## How it works

1. **One tenant file per partner**, for example `tenants/acme.json`, kept in the repo with no secrets. It holds:
   - **Identity:** product name, short name, logo files, favicon and app icon, support email, legal entity name.
   - **Look:** the brand colour tokens (the `--teal`, `--gold`, `--em` family and the Daylight `--nwc-*` set), a font choice from an approved list, and Night or Daylight as the default.
   - **Wording:** a small set of replaceable strings (tagline, welcome lines, help text that names the product). Everything else stays the core copy.
   - **Features:** which tabs and tools show, whether prices, plans, Pro locks and the paywall show (most partners pay per user, so their users see no Stripe at all), house types, the model library sets, and the community or crypto features on or off.
   - **Where:** the partner's domain or subdomain, and the Supabase project or tenant id it uses.
2. **The build makes one copy per tenant.** `tools/build_site.js` already builds the app and the landing page. With staging step 2 (settings put in at build time, `docs/STAGING.md`), it also takes `--tenant acme` and writes `dist/acme/`. Vault-It itself becomes just the default tenant, so every partner gets every fix in the same release.
3. **The Worker serves each partner on its own domain.** `worker/index.mjs` already routes app.vault-it.co and vault-it.co, and it learns one more route per tenant. Each partner's copy has its own storage space in the browser, so data never mixes between brands on a device.
4. **Each partner's data is kept apart.** There are two options, and the choice is the owner's (below):
   - **A. A Supabase project per partner.** This gives the strongest separation, and a partner can be deleted cleanly. It costs more and means more to run.
   - **B. One project with a tenant id on every row.** Row-level security checks both the user and the tenant, and the storage folders become tenant/account/... (the same pattern as migration 021). It is cheaper but needs careful tests.
5. **Partner admin view (later).** The partner sees counts only by default: sign-ups, active users and how far people have got. It never sees a person's figures unless that person shares them (questionnaire H4 and H6).

## Rules that stay true for every tenant

- **"Not regulated by the FCA. Not financial advice."** This must be true for whoever shows it. A regulated partner may need its own wording in addition (questionnaire G10). The tenant file can add lines but never remove this one, and a test checks every tenant build for it.
- **The privacy notice names exactly the hosts that tenant's build uses.** `test_beta_client` runs on every tenant.
- **No invented figures, testimonials or reference prices** in partner copy. Prices show only if the tenant sells through Stripe links that match.
- British English, no em dashes, the type floor, reduced motion and no sideways scroll all apply to every tenant build.

## Build steps, in order

1. **Staging steps 1 and 2 first** (`docs/STAGING.md`). The white-label engine reuses settings put in at build time.
2. **Pull the brand out of the code:**
   - Move the product name into one token. About 100 hard-coded "Vault-It" strings in `src/app/*.js` alone, plus CSS and HTML.
   - Move the logo, icons and colour tokens into the tenant file.
   - Shoot all 4 screenshot sizes (Night and Daylight, 390 and 1100) to show Vault-It is pixel-identical afterwards.
3. **Tenant file and build:** the `tenants/` schema, `build_site.js --tenant`, and a made-up demo tenant ("Example Building Society") for screenshots and tests.
4. **Feature switches** from the tenant file: hide prices and the paywall, tabs, and the model sets.
5. **Data separation** (option A or B), with cross-tenant isolation tests like the 021 checks.
6. **Worker routes and domains** per tenant, plus the Cloudflare Access gate for partner staging.
7. **The partner pack:** a data processing agreement template and security answers, from the Cyber Essentials and trust centre plan (questionnaire H10 and G14).
8. **Partner admin view**, when a pilot needs it.

## Questions for the owner (from the B2B questionnaire)

- **H3:** what must change per partner? The default plan is name, logo, colours, wording, house types, products shown and domain.
- **H5:** how do partner customers get in: a link, a code, single sign-on, or an invite from an adviser?
- **H14:** which consumer features are hidden in a partner build: prices, Pro locks, community, crypto?
- **Data option A or B** (above). My suggestion: A for the first paid pilot, because it is simpler to promise and to audit, and B later if there are many small partners.
- **G16:** who owns the IP in partner-specific features and in the data? This is a contract question for a specialist.
- **G10:** extra wording if a regulated firm shows the app.

Nothing here changes the live app, Supabase, Stripe or Cloudflare until the owner says yes to each step.
