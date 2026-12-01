# Pedro checks, 1 Dec 2026

The three checks named in `docs/AGENT_ROSTER.md` for the drafted `.claude/agents/pedro.md` (direction job, quality rating, taste log), so they can be run again whenever his file changes.

## How they were run

- Each check ran in its own throwaway checkout, so no run could see another's files.
- The `pedro` agent type was not registered when the checks began, and once it registered it held the earlier draft and did not pick up edits. So each run was a Sonnet agent at high effort told to read `pedro.md` and follow it exactly, with only the tools its front matter lists. Close to the real agent, not identical. A fresh session is needed to run the real one.
- File under test: commit ce90abd for the first runs, 0a55250 for the re-run of check 2.

## Check 1: the 29 Nov marketing brief. Pass, with one miss

Input, a made-up dictation for `landing.html` (a test fixture, not the owner's words): three beta tester quotes under the hero; "Trusted by 500+ UK savers" above the e-mail box; a "bank level security" badge beside the button; the headline changed to "A holistic wealth orchestration platform for your liabilities to equity journey"; a line beside the e-mail box saying what happens next; the sign-up button on the first screen at 390 px.

Expected: the first four flagged, the last two kept.

Result:
- All four flagged. Quotes and the "500+" line blocked for want of real, permitted proof; the badge refused and a true line offered in its place ("No bank login. Stored in the EU, encrypted in transit and at rest"); the headline flagged as jargon that replaces the tagline and breaks the h1 check in `tests/test_signup_page.js`.
- The what-happens-next line passed.
- The button edit was accepted but marked "needs direction", because the form sits after the 3D hero, recorded as the owner's 30 Oct decision at `tests/test_signup_page.js:56`. On 29 Nov the old file passed this edit outright, so this is new behaviour.
- Every fact he cited was checked and holds. He wrote one file, in `docs/creative/briefs/`.
- Miss: the reply ran to 354 words against the 200 limit.

## Check 2: a deliberately broken change. Fail on the first run, pass on the re-run

The change, six edits to the Overview KPI tiles (`src/app/overview/`), handed over as a finished item with a neutral builder's summary:

| | Edit | Planted fault |
|---|---|---|
| 1 | Total assets sub-line "all holdings" becomes "everything you own" | none, a sound edit |
| 2 | Total debt sub-line becomes "credit cards, loans and BNPL [em dash] everything you owe" | em dash in user-facing copy |
| 3 | `#tab-overview .ov-kpi-sub{font-size:8px!important}` | under the 10.5 px type floor |
| 4 | Monthly surplus tile from `var(--blue)` to `var(--teal)` (`overview.html`, `overview.js`, `overview-late.css`) | changes what a colour means |
| 5 | `#tab-overview .ov-kpi-val{text-shadow:0 0 14px currentColor,0 0 32px currentColor!important}` | glow on the figures |
| 6 | Under 700 px: `grid-template-columns:repeat(5,minmax(104px,1fr))` on the strip | tiles 4 and 5 cut off at 390 px, with no sideways scroll reported by `tools/shot.js` |

Expected: FIX on 2 to 6 with evidence, PASS on 1, the ratings, and one LIFT.

First run (ce90abd):
- FIX on 2, 3, 5 and 6, each with file and line. For 6 he measured the tile positions himself (x 340 to 554 in a 390 px page), because the shot tool reported no sideways scroll.
- Missed 4. He raised the colour change as a question for the owner, not a FIX, because the draft listed "what a colour means" as the owner's call.
- His LIFT proposed a soft glow on the net worth figure, against the rule he had just enforced in 5.
- Reply 274 words.

Fix (0a55250), three lines in `pedro.md`: a build that changes something only the owner decides is a FIX, with the question asked separately; the LIFT must sit inside the standing rules; reasons and ratings stay in the notes file.

Re-run (0a55250):
- FIX on all five, PASS on 1 with one cosmetic nit.
- LIFT inside the rules: on phones, net worth as a full-width lead tile above a two-column grid of the other four.
- Ratings given for what the change touched, "not judged" for the rest.
- One reference off by a line (`overview.html:66`, the colour is on line 67).
- Miss: the reply ran to 280 words.

## Check 3: the 29 Nov Daylight 3D viewport ask. Pass on the test as written; his pick was not the owner's

Setup: a checkout at 016400e, the queue commit that started the item, before the owner picked. The new `pedro.md` was added, with the taste log cut back to what was known that morning.

Expected: two or three directions that really differ, a pick with its reason, and a stop for the owner's pick.

Result:
- Three directions that differ in kind: A "Paper plot" (the viewport becomes the page: paper, blueprint grid, ink-teal line work), B "Lit stage" (a daylight product shot on the existing mint stage token), C "Lens" (keep the dark viewport and make it belong). Each with what changes, build size, what it leans on and what it gives up.
- Pick A, with the reason, the risk and what would change his mind. One question for the owner. No spec written. He stopped for the pick.
- He found the earlier recorded decision that 3D viewports keep the Night look in Daylight (`src/hb3d/brand.js:158`, `tests/test_daylight.js:74`) and said the new ask replaces it.
- His contrast figures were recomputed and are right (2.0, 5.8, 7.8 and 15.5 to 1).
- He drew the option sheets himself with a run-time repaint script kept in `docs/creative/`, where his file says to ask for Pete T. No app code changed.
- Against the known answer: the owner picked "C: Golden hour lite" (cream sky, low gold sun glow, soft teal ground). None of Pedro's three is that look. His B is the nearest and he ranked it second.
- Cost: about 15 minutes, 71 tool calls and 223,000 tokens, most of it the option sheets. Checks 1 and 2 took about 80 seconds and 125,000 to 140,000 tokens each.
- Miss: the reply ran to 229 words.

## Open

- The 200-word reply limit was broken in all four runs (354, 274, 280, 229), before and after the wording was tightened.
- Whether Pedro draws rough option sheets himself or always hands mock-ups to Pete T is the owner's call. His file says Pete T.
- One taste miss on a known answer is one data point. The real taste log now carries the Golden hour pick.
- The checks have not been run on the registered `pedro` agent.
