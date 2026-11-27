# Vault-It brand: quick reference (read this before drawing anything Vault-It)

**Source of truth, in this order. Never invent, never retype from memory.**
1. `brand/vault-it-brand-book.html`: the interactive brand book (227 KB; open it in a browser, or `grep -n` it, never Read it whole).
2. `brand/vault-it-brand-handover.md`: the rules (section 3 ground rules, Phase 8 logo, wordmark, tagline). List sections: `grep -n '^#' brand/vault-it-brand-handover.md`.
3. `brand/vault-it-tokens.css` (colours, fonts, radii, glows), `brand/vault-it-components.css`, `brand/vault-it-tagline-neon.css`, `brand/vault-it-logo-mark-*.svg`, `brand/fonts/`.
4. Working example: `landing.html` (`.wm` wordmark, `.btn`, `.lbl`, `.stage3d`, hero markup) and `site/brand-hero.js` (the 3D house).

**Copy, do not retype.** Pull tokens and the neon CSS from `brand/` at build time (see the `/*VI_TOKENS*/` and `/*VI_NEON*/` in `tools/build_site.js`).

## The short version
| Thing | Rule |
|---|---|
| Wordmark | Syne 800. `Vault` in the text colour, a brick (`.3em x .17em`, radius 2px, `translateY(-.06em)`), `It` in teal. Markup: `Vault<i class="dot"></i><b>It</b>`. Never plain text "VAULT-IT". |
| Tagline | "Get out of the red and into your home." `red` and `home` use `.vi-neon` from `brand/vault-it-tagline-neon.css` (`data-t` attribute). Pitch deck uses fills instead. |
| Fonts | Chakra Petch 600 to 700 for headlines, titles, nav, buttons. Chakra Petch Figures for figures 18px and up. Syne only for the wordmark. DM Sans body. Share Tech Mono labels and figures under 18px. No other fonts. |
| Colour | Night is default: `--teal #44C0B9`, `--gold #E8C56A`, bg `#080808`. Daylight via `data-theme="light"`. Tokens only, no hex typed by hand. |
| Button | `.btn .btn-primary`: Chakra Petch 700 13px, uppercase, `.14em` tracking, radius 10px, teal gradient `--btn1` to `--btn2`, `--bshadow`, min height 48px. |
| Label | `.lbl`: Share Tech Mono 13px, `.22em`, uppercase, `--faint`. Landing text: "Private beta · 30 days free · Built in the UK". |
| 3D stage | `.stage3d`: `--line2` border, `--r-card` 18px, `--stage-bg`, `--glow`, scanlines `--scan`. Engine: `window.ViBrand.makeStage`. |
| Words | British English, sentence case, **no em dashes**. Keep "Not regulated by the FCA. Not financial advice." visible. No invented testimonials, scarcity, prices or claims. |
| Behaviour | Respect `prefers-reduced-motion`. Never scroll sideways. Tap targets 44px or more. No new outside hosts: fonts self-hosted. |

## Different brand on the same site
PT Live Design (ptlive.design) has its own look: black, teal `#006780` family, Oxanium thin and sharp (`docs/PTLIVE_CUTOVER.md`). Keep the two apart: PT chrome variables are `--pt-*`; the Vault-It tile is scoped to `#vi-tile` and uses only Vault-It tokens and fonts.

## Before you hand back a Vault-It screen
Compare against the brand book side by side at 390 and 1100 px, Night and Daylight. If you cannot find the rule in the sources above, ask the owner. Do not make one up.
