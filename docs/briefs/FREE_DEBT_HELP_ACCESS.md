# Free debt help access (v0.97)

Owner, 3 Dec 2026: "for those coming for debt advice, engaging in debt advice, such as Step Charity or National Debt Line, they can use the tool for free, but just the dashboard, budgeting and debt tabs. The rest are gated for advertised on the free app, but gated. So the next step up would be Volta [Vaulter] subscription."
Decided 3 Dec (multiple choice): **partner code** to unlock it; **no card**.

## What the person sees
- Plan wall: under the plan cards, "Getting help from a debt charity? Enter the code they gave you." One field, one button. No card, no Stripe.
- A good code opens Overview, Budget and Debt Tracker. Every other tab stays in the nav with a lock. Opening one shows "Vaulter unlocks this" and the Vaulter card.
- Settings shows "Free debt help access, via <partner>".
- A wrong or switched-off code says so plainly. Nothing is ever deleted; Download my data keeps working.

## Server (migration 022, first written as 016; live 016 to 021 are the release line's: the owner's yes before it is applied, then app release)
- `partner_codes`: code, partner name, active, created. Nobody in the browser can read or list it.
- `profiles.free_access` (partner name) and `free_access_at`. The browser cannot write them (added to `profiles_paid_guard`, as with `tier`).
- `redeem_partner_code(code)`: signed-in callers only; checks an active code; sets the two columns; returns the partner name. Limits attempts per account so codes cannot be guessed.
- A paid plan always wins over free access. Switching a code off does not remove access already given (owner can change this).
- Codes to seed are the owner's call (e.g. `STEPCHANGE`, `NATDEBTLINE`), created switched off until a charity agrees.

## App
- `viPlanAnswer`: on plan (paid) -> open; `free_access` set -> new state `free` -> wall down, locked tabs.
- One list of free tabs: `overview`, `budget`, `debt`. Locks use the brand book lock icon; main tab icons stay as they are.
- `VI_PAID_COLS` gains `free_access` (older servers: the column is missing, so nobody gets free access by accident).

## Tests
- pglite migration test: good code, wrong code, switched-off code, too many tries, browser write blocked, paid plan wins.
- Browser test: wall shows the code field; `free` state opens the three tabs and locks the rest at 390 and 1100; no card asked; `test_beta_client`, `test_copy`.

## After it ships
- Press kit pricing and Q&A: free access for clients of partner charities, by code. The StepChange and National Debtline emails offer them a code.
- `docs/OFFER_AND_PRICING.md`: a "Decided by Pete (3 Dec 2026)" section.
