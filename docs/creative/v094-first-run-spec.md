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

## Questions for Pete

1. Couples: ship the "my share" toggle in v0.9.4, or note it for v0.9.5? (Recommend 0.9.5, with the one question in onboarding now.)
2. Should signed-out visitors still land on the Alex demo, or on an empty app with a "Try with sample data" button? (Recommend the button: less confusing, and honest.)
3. Email change: is `send-auth-email` able to confirm a new address today? Needs David.
4. Billing wording ("no card until the trial ends") must match Stripe. Confirm.
