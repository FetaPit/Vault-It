# Moving ptlive.design to Cloudflare without breaking email — runbook (draft, 27 Nov 2026)

Goal: the `vault-it` Worker also serves **ptlive.design**: a branded placeholder home page, `ptlive.design/chrisbowsercopy` (Chris Bowser's card) and `ptlive.design/digital-business-card` (the virtual business card form). Same pattern as vault-it.co, see `docs/CUTOVER.md`.

## Facts (from the owner's screenshots and Gmail, 27 Nov 2026)
- `ptlive.design` is registered at **Squarespace Domains** (Google Domains moved there). Sign in at `account.squarespace.com` with the Google account that held it. Status Active, renews 7 May 2027, **no website**, parked "under construction" page.
- Registrant/WHOIS contact is `ptlived@gmail.com`. Squarespace sent two "Verify your Squarespace domain contact" emails: confirm they are completed (an unverified contact can get a domain suspended).
- Email is **Google Workspace** (Admin console shows PT Live Design, one user). Its mail records live in the domain's DNS at Squarespace today. **They must exist, unchanged, in Cloudflare before the nameservers move.**

## Rules
- Never change the nameservers before every existing record is in Cloudflare and compared line by line.
- Nothing here deploys the site. The Worker only starts serving ptlive.design after a release from the laptop (CLAUDE.md).
- Changing nameservers, DNS or Workers routes needs the owner's explicit yes, step by step.

## Steps (where to run each)
1. **Browser, Squarespace** (`account.squarespace.com` > Domains > ptlive.design > DNS settings): screenshot the full records list (MX, TXT for SPF and Google site verification, DKIM `google._domainkey`, any CNAMEs) and the nameserver list. Do not change anything. Also complete the two contact verification emails.
2. **Claude (cloud, Cloudflare connector) or browser, Cloudflare dashboard**: add the site `ptlive.design` (Free plan). Cloudflare scans and imports the records it finds. Compare them with step 1: every MX/TXT/CNAME from Squarespace must be present with the same value. Add any that are missing by hand. Google Workspace needs its MX set, the SPF TXT (`v=spf1 include:_spf.google.com ~all` or the one already there), the DKIM TXT and the verification TXT.
3. **Owner yes**, then **browser, Squarespace Domains > ptlive.design > DNS settings > Nameservers**: switch to the two Cloudflare nameservers Cloudflare shows. Propagation can take minutes to hours.
4. **Check mail both ways** while it propagates: send from `pete@ptlive.design` to an outside address and back; Admin console > Domains shows the domain verified. If mail breaks, switch the nameservers back at Squarespace (same screen) and compare records again.
5. **Cloudflare**: zone Active, Always Use HTTPS on, add DMARC TXT `v=DMARC1; p=none;` if the domain has none.
6. **Repo** (`wrangler.jsonc`, `worker/index.mjs`, `tools/build_site.js`): add `ptlive.design` (and `www`) as custom-domain routes and a `ptlive` host kind serving `dist/ptlive`. Tests first. Release from the laptop.
7. After release: check `https://ptlive.design/`, `/chrisbowsercopy`, `/digital-business-card`, `/version.json`, and email again.

## Open
- Screenshot of the Squarespace DNS records (step 1) and the owner's yes for step 3.
- Where the form's emailed submissions go (assumed `pete@ptlive.design`).

## What is built (27 Nov 2026, branch `v09x/ptlive-site`, nothing deployed)
- **Worker** (`worker/index.mjs`): host kind `ptlive` (ptlive.design; `www.ptlive.design` redirects to the bare domain, plain http redirects to https), same security headers and raw-path allowlist as the other hosts, serves `dist/ptlive`. Previews (workers.dev, localhost) serve `/chrisbowsercopy`, `/digital-business-card` at the root and the home under `/ptlive/`.
- **Build** (`tools/build_site.js`): `dist/ptlive` = placeholder home (`site/ptlive/index.html`), the form slot (`site/ptlive/digital-business-card.html`) and Chris's card.
- **Chris's card at `/chrisbowsercopy`**: one source, `site/chrisbowser/index.html`. The ptlive page is derived at build time (`ptliveCard`): asset paths become `/chrisbowsercopy/...`, the printed address and the QR say `https://ptlive.design/chrisbowsercopy`, "Get yours" goes to `https://ptlive.design/digital-business-card`. `vault-it.co/chrisbowser` is unchanged. The QR path is `site/chrisbowser/qr-ptlive.path`, made by `python3 tools/make_card_qr.py <url> <out>` (needs `pip install qrcode opencv-python-headless`; it refuses to write unless OpenCV decodes it back to the address). The tests decode it again.
- **Tests**: `test_worker_routes`, `test_ptlive_worker`, `test_ptlive_site`, `test_chris_card_ptlive` (the whole card suite against the ptlive build), `test_chris_card` (vault-it.co, with a QR decode check added), `test_site` (updated file lists).
- **Routes are not active in `wrangler.jsonc`**: they are there as a comment. A custom domain on a zone that is not Active on Cloudflare makes `wrangler deploy` fail, and that would block every vault-it.co release.

## What is left
1. Owner: the runbook above (records first, then nameservers). Then un-comment the two `ptlive.design` routes in `wrangler.jsonc`, and release from the laptop. Check `https://ptlive.design/chrisbowsercopy`, scan the QR on the back.
2. `/digital-business-card` is a holding page. When `v09x/vcard-form` is merged, replace `site/ptlive/digital-business-card.html` with the form page (the file has a SLOT comment) and add any extra files to the `ptlive` list in `tools/build_site.js`. The form's backend is not part of this branch.
3. Placeholder home: replace `site/ptlive/index.html` when the real site is designed. Contact is `pete@ptlive.design`. Print the card's new QR only after the domain is live.
