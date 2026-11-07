# v0.9.4 first-run and account spec (Pedro, 7 Nov 2026)

Design review and spec only. No app code changed. Source: first outside tester (Pete's sister), light mode, new user, signed in.
Code refs are to `index.html` at b79ee52 (release/pioneer-v2 head).

## What the evidence says

| Her note | Cause in code | Type |
|---|---|---|
| Income £2,250 appeared nowhere | `wStep2Submit` (~29076) only writes income `if (ovState.income.length === 0)`. The demo seed already holds Salary 3800 + Side Projects 350 (~29884), so her figure is dropped. | Bug |
| Everything pre-filled, "a lot to edit" | `loadDemoData` (29859) seeds "Alex Morgan", 17 expense lines, 3 savings accounts, ETH/BTC, a car loan, 3 stocks, a house at £240k. Onboarding answers (home type, price) are written, but income, job, name and goals are not. | Design |
| Pension "coming out of wages" | The demo budget has `Pension 190` as an expense (~29903). Her take-home already had pension taken off, so the roadmap deducts it twice. | Wording and data |
| Guide slightly off screen | Measured: at 380, 385, 390 and 393 px the `?` Help button in `#topnav` spans x 369 to 403, so 13 px is off the right edge (only about 21 of 34 px visible, and 13 px under the viewport edge). 360, 375, 412, 430 and all widths 600 and up are inside. Same in Night and Daylight; Daylight just made it look thinner (pale outline on pale paper). Cause: the NW block grows from 69 to 139 px at 380 to 393, pushing the row. | Bug |
| Married couples | Not covered. | Gap |
| No account area | An Account box exists (Settings, box 1, `#set-account`) but Settings is not signposted on a phone. | Findability |

## 0. Sign-in and onboarding house build (top priority, Pete via EA, 7 Nov)

Ask: the House Builder house **builds** behind sign-up and onboarding, not only a finished house behind the email step.
Grounded in `v092/signin-house-3d` (2ae43b5) and brief `docs/creative/briefs/signin-house-3d.md` (dd2d82c). I read that code and brief; I have not run the build, so every number below is a target for Pete T to measure.

What exists: `HB3D.SigninHouse` (`src/hb3d/house_gl.js`), instanced raw WebGL, model built in a worker (about 0.5 s), one turn per 50 s, pointer push uniform (`uExp`, `uPush`), still WebP poster, canvas drawn only on the email step. Fallbacks: reduced motion, no WebGL, software GPU, Save-Data, 2 cores or fewer, under 2 GB, `?signin3d=0`.

### (a) Build sequence and timing
Drive it with one uniform, `uBuild` (0 to 1), revealing each brick by its centre height, the same trick `uExp` already uses. No new model data, no new bytes.

| Time | What happens |
|---|---|
| 0 to 0.4 s | Poster still is already showing. Canvas fades in on an empty plot: ground plate and foundation courses appear. |
| 0.4 to 3.4 s | Courses rise bottom to top. Each brick drops about 12 percent of house height, eases in (cubic out), staggered by height with a little noise so it reads as laying, not a wipe. |
| 3.0 to 4.2 s | Roof lifts on last, ridge line first. |
| 4.2 to 4.8 s | Door and windows pop in (windows take a short teal glow). |
| 4.8 to 6.0 s | Settles: turn speed eases from about 3 times to the 50 s turn. Pointer push is live from 4.8 s. |

Rules: plays once per page load, on the first email step shown. Returning to the email step later shows the finished house at once. Total 6 s. The card is usable from 0 s; the build never waits for or slows input. Start only after idle and the email field is usable (brief amendment), cross-fade over 400 ms.

### (b) One continuous scene behind sign-up and onboarding
- Move the canvas out of the email step into a single fixed layer under both `#login-overlay` and `#welcome-overlay`. One house, one WebGL context, for the whole first run: email, code, PIN, welcome, each onboarding step.
- Today it stops on code and PIN. Change to **freeze on the last frame** (stop the loop, keep the canvas) so the house does not vanish between steps. Resume when the step needs motion. Free the context when onboarding closes, as now.
- Panels dim the scene with a scrim (see (e)). The house stays visible as a band above or beside the panel at 390, and large behind the panel at 1100 and 1440.
- Reactions to answers (small, optional, in this order of value):
  1. **Home type:** picking a type swaps the model. Worker rebuilds (about 0.5 s), then a quick 1.2 s re-assemble, not a full 6 s build. Skipped question keeps the detached house.
  2. **Progress:** each onboarding step done lights one more window (teal). Cheap: one uniform.
  3. No reaction to money answers. The house must not imply a price or a deposit.

### (c) Fallbacks and first-load budget
Keep all existing fallbacks unchanged. Budget (Pete T to measure and report):
- Critical path: still WebP shows first. No render-blocking script added. No new host. No new bytes for the build (uniform only).
- Worker build at most 0.6 s, off the main thread. Any main-thread task at most 50 ms (brief says 100; tighten), checked with a long task observer in the test.
- Frame JS at most 4 ms. Auto-fall back to the still if median frame time is over 33 ms across the first 60 frames, or on context loss.
- DPR cap 1.5 on phones, 1.25 if the first frames are slow. Pause when the tab is hidden.
- Test: canvas never takes focus or clicks; typing and autofill unaffected; card position unchanged against fd3a031.

### (d) Reduced motion
Show the finished still. No build, no turn, no pointer push, no window glow. Home type answer: cross-dissolve to the still, one image per type only if Pete wants it (decision below), otherwise keep the single still. Respect both `prefers-reduced-motion` and the in-app reduced-motion switch (both already read in `_ahSceneWanted`).

### (e) Light and dark legibility
- Scrim under every panel: Night `bg / .78`, Daylight `bg / .82`, plus a 10 px blur only where the GPU is not software (blur is the costly part). Measure text contrast against the worst frame (bright roof or brick under the card), target 4.5:1 for body and 3:1 for large text.
- Daylight: scene is tinted to paper, bricks lower in saturation, no bloom. Check the Help and gold button on Daylight.
- During the build (first 6 s) hold the scrim at the higher value, then ease it down. Motion behind text is the legibility risk, so the card never goes below the contrast target at any frame.
- Shots at 390, 690, 1100, 1440, Night and Daylight, at 0.5, 2, 4 and 6 s. Type floor 10.5 px, FCA line stays visible, no sideways scroll.

### (f) Who builds what, and what needs Pete
Pete T builds: `uBuild` and the timing curve, moving the canvas to the shared layer, freeze and resume, window glow uniform, the budget measurements, the tests (build runs once, reduced motion shows the still, no canvas on the wrong steps, no new host, long task limit).
Pedro reviews shots, then rollout-qc. This also needs the existing v0.9.2 preview approval first, since the build sits on top of that branch.
Needs a Pete decision:
1. Is the 6 s build right, or shorter (4 s) so it never feels like waiting? Recommend 4 s on a returning device, 6 s on first ever load.
2. House changes with home type, or stays one detached house all the way through? (Recommend it changes, it is the strongest sign the app listens.)
3. Windows lighting with progress: yes or no?
4. One reduced-motion still, or one per home type (adds image weight)?
5. Should the v0.9.2 house ship on its own first, with the build as the next step? (Recommend yes, lower risk for 0.9.4.)

## 1. First-run flow

Principle: the first screen after sign-in is hers. Sample data must never be mixed into a real person's numbers.

1. **Real user means empty app.** If the person signs in or finishes onboarding, the seed is cleared before their answers are written (the `_demoPut` keys only; never touch keys the user wrote). They land on an empty, friendly Overview, not on Alex Morgan.
2. **Demo is opt-in.** Keep the demo for signed-out visitors, but label it. The existing chip says "DEMO MODE ... Start with your own data". Change to: **"Sample data (Alex). Not yours."** with two buttons: **Use my own figures** (primary, clears sample) and **Keep looking** (dismisses). Chip is sticky at the top, never hides, and is on every tab while sample data is present (brass on Daylight needs 4.5:1; check).
3. **Onboarding writes real data, in order.** Steps and where each answer lands:
   - Position (own home / saving / renting) sets house mode.
   - Take-home per month writes the income line, replacing any seed (this is the bug in row 1).
   - Home type and price set the house target.
   - Main bills (new, one screen): rent or mortgage, council tax, energy, food. Optional, five fields, "Add more later in Budget".
   - Debts: one yes/no, "Any debts or a student loan?" Yes opens the Debts tab with Add open. No leaves it empty. Never pre-add a student loan.
4. **Skipped questions.** Each question has **Set later** under it (text button, same size as the primary label). A skip shows a quiet card on Overview: *"Which home are you saving for? Takes 20 seconds."* with a **Set now** button. One goal prompt at a time, newest skip first, dismissible, returns at next sign-in until answered. Never block the app.
5. **Couples.** One extra optional step: *"Do you share bills with someone?"* Options: **No / Yes, we split bills / Yes, one of us pays**. Yes adds a "My share" toggle on each Budget line, defaulting to 50%. Spec only for now; the toggle is a v0.9.5 candidate and needs Pete's yes (see questions).
6. Empty states are plain: one sentence plus one button per card ("Add your first income", "Add a bill").

Acceptance: fresh device, sign in, enter £2,250, Overview and Budget show £2,250 and nothing of Alex.

## 2. Guide position (light mode, 390 / 690 / 1100 / 1440)

Measured with Playwright, fresh device, overlays hidden:

| Width | Help button right edge | Result |
|---|---|---|
| 320, 360, 375 | inside | ok |
| 380, 385, 390, 393 | 403 | **13 px off screen** |
| 412, 430 | 404, 422 | ok |
| 600, 640, 690, 1100, 1440 | inside, pill with label | ok |

Spec:
- The topnav row must never exceed the viewport. Help button right edge is at most `100vw - 8px - env(safe-area-inset-right)`. Shrink or truncate the NW readout (`min-width:0`, `text-overflow:ellipsis`) before the buttons move; buttons keep a 34 px target.
- Help panel on phone (up to 600 px) is a bottom sheet, already `env(safe-area-inset-bottom)` padded. Add `env(safe-area-inset-left/right)` to the sheet and to the Feedback pill, which already has it. Landscape notch check at 844 x 390.
- Daylight: the Help `?` outline uses `--line2` on paper; raise it to the Daylight ink-at-60% border so it reads as a button. Teal `?` glyph passes; label is hidden under 600 px, so give the button an `aria-label` (present) and a visible 1.5 px border.
- Add a test: at widths 360 to 430 step 5, `#vi-help-btn` right edge is at most the viewport width, with and without a long NW value.

## 3. "My account"

What Settings already has: Account box (email, sign out, plan and tier buttons, manage or cancel), Cloud sync, Sign-in PIN, Privacy, Your data (download), Danger zone (reset, delete). So the content mostly exists. The gap is **findability and email change**.

- **Where:** a person icon at the right of the top bar on desktop, and **Account** as the first row of the phone More menu. It opens Settings scrolled to the Account box (no new page). Reuse the existing `#set-account`; do not duplicate it.
- **Account box order:** Email (with **Change email**), Plan and trial ("30-day free trial, 21 days left. You have not given a card" or "Pioneer, renews 4 Dec"), Billing ("Manage billing" opens the Stripe customer portal; before upgrading: "No card needed during the trial"), Sign-in PIN, Your data (Download), Delete my account. Reset financial data stays in the Danger zone.
- **Email change:** flows through `send-auth-email` code to the new address. Needs the server side to confirm it exists; if not, ship the entry and the plan, billing and data rows first and mark email change as "email hello@vault-it.co" until it does (checks with David).
- **Copy:** plain labels only. "Where is my billing?" answer sits in the box: *"We only ask for card details when your trial ends. Until then there is nothing to cancel."* Must match the real Stripe flow; David to confirm.

## 4. Wording

Income field and line labels (onboarding, Budget, Journey wizard, Settings):
- Field label: **Monthly take-home pay (after tax and pension)**. Hint: *"What lands in your bank account each month."*
- Budget group: **Money coming in**, line default name **Take-home pay**.
- Journey wizard (28685) already says "monthly take-home pay": keep; add the same hint.
- Seeded onboarding line name `Salary / take-home` (29076) becomes **Take-home pay**.

Pension line on the roadmap:
- If the person gave take-home pay, workplace pension is already out of it. The roadmap must not subtract a Pension expense unless the user added one. Default budget has **no** pension line; the row is optional and named **Extra pension you pay from take-home** with the hint *"Only if you pay into a pension from money you have already received. Workplace pension is taken before your pay lands, so leave it out."*
- Roadmap label wherever pension appears: **Extra pension (from take-home)**. Never "Pension" alone.
- Demo persona keeps its 190 pension line but renames to the label above, so the demo matches the rule.

## Light and dark check at 390 / 690 / 1100 / 1440

Only the Help button (above) failed. Welcome and login cards, the demo chip and the Feedback pill sit inside the viewport at all four widths in both themes and no page scrolls sideways (measured scrollWidth equals viewport). The login card on Daylight reads clean. Screenshots not committed (git-ignored `shots/`).

## Decisions (Pete, 7 Nov 2026, "1 yes 2 yes", taken as yes to the recommendations)

1. Couples: the "do you share bills" onboarding question ships now; the per-line "my share" toggle is v0.9.5.
2. Signed-out visitors land on an empty app with a **Try with sample data** button, not on Alex.

## Open for David

3. Can `send-auth-email` confirm a new address today (Change email)?
4. Billing wording ("no card until the trial ends") must match the real Stripe flow.
