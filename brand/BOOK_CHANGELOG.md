# Brand book changelog

## 11 December 2026 (branch `brand/book-refresh-dec`)

Owner, 11 Dec 2026: "Ensure brand book is up to date", ahead of the Virtual HQ whitepaper. Checked against `origin/release/pioneer-v2` (code, decks) on 11 Dec.

Base: `brand-rollout` lagged the book. The 30 Nov update (be03208f) and the 8 Dec update (0987b34f, branch `v098/brand-book-dec`) were never merged into it, so this branch starts from the `v098/brand-book-dec` versions of `brand/vault-it-brand-book.html`, `brand/vault-it-brand-handover.md` and `brand/vault-it-tokens.css` (the two histories are unrelated, so they were copied, not merged), then adds the changes below.

### Changed
- **Daylight ground** (book CSS, colour table, contrast pairs, Daylight social export): Paper #F1F5F4, panel #F8FBFA, panel2 #E8EFEE, slate #DEE7E6, line #C3D3D1, line2 #A2BBB8, track #D2DEDC, pill background #FBF7E8, library #EAF0EF, lock line #B1C4C5, dots #BCCBCA. The book still had the first sand ground (#D3CCB4). Source: `src/app/shell/tokens.css`, v0.96 (b9c5dc4c).
- **3D in Daylight**: removed "3D stays Night" from the book (lede, rules, the joint note, the side-by-side demo and the social export) and from the handover (Daylight section, 6.9). The side-by-side Daylight demo and the Daylight social export now draw the engine's light palette, with the grid set to #0B5F5B at .36 to match the app. Source: `src/hb3d/house_gl.js`, `shell/daylight.css`, `assets/cash-metals-3d.js`.
- **Level pills**: 11.5px, +0.04em (0 on a phone), weight 300. The book said 13px, +0.06em. Source: `src/app/house/levels-mortgage.css`.
- **Wordmark in Daylight**: -It and the brick use deep teal #005652 (`shell/wordmark.css`). Night is teal.
- **Company name**: new line in the What changed block and a note under the footer demo. Decks and older pitch pages print "Vault-It Ltd, company number 17616791, incorporated 3 December 2026". The book's own footer now reads "Vault-It Ltd (company number 17616791)".
- New "What changed (11 Dec 2026)" block at the top of the book; handover has a pointer at the top.

### Checked and already right (no change)
Chakra Petch for headlines, titles, nav, buttons; Chakra Petch Figures at 18px and up; Syne for the wordmark only; Night as the default (`theme-density.js`, 30 Nov); no glow on KPI figures (`cyberpunk-v2.css`, `daylight.css`); 44px hit areas (`overview-late.css` and others); 10.5px floor (`tools/type_floor.js`, `--vi-fs-1`); pack lock icon (`vi-lock`); Daylight 3D values #0B5F5B, #C5D5CD, #E8D4A0, #F3D69C, #8A6414, sky #F7E4B8, readout #185550 with #F8FBFA ink; deck tagline fills red #C8202A, your teal, home gold; "Not regulated by the FCA. Not financial advice." kept; no new outside hosts (the Google Fonts link for Syne, DM Sans and Share Tech Mono was already in the book).

### Could NOT verify, or left out
- **Vault-It Ltd in the app, sign-up page and legal pages**: on release they still say PT Live Design (`shell/footer.html`, `shell/legal.js`, `landing.html`, `site/sign-up/*`). The Ltd wording exists only on the unmerged `v098/play-release`. The book says so. Update the note when that ships.
- **Android and Google Play assets**: maskable icons (`img/icons/maskable-192.png`, `-512.png`), `docs/play/` and `android/` exist only on unmerged branches (`v098/play-prep`, `v098/play-wrapper`, `v098/play-release`). Not in `brand-rollout` or release, so not in the book.
- **Icons**: the tab icons and pack icon list were not re-audited against the app; the book's 8 Dec statements on Budget and cash flow category icons were not re-read in code.
- **House Builder phone head, plan check screen, tiles and corners** (8 Dec block): carried over from the 8 Dec update, not re-read in code this time.
- **Daylight demo palette**: the live demo uses the engine's light palette with the grid colour aligned to the app. It is close to the app's golden hour stage, not identical (the app's sky and sun are drawn in CSS and shaders).
- Pro features line (Broker pack to Weekly Collectible) is as the queue and release log say; not tested in a browser.
