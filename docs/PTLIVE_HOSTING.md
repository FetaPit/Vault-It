# PT Live Design pages on ptlive.design (owner, 27 Nov 2026)

Two pages, both plain static files:

| Page | Address | Source | Export folder |
|---|---|---|---|
| Chris Bowser's card | `cbcopy.ptlive.design` | `site/chrisbowser/` | `cbcopy.ptlive.design/` |
| Virtual business card enquiry form | `ptlive.design/digital-business-card` | `site/digital-business-card/` | `ptlive.design/digital-business-card/` |

`node tools/export_ptlive.js` writes both (and the two zips) to `dist/ptlive-export/`. The card's QR code encodes `https://cbcopy.ptlive.design` (version 3, error correction Q, cut out around the angled quill).

## Hosting the card: three ways, pick one
1. **Wherever ptlive.design already lives** (easiest): add the subdomain `chrisbowsercopy` in that host and upload the contents of the card export (`index.html` and the `chrisbowser/` folder at the root of the subdomain).
2. **The Vault-It Worker** (already built, `worker/index.mjs`, host `cbcopy.ptlive.design`, tests in `tests/test_worker_routes.mjs`): needs the `ptlive.design` zone on the same Cloudflare account, then one line in `wrangler.jsonc` routes: `{ "pattern": "cbcopy.ptlive.design", "custom_domain": true }`. Not added yet on purpose: a route for a zone that is not on the account fails the whole production deploy.
3. **Cloudflare Pages / any static host** with the subdomain's DNS CNAME pointed at it.

## The enquiry function (needs the owner's yes before any deploy)
`supabase functions deploy vcard-enquiry --no-verify-jwt --project-ref legpubblzgknxdtvsant`; secrets `RESEND_API_KEY` (probably set already for `send-auth-email`), `VCARD_TO` (default pete@ptlive.design), `VCARD_FROM` (default `PT Live Design <hello@vault-it.co>`, a Resend-verified domain). CORS allows any origin, so the form works on ptlive.design.

## After it is live
Open the card on a phone, scan its own QR with another phone, press Get yours, send a test enquiry. Then (optional) make `vault-it.co/chrisbowser` redirect to the new address.
