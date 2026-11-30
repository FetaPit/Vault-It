# Brief: beta prices run to 28 February 2027

Owner decision, 30 Nov 2026: the beta discount runs to the end of February 2027, not 31 December 2026. After it, Pioneer yearly goes to **£79.99** (not £59.99). The other after-beta prices stay as they are.

This is a production change, so it goes through the normal route: a branch off `brand-rollout`, tests, then the owner releases. Do it before any outreach email is sent.

## Stripe (checked 30 Nov 2026, live account)

| Link | Charges | Now | Action |
|---|---|---|---|
| `annual` (dRm3cp…) | Pioneer yearly £49.99 | On | Keep on to 28 Feb |
| `annual_trial` (3cI14h…) | Pioneer yearly £49.99, 30 days free | On | Keep on to 28 Feb |
| `annual_after_beta` (cNidR3…) | Pioneer yearly £59.99 | Off | Keep off. No subscriptions on it. Optional: archive price `price_1TdPyB9mgKf6HntyvjViAMQg` |
| `pioneer_year_after` (cNi00d…) | Pioneer yearly £79.99, 30 days free | Off | Switch on 1 Mar 2027 |
| Other after-beta links (Vaulter £5.99/£49.99, Pioneer £9.99, Lifetime £199) | | Off | Switch on 1 Mar 2027 |
| Beta links (Vaulter £3.99/£39.99, Pioneer £5.99, Lifetime £99) | | On | Switch off 1 Mar 2027 (was 1 Jan) |
| Business card no-card trial (`marketing/card-trial/`) | £3.99 beta, £5.99 after | Off until released | 1 Mar 2027: beta card link off, £5.99 card link on |

## Code changes

Same switch moves every beta price (Vaulter, Pioneer and Lifetime), because the app has one beta date.

1. `src/app/paywall/stripe-config.js`
   - line 51: `var VI_BETA_ENDS_ON = '28 February 2027';`
   - line 52: `var VI_BETA_OPEN = Date.now() < Date.parse('2027-03-01T00:00:00Z');` (UTC midnight is UK midnight in March)
   - lines 20, 49 and the RETIRED comments: change "31 Dec 2026" / "1 January 2027" to "28 Feb 2027" / "1 March 2027"
2. `landing.html`
   - line 328: "(until 28 February 2027)"
   - line 406: "while the beta is open until 28 February 2027"
3. `tests/test_plan_tiers.js` lines 97 and 98: expect `'28 February 2027'` and `2027-03-01T00:00:00Z`
4. Rebuild `index.html` from `src` with the usual build step (6 matching lines are embedded there). Never hand edit the embedded block.
5. Search once more for `31 Dec` and `2027-01-01` in `privacy`, `terms` and `recover.html`, and any tester emails or Resend templates that quote the date.

Do not touch `tests/test_011.mjs` or `tests/test_015.mjs`: their `2027-01-01` dates are subscription fixtures, not the beta end.

## Check before release

- Plan cards show "Beta price until 28 February 2027, then £79.99 a year" for Pioneer yearly.
- `bash scripts/run-tests.sh all` green.
- Phone check of the plan wall in Night and Daylight.

## Tell existing testers

Anyone told "until 31 December" gets a longer discount, which is good news. One line in the next tester email is enough.
