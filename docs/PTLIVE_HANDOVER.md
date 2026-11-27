# PT Live Design site: handover (27 Nov 2026)

From: session "Vault-It · Build: PT Live Design site on Cloudflare" (branch `v09x/ptlive-site`, head `1de73a6`). To: the Chris Bowser card session (`v09x/friend-card`) and anyone releasing.

## State
- **Domain:** `ptlive.design` is Active on Cloudflare (nameservers moved from Squarespace; registrar stays there). Google Workspace mail records kept; send and receive worked. It is **not** Wix, Framer or Squarespace hosting any more: the form session can host on the same Worker.
- **Hosting:** one Worker serves it (`worker/index.mjs`, site folder `dist/ptlive`, built by `tools/build_site.js`).
  - `/` PT Live Design home: Oxanium type, logo draws as a schematic then fills solid (white P, teal T), Vault-It preview tile (same `site/brand-hero.js` engine as vault-it.co, Vault-It brand tokens injected from `brand/`, "Join the Vault-It beta" to https://vault-it.co/, "Published by PT Live Design" under it).
  - `/chrisbowsercopy`: Chris's card, **derived at build time from the single source `site/chrisbowser/index.html`** (`ptliveCard()`): assets under `/chrisbowsercopy/`, printed address and QR say `https://ptlive.design/chrisbowsercopy` (QR from `tools/make_card_qr.py`, decode-checked), "Get yours" goes to `/digital-business-card`. `vault-it.co/chrisbowser` is unchanged. Edit the card only in `site/chrisbowser/`; both addresses follow.
  - `/digital-business-card`: holding page with a `SLOT` comment; the enquiry form (`v09x/vcard-form`) replaces `site/ptlive/digital-business-card.html`.
  - `www.ptlive.design` redirects to the bare domain.
- **Brand:** `docs/BRAND_QUICKREF.md` (new). Vault-It look comes only from `brand/`; PT Live Design's own look is Oxanium, black and teal `#006780`, CSS vars `--pt-*`.
- **Tests:** `test_ptlive_site`, `test_chris_card_ptlive`, `test_ptlive_worker`, `test_worker_routes`, `test_site`, `test_chris_card` (PTLIVE switch). Passed locally; rollout-qc PASS on each commit. CI on the final commit not yet read.

## Not done (needs the owner)
1. **Routes:** the two `ptlive.design` custom-domain routes in `wrangler.jsonc` are commented out on purpose. Un-comment (plus the comma on the previous line) only after the owner's yes and green CI on that exact commit.
2. **Release from the laptop** (`/release`, Git Bash, `~/Projects/Vault-It`). Merge `v09x/ptlive-site` and any final `v09x/friend-card` changes first, one at a time.
3. After release: check `/`, `/chrisbowsercopy`, `/digital-business-card`, scan the QR; look at the home page on an iPhone (the dash animation is untested in Safari).
4. Later: replace the form slot when `v09x/vcard-form` merges; optional DMARC TXT; the schematic's aria-label still says "white outline".

## Not touched
No DNS, Supabase, secrets or release by this session. `release/pioneer-v2` untouched.
