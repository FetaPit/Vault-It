# v0.96 round 2: build plan, items 31 to 70 (Pedro, 1 Dec 2026)

Read-only plan. Source read: `origin/v09x/catchup-merges` (3d92dcd0), `CLAUDE.md`, `brand/ECD_BRIEF.md`. Colour numbers below were computed (WCAG contrast and CIEDE2000 scripts in the scratchpad `work/` folder), not eyeballed. Item 42 is dropped; items 1 to 30 and a to j stay with sessions A and B.

## 1. Who builds what

| Session | Model | Branch | Items (new) | Parts it owns |
|---|---|---|---|---|
| **A** House Builder / 3D engine | Opus | claude/phone-check-2 | **33** (verify only), **47 to 52** | `house/house.html` header block (lines 36 to 40), `house/levels.js` (level-aware title), `nw3d/engine.js` `orbit()` (lines 59 to 85) and `nw3d/nw3d.css:19` touch-action, plus everything it already owns |
| **B** Overview, cash flow and Budget | Sonnet | claude/overview-tidy | **31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 46** | `overview/overview.html` (Cash Flow card), `overview/overview.js`, `nw3d/app.js`, `nw3d/engine.js` (tree map section, lines 394 to 541, chip drawing only), `budget/budget.js`, `budget.css`, `budget-late.css`, `cashflow.css`, `shell/daylight.css` lines 134 to 135 (the `--cat-*` block), `tests/test_v096_daylight_pass.js` and `tests/test_bd_flags.js` colour constants |
| **C** Debt tab (new, Sonnet) | Sonnet | new, off the merged tip, e.g. `claude/debt-tidy` | **60 to 70**, then **58, 59** | `debt/debt.html`, `debt/debt.js`, `debt/cards-3d.js`, `debt/debt.css`, `shell/responsive.css` only if the `.cc-tile-actions` rule needs it, `shell/sprite.html` (line 80 `vi-crypto` rewritten in place; new `vi-flip` after `vi-fullscreen`), `help/help.js` (lines 57, 277, 297) |
| **D** (optional, Sonnet, only if the owner wants it parallel) | Sonnet | new, `claude/assets-history` | **53, 54, 55, 56, 57** | `house/tracker.js` (lines 418 to 500 only), `house/house-verbatim.css` (streak block, lines 35 to 44 only), `house/house.html` History card (lines 152 to 165 only), `assets/item-3d.js` (lines 193 to 260 and 355 to 372 only), `assets/inventory.css`, `shell/daylight.css` Wealth inventory block (lines 141 to 167 only), `assets/cash-metals-3d.js` |

If there is no D, C does 60 to 70 first, then 58 and 59, then 53 to 57 in that order, and parks 55 to 57 first if it runs long (item 4 rule).

Why this split: every item that touches `budget.js` is in B (35 is in `renderCashflow` line 696, 38 in `cfLegendHTML` line 678, 43 at line 482, 44 at the add row), so the Budget tab and the Overview Cash Flow card never have two editors. Colours 31, 32, 39, 40 are one token pair, so one owner. The Debt tab is files nobody else touches. The house tab heading (47 to 52) stays with A because it sits beside A's own pull-out and levels code.

### Shared files, owner, merge order

| File | Who may edit | Rule |
|---|---|---|
| `index.html` (build output) | everyone | Never hand-merge. On any conflict take either side, run `node tools/build_app.js`, commit. `engine.generated.html`: only A runs `node tools/build_hb3d.js`. |
| `shell/daylight.css` | B (lines 134 to 135, `--cat-*` and `--cat-*-tx`), D/C (Wealth inventory block, lines 141 to 167) | Separate hunks. Debt Daylight rules (67) go in `debt/debt.css` (it loads after `daylight.css`, manifest lines 160 then 310), never in `daylight.css`. House Daylight rules stay in `hb3d.css`. |
| `shell/sprite.html` | A (arrow, info, thin house-type icons, Laymora, if it chooses the sprite), C (line 80 and `vi-flip`) | New symbols on their own new lines, different anchors, so git merges them. |
| `nw3d/engine.js` | A: `orbit()` lines 59 to 85 only. B: net worth hero and tracker (items 17 to 25) and tree map chips (45, 46) | B must not touch `orbit()`. B's item 33 is a test, not an edit. |
| `item-3d.js` | A: touch handler lines 596 to 615 (items 1 to 2). C/D: environment lines 193 to 260 and 355 to 372 | Different hunks. |
| `--cat-*` tokens | B only | Nobody else adds budget colours. `CF_GROUPS` in `shell/state.js` is unchanged (it already reads the tokens). |
| `tests/test_v096_daylight_pass.js`, `test_bd_flags.js` | B | Only these two tests hold the old hex values. |

**Merge order: A, then B, then C (then D).** A first because B's 33 relies on A's `orbit()` change and A touches the most shared files. B second (its first batch 17 to 30 is waiting on the owner's go and should land before the 31 to 46 batch is stacked on it). C and D are independent; each rebases, re-runs `node tools/build_app.js` and its named tests before the QC gate.

## 2. Item specs

Common: widths 390 / 820 / 1100. Daylight background `#F1F5F4`, panel `#F8FBFA`. Night values are never edited. Type floor 10.5 px (use 11 px for new small text). Icons from the sprite at the 1.1 hairline (`--vi-sw`) unless stated. Touch targets 44 px on phone (24 px is the AA minimum; the app already uses 44).

### Budget colours, 31, 32, 39, 40, 41 (B)

One change, in `shell/daylight.css:134-135`, plus the two test constants. Everything that shows a group (Overview Cash Flow tile, Budget tiles, chips, flow chart, 3D blocks) already reads these tokens through `CF_GROUPS`, so 39 is satisfied by the token swap. Each Daylight fill passes 3:1 on all seven backgrounds the existing test uses (`#F1F5F4 #F8FBFA #FFFFFF` and the four sky stops `#FFF6DD #F6EFDD #E7EFEA #DCEAE6`). Text colours pass 4.5:1 on the same seven.

| Group | Night (unchanged) | Daylight now | **Daylight proposed fill** | **Proposed text (`-tx`)** | Contrast of fill on `#F1F5F4` |
|---|---|---|---|---|---|
| Committed essential `ce` | `#E5535F` coral | `#C8234A` | **`#CF5B6F`** | `#B8354B` | 3.55 |
| Variable essential `ve` | `#FFA38A` salmon | `#D0561A` | **`#C76820`** | `#9D531A` | 3.52 |
| Committed non-essential `cn` | `#F59E0B` amber | `#AA7300` | **`#A17C10`** | `#7F620D` | 3.53 |
| Variable non-essential `vn` | `#F5DC4A` yellow | `#858000` | **`#6E8B28`** | `#576E20` | 3.55 |
| Savings `sv` | `#3ECF8E` green | `#1A8C4D` | **`#33925D`** | `#297349` | 3.53 |
| Investments `iv` | `#3FB585` green 2 | `#0F8A82` | **`#258F93`** | `#1D7174` | 3.52 |

Measured: lowest fill contrast on any of the seven backgrounds 3.12:1; lowest text 4.60:1; closest pair CIEDE2000 15.2 (vn and sv), then 17.9 (ve and cn), 19.5, 19.7, 26.3 (the existing test asks 15). Chroma C* drops: ce 67 to 49, ve 71 to 63, cn 61 to 57, vn 58 to 53, sv 52 to 45, iv 33 to 29. Hue shift from Night: ce 5, ve 13, cn 7, sv 6, vn 27, iv 26 degrees, all within 30 so "same family" (40) holds.

How the owner's three asks are met:
- **ve "lighter orange" (32):** hue moves from 20 to 26 (amber side of orange), which reads lighter beside `ce` and `cn`. Physical limit: the 3:1 rule caps every fill at L* about 54, and the current orange is L* 52, so true lightness gain is 2 points. If he wants it visibly lighter, `#D87223` passes 3:1 on `#F1F5F4` (3.01) but only 2.67 on the darkest sky stop, so it needs the sky-end check relaxed for `ve` alone. Default: do not relax.
- **cn "clearer yellow" (32):** hue 41 to 45, brown drops out. A bright lemon cannot reach 3:1 on near-white; `#A17C10` is the clearest yellow that can.
- **vn "clearer green" (32):** moves from olive to a yellow-green (hue 78), distinct from Savings emerald (hue 147) and Investments teal (182). Night vn is yellow, so this is the one deliberate step away from the Night hue; it stays inside 30 degrees.
- **31 "toned down":** chroma falls on all six; no group is more saturated than before.

Fallback if the lit top face of a 3D block falls under 3:1 when measured from a screenshot: use the 3.35 set `ce #CD5368, ve #BF641F, cn #9A770F, vn #6A8627, sv #318C5A, iv #23898D` (text values unchanged).

Tests (B):
- Edit `CAT_D` and `CAT_TX` in `tests/test_v096_daylight_pass.js:27-28` and the matching values in `test_bd_flags.js`; keep the existing 3:1, 4.5:1 and rendered-colour checks.
- Add `tests/test_v096r2_budget_colours.js`: (a) hue of each Daylight fill within 30 degrees of its Night token (40); (b) pairwise CIEDE2000 at least 15 (32); (c) the Night tokens equal `CAT_N` byte for byte and no `--cat-*` is set outside `html[data-theme="light"]` (41); (d) the six groups read the same hex in the Overview chip, a Budget tile, the flow bar and a tree map block (read from the canvas) (39).

### Overview Cash Flow tile, 33 to 38 (B)

Files: `overview/overview.html:213-228`, `budget/budget.js:696-703`, `nw3d/app.js:214,222`, `nw3d/engine.js` chip drawing, `cashflow.css`.

- **33** Drag up and down orbits. Same `orbit()` function as every 3D view; A owns the edit (`pointermove` now writes pitch only for `pointerType==='mouse'`, line 70; `nw3d.css:19` has `touch-action:pan-y`). B: after A merges, confirm `#cf3d-cv` pitch changes on a touch-style vertical drag. If A did not touch `orbit()`, ask A to, rather than editing it. Test: `test_v096r2_cashflow_tile.js` dispatches pointer events on `#cf3d-cv` (touch type) and reads `dashEngine().st.pitch`.
- **34** Remove the default read line. `cf3d-read` stays for tap and hover only (it carries `aria-live`), so set its default text to empty and hide it when empty (`#cf3d-read:empty{display:none}`). Real cause of "spending is £0 more than income": `readDefault()` prints when `m.shortfall>0` and a rounding remainder (for example 0.004) passes; make the Budget tab's `bd3d-read` round to pence (`shortfall>=0.005`). Test: with income = spend the tile has no read text and the Budget read has no "more than income".
- **35** Delete the `#cf-summary` line (In, Spend, Surplus, Save rate): remove the div at `overview.html:216` and the write at `budget.js:696-702`. Check nothing else reads `cf-summary` (grep in the test). The title row keeps only "Cash Flow".
- **36** Keep "Plan every pound in your Budget." as is (11 px text, `--t3`).
- **37** "Open budget" button in the Budget tab's colour: `--blue` (Night `#64B5F6`, Daylight `#054E88`, from `nav.css:4`). Spec: 1 px border `var(--blue)`, text `var(--blue)`, background `rgb(var(--blue-rgb) / .10)`, height 36 px at 820 and 1100, 44 px at 390, label "Open budget" (sentence case), arrow glyph unchanged. Daylight text contrast on the panel about 8.9:1. Test: computed colour equals `--blue`.
- **38** Chips under the viewport (`cfLegendHTML`, budget.js:678-680) get a block swatch like the Net worth key. Reuse B's own Key swatch from item 19 (build 19 first, one shared class, no second design). Swatch: 12 x 12 px mini block (top face the group colour, left face 70%, right face 45%), 6 px gap, before the existing 22 px icon; chip text stays 11 px. Colour is not the only carrier: name and icon stay. Test: each chip has a swatch whose background equals the group's token, at 390 two chips per row with no sideways scroll.

### Budget tab, 43 to 46 (B)

- **43** The per-line "Category" drop-down (`budget.js:482`, `<select class="bd-s">`) cannot show icons in a native `<option>`. Replace it with a button plus listbox popover (`role="listbox"`, arrow keys, Home/End, Escape, `aria-activedescendant`). Option row: 40 px at 820 and 1100, 44 px at 390; 20 px icon (`bdIcon`, stroke 1.5 as today) in `var(--text)`; label DM Sans 13 px; selected row tinted `rgb(var(--blue-rgb)/.12)` with a tick. Popover width = button width, max height `min(50vh,320px)`, scrolls inside. The "Choose a category" chip row above the add form already shows icons; leave it. The Spending type select (`bd-type`) stays native. Test: `test_v096r2_budget_icons.js` opens the list, asserts every option has an `svg`, picks one, checks `bdSetCat` result and the icon on the row, keyboard path, and `scrollWidth<=clientWidth` at 390.
- **44** Category icon beside the new-spending text box (`budget.html:48`). Add a 36 x 36 px round slot (`#bd-name-ic`, 20 px icon, `var(--t2)`) before `#cf-exp-name`. It follows `_bdSel.exp` when a chip is picked, otherwise `bdGuess('exp', name)` on `input` (150 ms debounce), falls back to the "other" dots icon. Same slot for income is a free extra (NIT). Test: type "Netflix", icon key equals `bdFind(...).ic`; pick a chip, icon changes.
- **45** Cash flow 3D labels carry a category icon. The tree-map chips already draw the group icon (`CF_ICO`, `engine.js:165,514`, 13 px at stroke 1.1, so likely too faint to notice). Spec: icon 16 px (`IS=16`, `IW=20`), drawn at stroke 1.4, in the chip for every variant including amount-only, colour = the group colour (Daylight: the `-tx` value, already used for the amount). Chips are per group, so this is the group icon, not a per-line one (see question 5). Test: `_flags[i].icon` is set for every chip and the drawn icon width is 16.
- **46** Labels slightly larger at normal view, zoomed view unchanged. At normal zoom set name font `600 12.5px DM Sans` (from 11), amount `12px Share Tech Mono` (from 10.5), chip height `HC=24` (from 19), padding `PX=7`, below 520 px canvas width; at 520 and over `600 12px`, `11.5px`, `HC=22`. Scale only when `zoom<=1.25` so the zoomed look (which the owner called right) is untouched. Collision logic already uses the chip box, so check three crowded cases at 390. Test: chip rect height 24 at 390 normal view, equal to today's value at zoom 2.

### House Builder heading, 47 to 52 (A)

File: `house/house.html:35-41`; title text set by `levels.js` on level change (give the `h1` an id, `hb-title`, and set it from `textContent`, no HTML from state).
- **47** Delete the eyebrow "Vault-It · House Builder".
- **48 to 50** `h1` reads "Let's build your **new home**" at Level 1 and "Let's build your **equity**" at Level 2 (the bold words keep today's teal span; Daylight `#185550`). Size `clamp(1.4rem,3.5vw,2.6rem)` gives 22 px at 390, 29 px at 820, 38 px at 1100. Header bottom margin 44 px to 20 px at 390 and 28 px at 820 and up, so the viewport comes up the first screen. Apostrophe is a straight `'` consistent with the app. Remove the line "Every pound saved builds your future"? Default: replace it with the Laymora line (one sub line, not two).
- **51** Under the title: "Powered by Vault-It's Laymora engine". DM Sans 400, **11 px** at every width (above the 10.5 px floor), letter-spacing .04em, colour `var(--muted)` (Night `#9AA0A6` on `#080808` 7.9:1; Daylight `#3A5052` on `#F1F5F4` 8.2:1). Subtle by size and position, not by opacity (no text under 4.5:1). Centred under the `h1`, 6 px gap, 16 px icon at 390 and 18 px at 820 and 1100, 6 px gap between icon and text. Not a link, not clickable, `aria-hidden` on the icon.
- **52** Laymora icon: three bricks forming an L, seen in 3D (an upright L: a column of two bricks with one brick as the foot). 24 x 24 viewBox, bricks wider than tall (1.0 x 0.8 x 0.8), isometric at 30 degrees. Three tones from `currentColor`: top face fill-opacity .90, left face .55, right face .30, with a 1.1 hairline (`var(--vi-sw,1.1)`) outline at stroke-opacity .9. Colour: `var(--teal)` (Night `#44C0B9`, Daylight `#185550`), the "built" colour. Drawn order back to front: column bottom, column top, foot. Face paths (24 grid):
  - column bottom: top `M8.5 7.3L14.3 10.7L9.7 13.3L3.9 10.0Z`, left `M3.9 10.0L9.7 13.3L9.7 18.7L3.9 15.3Z`, right `M14.3 10.7L9.7 13.3L9.7 18.7L14.3 16.0Z`
  - column top: top `M8.5 2.0L14.3 5.3L9.7 8.0L3.9 4.7Z`, left `M3.9 4.7L9.7 8.0L9.7 13.3L3.9 10.0Z`, right `M14.3 5.3L9.7 8.0L9.7 13.3L14.3 10.7Z`
  - foot: top `M14.3 10.7L20.1 14.0L15.5 16.7L9.7 13.3Z`, left `M9.7 13.3L15.5 16.7L15.5 22.0L9.7 18.7Z`, right `M20.1 14.0L15.5 16.7L15.5 22.0L20.1 19.3Z`
  Add as `vi-laymora` in the sprite (A's anchor) so it also works in the tour and help later. Static, no animation (reduced motion needs nothing).
- Test `test_v096r2_house_heading.js`: eyebrow text absent; h1 text per level (set via the app's own level state, read at 390 and 1100); Laymora line text exact, computed font-size at least 10.5 px and at most 12 px, contrast at least 4.5:1 in both themes; icon `<use href="#vi-laymora">` present; no sideways scroll at 390.

### History streak, 53, 54 (C or D)

Files: `house/tracker.js` (`renderHabitTracker`, line 418 on), `house/house-verbatim.css:35-44`.
- **53** One row per year on phone. Monthly mode: 12 dots of 14 px with 4 px gaps is 212 px, so it fits a 390 px card (about 310 px of content) on one row: `flex-wrap:nowrap`, dot 14 px, gap 4 px, year label above or to the left (left, 36 px wide, DM Sans 11 px). Weekly mode (about 52 dots) cannot fit one row: wrap to rows of 13 on phone, label per year on the first row only. At 820 and 1100 unchanged.
- **54** Dots stay circles. A 2 px line joins consecutive contributing periods: reuse the existing `.hc-line` element (currently hidden on phone, `house-verbatim.css:43`), show it on phone, colour `var(--teal)` Night, Daylight `#185550`, centred on the dots, drawn behind them (dot `z-index:1`), and broken wherever a month has no contribution. Dots keep their current fill states.
- Test `test_v096r2_history_streak.js`: at 390 each `.hc-year` has all its dots on one `offsetTop` (monthly); count of `.hc-line` segments equals the number of consecutive filled pairs for a seeded log (for example Jan, Feb, Mar, May gives 2); dots have `border-radius:50%`; no sideways scroll.

### Wealth inventory and Liabilities viewports, 55 to 57 (C or D)

Files: `assets/item-3d.js` (`I3D_ENV.day` line 227, `i3dEnv` line 242 on, `i3dDayPaint` line 359), `shell/daylight.css:141-167`, `assets/cash-metals-3d.js` for 57.
- **55** Less yellow so the floor and grid read. The cause is measurable: the pad `[255,246,221]` and sky are cream, and the grid is alpha .12, which is 1.17:1 against the pad (invisible). Spec: `I3D_ENV.day.pad` to `[244,248,244]` (`#F4F8F4`); `gridA` .12 to .34 at the centre (it already fades to the edge), which measures 1.59:1 against the pad; `glow` `[0.85,0.595]` to `[0.70,0.45]`; footprint line unchanged. Stage background for `.inv-stage.i3d-stage` and `.wi-img-area .i3d-live` only: gold radial `rgba(232,197,106,.42)` to `.16`, linear gradient `#FBF6E8 0%, #EEF2EC 34%, #E3EEEA 64%, #D8E8E4 100%`. The House Builder sky is not touched.
- **56** Distant horizon like Night. Night has a sky dome, fog and a 30 m ground disc melting into a teal horizon. In Daylight the canvas is transparent over a CSS sky, so there is no horizon. Spec: in `i3dStageLive`, for Daylight, add the ground disc (radius 30) and a sky dome that is pale only near the horizon (vertex alpha from .9 at the horizon to 0 above y=0.28), colour `#DCE9E5` at the horizon to `#EAF3F6` higher, with `Fog(0xDCE9E5, 10, 27)`, so the floor fades into the horizon as in Night and the CSS sky still shows above. Reduced motion: nothing animated here.
- **57** Bug: small viewports stay Night after a switch to Daylight. Suspects, in order: (a) `i3dEnv` reads Daylight once when a live view is built, so open tile views keep the Night ground; (b) `_i3dDay.tried[key]=1` is set once, so a thumbnail whose first Daylight repaint failed or ran while WebGL was busy is never retried; (c) the `vi-theme` listener only repaints `img.i3d-thumb`, not live canvases or the Cash and Metals stages. Fix: on `vi-theme` rebuild the env group of every live view and clear `_i3dDay.tried`; make the Cash and Metals stages do the same. First reproduce at 390 with a shot before and after the toggle.
- Tests `test_v096r2_assets_daylight.js`: open a Wealth inventory item and a Liability in Night, toggle to Daylight, assert every `.i3d-live` and `img.i3d-thumb` is Daylight (class `i3d-day` or env colour read from the canvas), the stage background has no `rgba(232,197,106,.42)`, grid alpha at least .3 in the env uniform, and back to Night restores. Extend `test_v096_daylight_3d.js` for Cash and Metals.

### Other, 58, 59 (C)

- **58** Cleaner Bitcoin/Crypto icon: rewrite `vi-crypto` (sprite line 80) in place. Keep the ring (r 10, hairline 1.1) and the 24% fill; make the glyph one stroke weight (1.45 x hairline), larger, one stem x=9.6, two bowls sharing a join, and a single short tick pair top and bottom, nothing touching the ring. Glyph paths: stem `M9.6 6.8V17.2`; top bowl `M9.6 6.8h3.3a2.45 2.45 0 0 1 0 4.9H9.6`; lower bowl `M9.6 11.7h3.9a2.75 2.75 0 0 1 0 5.5H9.6`; ticks `M11.6 5v1.8M13.6 5v1.8M11.6 17.2V19M13.6 17.2V19`. Check at 20 and 40 px in both themes. Test `test_v096r2_crypto_icon.js`: symbol exists, uses `currentColor` and `var(--vi-sw`, every path inside the 2 to 22 box (`getBBox`), and it is the symbol the Crypto sub-tab and `NW_ICO.crypto` use. Owner sign-off on the shot is the real test.
- **59** Name the guide "V". `help.js:277`: "Hi Sam. I am V, your Vault-It guide." `help.js:297`: "I am V, the Vault-It guide built into the app." Line 57 FAQ answer says "V" once. Header stays "Help". The edge function `help-ask` is not touched (it never names itself). Update `tests/test_help_centre.js` if it matches the old wording.

### Debt tab, 60 to 70 (C)

Layout target, top to bottom (all widths; desktop keeps the strip and grid, see question 3): KPI strip, tile "Your plan", interest comparison, method switch, cards, Add debt, then the charts. The floating Add debt sits bottom right.

- **60** "Your plan" as the tile title: its own row using the same `ov-chart-hd` + `ov-chart-title` pair as "Debts by size" (16 px Syne at 390, 18 px at 820 and 1100). Nothing else on that row (the method buttons and Add debt leave it).
- **61** Avalanche and Snowball: a segmented control of two buttons, each 50% width (`display:grid;grid-template-columns:1fr 1fr;gap:8px`), 44 px high, directly above the card grid (nothing between them). Each button: name in 13 px bold plus a 11 px line "highest rate first" / "smallest balance first" (this replaces the "Payoff order" note, so the grid follows the switch). Selected: Avalanche in `--orange`, Snowball in `--em` as today (`cards-3d.js:417-418`); both unselected states keep a `--t3` border. `aria-pressed` on each. The numbered badge on each card stays.
- **62** Verified from the code, not just assumed: Avalanche sorts by `rate` descending (`cards-3d.js:355`, and `:466` for the interest maths), Snowball by `balance` ascending; cleared debts last. They are correct. Gaps to close: equal rates or equal balances have no tie-break (add: smaller balance first for Avalanche, higher rate first for Snowball), and `calcDebtInterestTotal` must use the same order. Test `test_v096r2_debt_methods.js` (logic): debts A 25% £500, B 5% £5,000, C 19% £200 give Avalanche order A, C, B and Snowball order C, A, B; a tie case; total interest Avalanche is at most Snowball is at most minimums only.
- **63** "Add debt" moves out of the tile header to a full-width button directly below the last card (44 px, `btn-add-data`, label "+ Add debt"). Hidden when the list is empty only if the empty state already offers it.
- **64** Floating Add debt, bottom right, above the feedback button: the bottom-right control today is `#vi-fb-btn` (`overview-late.css:133`, 40 x 40 px at 390 sitting 12 px above the footer or tab bar, 32 px high at 820 and up). FAB: 48 x 48 px at 390 and 44 x 44 px at 820 and 1100, `right:16px`, `bottom: calc(var(--footer-h,30px) + 12px + <fb height> + 12px)` so 64 px above the footer at 390 and 56 px at 820 and up; round, `var(--panel)` fill, 1 px `var(--red)` border (Debt tab colour), plus icon `vi-plus` in `var(--red)` (Daylight `#951919`, 7:1 on the panel), no label, `aria-label="Add debt"`. Shown only on the Creditors side of the Debt tab; hidden whenever `#vi-fb-btn` is hidden (reuse the `body:has(...)` rule at `overview-late.css:145`) and while a pop-up is open. Add 72 px bottom padding to the tab so nothing hides behind it. Fixed element, so no sideways scroll risk; reduced motion: no entrance animation.
- **65** "Add purchase" shorter: label "+ Purchase" (the `aria-label` keeps "Add a purchase to <name>"), 36 px visual height with a 44 px hit area (pseudo-element), auto width instead of `width:100%` (`debt.css` `.debt-buy-btn`). The purchase count line stays under it.
- **66** Interest comparison side by side: `#debt-interest-panel .g2{grid-template-columns:1fr 1fr}` at every width (the shared `.g2` collapses to one column at 600 px and under, `index.html:9138`). Cells about 150 px wide at 390 (labels wrap, 11 px; figures 13.6 px Share Tech Mono). Left: "Minimum payments only" (red), right: "Avalanche method" or "Snowball method" (green). The saving line stays centred underneath. Test: both cells share one `offsetTop` at 390, 820, 1100.
- **67** Daylight gold lighter, Debt tab only: `html[data-theme="light"] #tab-debt{--gold:#8A6A0A}` in `debt/debt.css`. Old `#60480B` (8.3:1 on the panel, very dark brown); new `#8A6A0A` is 4.86:1 on `#F8FBFA` and 4.61:1 on `#F1F5F4`, so it passes AA for any size, not only the large figures. The global Daylight `--gold` (house builder, tokens) is not changed. Night unchanged.
- **68** Each card, top right: Maximise, then Delete. Both 28 x 28 px visible, 44 px hit area, 8 px apart, right aligned on the title row; name and rank badge on the left, name truncates with an ellipsis. Maximise uses the same control as the Wealth inventory tiles (`.inv-exp`, the expand glyph `⤢`); Delete keeps `vi-close` (the "x"), `aria-label="Delete <name>"`. Maximise opens a large view of that card (see question 2): the 3D card at `min(92vw, 560px)` wide (358 px at 390, 560 px at 820 and 1100), with Flip, pay, purchases and, in here, "Edit card design".
- **69** Paint icon removed from the tile (the emoji at `cards-3d.js:399`). Nothing is lost: "Card design" / "Lender and logo" (`ccOpenEdit`) moves into the Maximise view as a text button.
- **70** Flip as its own icon bottom right of the card, like the business card: new sprite symbol `vi-flip` (two opposed curved arrows, 24 grid, 1.1 hairline), 28 px visible, 44 px hit area, in the card's bottom right corner (inside the card face footprint, over the rate text row), `var(--t2)` (Daylight `#3A5052`), `aria-label="Flip card"`. Replaces the `⟲` glyph at `cards-3d.js:399`. Double tap to flip stays.
- Tests `test_v096r2_debt_layout.js` (at 390, 820, 1100, Night and Daylight): title text "Your plan" in an `ov-chart-title`; the two method buttons each within 1 px of 50% of the row and the grid's first card within 16 px below them; Add debt button after the last card in DOM order; FAB bottom edge above `#vi-fb-btn` top by at least 8 px and within the viewport; `.debt-buy-btn` height 36; interest cells same `offsetTop`; computed `--gold` in Daylight equals `#8A6A0A`; no 🎨 and no `⟲` text in the tile; Maximise before Delete in DOM and in x order; Flip is the right-most control in the card's footer; `scrollWidth<=clientWidth` at 390 (and 320).

## 3. Risks, order, parking

**Build order**
- A: finish 1 to 16 and j, commit, then 47 to 52 (small), then verify 33.
- B: commit 17 to 30 first. Then 31/32/39/40/41 (one token change plus the test, the highest-value and lowest-risk item), 34 to 37, 19-dependent 38, 43, 44, then 45 and 46 (canvas work, last).
- C: 62 (logic test first), 60, 61, 66, 63, 64, 65, 67, 68 to 70, then 58, 59.
- D (or C's tail): 57 (a bug) first, 55, 54, 53, then 56.

**Park first if long (item 4 rule):** 56 (distant horizon, needs a WebGL change that cannot be proved by CSS), 45/46 (canvas chip work), 43 (custom listbox), 68's Maximise view (the one new surface in the Debt slice; 68 without Maximise can ship with Delete only if the owner agrees). Items 1 and 2 (vertical orbit) are A's call; the guard below decides whether they ship.

**Standing-rule conflicts and watch-points**
1. **Items 1, 2 and 33 versus scrolling.** If a one-finger vertical drag always orbits, a phone user whose finger lands on a 380 px viewport cannot scroll the page, and the viewport fills the screen at 390. Needs a scroll gutter (a 20 px strip each side with `touch-action:pan-y`), keyboard orbit (arrows already exist), and `touch-action:none` only on the canvas. If A cannot keep a gutter, park 1 and 2 as the owner said.
2. **Item 8 "type in thin gold".** Thin weight at 11 px in Daylight gold `#60480B` is legible, but a weight under 400 at that size is not; keep 400 minimum on phone. Type floor 10.5 px applies to the new strip text and to 51.
3. **Item 25 (B, built) "income vibrant green in both modes".** Daylight green at 3:1 on paper tops out near `#2A8D38`, which is the Cash colour; income and Cash would then be the same green (teal is net worth, green is assets). B's call, but it should confirm the pair is acceptable or pick a distinguishable green.
4. **Investments teal versus net worth teal** (existing, NIT): Daylight `iv` `#258F93` is CIEDE2000 3.6 from the net worth teal `#00868A` (it was 5.1). They never share a chart; Investments keeps its dashed outline in 3D. Not blocking.
5. **Item 69 removes the only route to edit a card's design or lender.** Handled by moving it into Maximise (above); otherwise it would remove a function.
6. **Maximise glyph.** The Wealth tiles use a text glyph `⤢`, not a sprite icon. Matching them is the owner's wish and wins; unifying all tiles to a sprite icon is a NIT for later.
7. **Fonts.** The existing code names "Chakra Petch", which the build aliases to Syne. New CSS should use the same names as the neighbouring rules so no new family appears. No Vault-form is used in these items (Debt KPI figures are a candidate later; it needs its own queue go, per CLAUDE.md).
8. **Reduced motion, no em dashes, no sideways scroll** are in every test above; the FAB and listbox have no motion; the Laymora icon is static. Copy in this plan and the new strings uses no em dashes.
9. **Colour is never the only carrier** (item 32 makes some groups hue-close): chips and swatches keep names and icons (38, 45).
10. **Tokens in stages.** The stage elements redefine tokens as Night inside Daylight (`tokens.css` line 10 selector list), so `--cat-*` must be read from the root, as `nw3d/app.js` already does. Do not set `--cat-*` inside a stage.
11. **Name check (not legal advice).** "Laymora" appears in user-facing text on a product screen; a trade mark search is cheap before it ships.

## 4. Questions for the owner (one batched reply; every default below is built unless he says otherwise)

1. **Colours (31, 32).** Variable non-essential is yellow at Night but becomes a yellow-green in Daylight (hue 78), clearly different from Savings green. Is that the "clearer green" you meant? And for Variable essential, a lighter orange than `#C76820` would fail the contrast check at the sky end; keep as is? *Default: yes to both.*
2. **Debt (68, 69).** Maximise opens a large view of the card (flip, pay, purchases, "Edit card design"), and the paint icon's job moves in there. OK? *Default: yes.*
3. **Debt on desktop.** You said phone and tablet. One layout is far simpler to build and test; desktop would get the same order. *Default: same on all sizes.*
4. **"Like the business card" (70).** I cannot find a business card with a flip icon in the app. Is it the Pioneer card, a card in Settings, or something on a phone? *Default: a 28 px flip icon, bottom right of each debt card.*
5. **Cash flow labels (45).** The 3D chips are per spending type and already carry that type's icon (just faint). Do you want those made clearer (default), or a separate icon per Budget line such as Groceries? The second would mean a chip per line and a much busier scene.
