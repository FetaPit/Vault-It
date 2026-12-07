# Vault-It Trust Center

The forward-facing Trust Center for `trust.vaultit.co`, plus the PDF for the investor data room.
Status: **DRAFT for Pete's approval (6 Dec 2026).** Built `noindex`, nothing is live, nothing is uploaded.

## What is here

| Path | What |
| --- | --- |
| `build.js` | Builds the two pages (Trust Center, Suppliers) into `dist/`. All copy lives in this file. `--live` or an `APPROVED` file switches off `noindex` and "Draft". |
| `pdf.js` | Prints the same copy to the data-room PDF. |
| `shots.js` | Element shots at 390 and 1100 px, Night and Daylight, and a sideways-scroll check. |
| `data-room/09-trust-center_v1_2026-12-06_DRAFT.pdf` | The data-room copy. Named to the layout in `docs/marketing/DATA_ROOM_LAYOUT.md` (folder `09 Security and trust`). |
| `CLAIMS.md` | Every claim on the page, the evidence behind it, and what only Pete can confirm. |
| `integration/trust-host.patch` | The Worker, build and test changes that put it on `trust.vaultit.co`. Applies cleanly to `release/pioneer-v2`. |
| `fonts/` | Chakra Petch 700 (OFL), self-hosted. |

```
node trust-center/build.js && node trust-center/pdf.js     # rebuild pages and PDF
node trust-center/shots.js                                 # screenshots into out/
```

## House rules the copy keeps

British English, no em dashes. Never "secure", "compliant" or "certified" except the one allowed sentence, "We are building towards ISO 27001. We are not certified." No badges, logos, prices, dates or numbers that are not in the privacy notice or the code. Not regulated by the FCA. Not financial advice. Where the privacy notice and the page differ, the notice wins; `tests/test_trust_center.js` (in the patch) checks that the dates and supplier names match the notice.

## Go-live steps (all need Pete's yes)

1. **Approve the wording.** Read `CLAIMS.md`, settle the open decisions at the bottom, and tell me what to change.
2. **Apply to the release code.** Copy `trust-center/` onto the branch, then `git apply trust-center/integration/trust-host.patch`. It adds the `trust.vaultit.co` host to the Worker, `vault-it.co/trust` as a 301 to it, `/trust/` on preview links, the Cloudflare custom domain in `wrangler.jsonc`, and three tests. The patch is made against `release/pioneer-v2`; `Pioneer_v3` has diverged and needs a hand-merge.
3. **Preview first.** Push to a working branch and read the Cloudflare preview at `<preview>.workers.dev/trust/`. It is `noindex` there.
4. **Approve in code.** Commit an empty `trust-center/APPROVED` file. That makes the build indexable, publishes a sitemap and changes the PDF header to "Final". Reverting that commit hides it again.
5. **Release the normal way** (`/release`: green CI on the exact commit, phone sign-off, backup branch, Pete moves `release/pioneer-v2`). **Before this step, the `vaultit.co` zone must be on the same Cloudflare account as the `vault-it` Worker.** The custom-domain line in `wrangler.jsonc` makes Cloudflare create the DNS record on deploy, and if the zone is not in the account the deploy will fail for every site. I have not checked this (you declined the Cloudflare lookup). Note that `vaultit.co` is a different domain from `vault-it.co`; the Worker, the privacy notice and the CSP all name `vault-it.co`, and the brand rules say the name is written with a hyphen.
6. **Check live:** `https://trust.vaultit.co/`, `/subprocessors`, `/.well-known/security.txt`, and that `https://vault-it.co/trust` redirects.
7. **Data room.** Re-run `node trust-center/pdf.js --live` after step 4 and upload the PDF to `09 Security and trust`. Pete shares the room, not an agent.

## Data-room table row (replace the 2.9 rows in `docs/marketing/DATA_ROOM_LAYOUT.md` when approved)

| Document | Status |
|---|---|
| Trust Center, PDF (and live page at trust.vaultit.co) | DRAFT until approved, then READY |
| Security wording: "Scanned with an independent security platform; building towards ISO 27001; not certified." | READY |
| Penetration test report | MISSING: none exists; the page says so |
| HexaTown ISO 27001 proposal copy | MISSING |
