# Carousel: watch a deposit become a house

Status: DRAFT for owner approval. Not posted, not scheduled.
Week 49 theme: Meet Vault-It: the house that builds. Pillars 1 and 2, the house that builds, debt to keys.
Format: Instagram carousel, 6 slides, 4:5 (1080 x 1350).

## Post time
Fri 4 Dec 2026, 18:30 UK.
Reason: Friday evening is when people scroll and save ideas for the weekend, and carousels are saved and swiped at leisure. MISSING: our own insights, so a hypothesis to test.

## Audience
UK renters saving a house deposit.

## Hook (3 options for the cover)
1. "Watch your deposit become a house." (lead choice, plain, describes the tool)
2. "Every pound you put towards your deposit lays a brick."
3. "A deposit is just a number. Here, it is a house."

## Wording rule for the bank line
Say "No bank login" or "No bank login today". Never "never", and no "we will never connect". The Help screen lists a bank connection as "Not yet", so frame it as how the app works today.

## Slides (real-screen rule)
The six existing renders in `docs/marketing/instagram/out/` mix real 3D house renders with designed graphics. Slides 2, 4 and 5 there are illustrations or mock-ups, and slides 1, 3 and 6 carry demo figures (for example "65.0% of deposit"). Owner to confirm which are genuine app captures before reuse. Anything not confirmed is re-shot from the app with `node tools/shot.js` using the demo profile, never a real user's data.

| # | On-screen text | Visual (real screen) | Reuse |
|---|---|---|---|
| 1 | Cover: "Watch your deposit become a house." Small line: "Vault-It, a UK app. Free while it is in beta." | The House Builder 3D house part built, Night theme, with the tagline treatment. | `slide-01-cover.png` if confirmed a real capture. It carries the tagline and FCA footer. |
| 2 | "Start with a number." / "Set your house price and your deposit." | House Builder setup screen where the price and deposit are entered. MISSING: a capture; confirm the exact tab and field labels. | New capture. |
| 3 | "Every pound you put in lays a brick." | House Builder with the house early in its build. MISSING: capture at a low demo deposit. | New capture. |
| 4 | "Tap a brick. See what it stands for." | Brick selected with the row and percentage label visible. | `slide-03-cover.png` shows this but is labelled "ILLUSTRATION". Re-shoot from the app, or confirm it is real and remove the label. |
| 5 | "Keep going and the house fills in." | House Builder near the top rows, windows lit. | `slide-06-cover.png` house render if confirmed real. Drop its "Your road from debt to your own front door" line (reads as a personal-attribute hook). |
| 6 | "Today you type the numbers in. No bank login." / "Join the beta list. Link in bio." / FCA line | Overview tab or the entry screen, real screen. | See slide 6 versions below. |

Slide 6, version A (no names, the default): the text above on the real Overview or entry screen, with "Join the beta list" button, link in bio, and the FCA line. No founder name, no place.
Slide 6, version B (only on the owner's ASK being a yes): add "Made in Lincoln by Pete Thickett." as on `slide-06-cover.png`.
Owner ASK: consent to name Pete Thickett and Lincoln on a public post. Until a yes, use version A.

Dropped from every slide: "No card to join" and "Runs in your browser". The app syncs to the cloud, so those lines are not accurate. `slide-05-cover.png` carries both lines, so do not reuse it as is. It is also a designed phone mock, not a real screen.
Skip `slide-04-cover.png` ("Clear the red, block by block"; shows £ values and a shrink-debt framing). Not used this week.
Last slide must show, legibly: "Not regulated by the FCA. Not financial advice." and "Join the beta list".

## Caption
Saving a deposit can feel like the number never moves. In Vault-It, you set your house price and your deposit, and every pound you put towards it becomes a brick on a 3D house. You can watch it go up.

Today you type the numbers in. No bank login.

Vault-It is a UK app, free while it is in beta. Join the beta list (link in bio).

Get out of the red and into your home.

Not regulated by the FCA. Not financial advice.

## Hashtags (5)
#housedeposit #firsttimebuyeruk #savingforahome #ukrenters #hometoownership
(No outcome tags such as debt-free or savings challenge.)

## Alt text (per slide)
1. Dark app screen showing a teal 3D house part built from bricks, with the words "Watch your deposit become a house".
2. Screen where a house price and a deposit amount are entered.
3. The 3D house with its first rows of bricks laid.
4. A single brick selected on the house, with a label showing its row and share of the deposit.
5. The house nearly complete with warm lit windows.
6. Closing slide: "Today you type the numbers in. No bank login. Join the beta list." and the line "Not regulated by the FCA. Not financial advice."

## Link with UTM
Bio link: https://vault-it.co/sign-up?utm_source=instagram&utm_medium=bio&utm_campaign=2026-w49-deposit-bricks&utm_content=carousel-deposit-bricks
Note: UTM.md names `/trial`; `/sign-up` is used per the owner's instruction.

## Call to action
"Join the beta list" (last slide and caption), link in bio.

## Visual brief for `visuals-designer`
- Night theme, Syne headlines, DM Sans body, Share Tech Mono labels. Brand header (wordmark with -It teal) and footer strip with the FCA line and vault-it.co on every slide, matching the existing `slide-0N-cover.png` template.
- Tagline on slide 1 with neon red and home per `brand/vault-it-tagline-neon.css`.
- Screens captured with `node tools/shot.js` at 390 px wide, demo profile only, no real user data. Crop to 4:5.
- Slide 6 button reads "Join the beta list"; no price, offer or "free forever".
- Keep text inside safe margins for the 3:4 grid crop.
- Any demo figure that shows is labelled "Example figures".

## MISSING
- Real captures for slides 2 to 6 (or owner confirmation that existing renders are real).
- Instagram account and handle: `@[handle-tbc]`.

## Owner ASKs
- Consent to name Pete Thickett and Lincoln (slide 6 version B). Default is version A, no names.

Compliance: FIX applied 29 Nov; owner questions listed above. No prices, discounts or offers ("free while it is in beta" only); no guarantees; no "never" claims about bank connection; no competitor names; no invented numbers, quotes or users; FCA line on the last slide and in the caption; British English, sentence case, no em dashes.
