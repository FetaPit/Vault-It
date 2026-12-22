# Story sequence: no bank login, you type the numbers in

Status: DRAFT for owner approval. Not posted, not scheduled.
Week 49 theme: Meet Vault-It. Pillar 3, no bank login, built in the UK.
Format: Instagram stories, 3 frames, 9:16 (1080 x 1920). Keep text out of the top 250 px and bottom 340 px (story UI).

## Post time
Sat 5 Dec 2026, 10:00 UK.
Reason: Saturday morning is relaxed browsing time for stories and a poll gets taps when people are not rushing. MISSING: our own insights, so a hypothesis to test.

## Audience
UK renters saving a deposit, and anyone wary of linking a bank to an app.

## Hook (one option)
"No bank login. You type the numbers in."

## Frames
Frame 1: the idea
- On-screen text: "No bank login." then "You type the numbers in."
- Visual: a real capture of a Vault-It entry field with an example figure. Do not reuse `slide-05-cover.png` (it carries "No card to join" and "Runs in your browser", which are dropped, and it is a designed mock).
- Sticker: none. Text only.

Frame 2: poll
- On-screen text: "Which would you track first?"
- Poll sticker: "Deposit" / "Net worth".
- Visual: real Overview tab at 9:16, with the label "Example figures".
- FCA line at the bottom: "Not regulated by the FCA. Not financial advice."

Frame 3: link
- On-screen text: "Vault-It is a UK app, free while it is in beta."
- Link sticker label: "Join the beta list".
- Visual: the lit house render (`slide-06-cover.png`, if confirmed real) or a real House Builder capture. Leave out its "debt to your own front door" line and its "Made in Lincoln by Pete Thickett" line (naming is an owner ASK, see the carousel draft).
- FCA line at the bottom: "Not regulated by the FCA. Not financial advice."
- Tagline small: "Get out of the red and into your home."

## Caption (story text, short)
Frame 1: "No bank login. You type the numbers in."
Frame 2: "Which would you track first?"
Frame 3: "Join the beta list. Free while it is in beta."

## Hashtags
None on frames. Optionally one: #housedeposit.

## Alt text
1. Dark screen with the words "No bank login. You type the numbers in." and a money entry field.
2. App overview screen with example figures and a poll asking "Deposit or net worth?".
3. A lit 3D house with a button reading "Join the beta list" and the FCA line.

## Link with UTM (link sticker)
https://vault-it.co/sign-up?utm_source=instagram&utm_medium=social&utm_campaign=2026-w49-house-builds&utm_content=story-no-bank-login
Note: UTM.md names `/trial`; `/sign-up` is used per the owner's instruction.

## Call to action
"Join the beta list" on the link sticker.

## Visual brief for `visuals-designer`
- Night theme, Syne headline, DM Sans body, brand wordmark small at top-left, inside the story safe zone.
- Frame 2 poll sits in the lower middle, high contrast.
- Real captures via `node tools/shot.js`, demo profile only. Keep the "Example figures" label wherever numbers show.
- FCA line legible at phone size on frames 2 and 3.

## MISSING
- Real captures for all three frames.
- Instagram account and handle: `@[handle-tbc]`.
- After posting: poll result counts (analyst to add to the Sunday review).

## Code check (done)
Checked against the app code: no live bank connection found. "You type the numbers in" matches how the app works today. The Help screen lists a bank connection as "Not yet", so keep the wording as today's behaviour and avoid "never".

Compliance: FIX applied 29 Nov; owner questions listed above. No prices, discounts or offers ("free while it is in beta" only); no guarantees; no competitor names; no invented numbers, quotes or users; FCA line on frames 2 and 3; British English, sentence case, no em dashes.
