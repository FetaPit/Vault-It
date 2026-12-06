# Example rate bands: refresh proposal (Mortgage ready check, v0.97)

Owner, 6 Dec 2026 (via the exec assistant session): "Refresh rates first". No monthly repayment. Merge on hold.
Rule: never guess figures. `HB_RATE_BANDS` (src/app/house/mortgage.js, shared with the mortgage calculator) is **not changed** until the owner approves figures below.

## Proposed figures (for the owner's yes)
Source: Rightmove, "Current mortgage rates", https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/ , page dated and updated 5 December 2026. Rates by Podium: the average across 95% of the market, for products with a fee of about £999. Home-buyer average two-year fixed rates. The exec assistant session read these from the page on 6 Dec 2026. This session cannot reach rightmove.co.uk, so it did not read the page itself.

| Loan to value | Today (Rightmove, Oct 2025) | Proposed (Rightmove, 5 Dec 2026) | Change | 5-year fixed, 5 Dec 2026 (reference only) |
| --- | --- | --- | --- | --- |
| up to 60% | 4.08% | 5.01% | +0.93 | 4.99% |
| up to 75% | 4.37% | 5.33% | +0.96 | 5.29% |
| up to 85% | 4.44% | 5.41% | +0.97 | 5.40% |
| up to 90% | 4.67% | 5.59% | +0.92 | 5.54% |
| up to 95% | 5.16% | 5.91% | +0.75 | 5.89% |

On a yes: `HB_RATE_BANDS=[[60,5.01],[75,5.33],[85,5.41],[90,5.59],[95,5.91]]`, its comment set to "Rightmove, Dec 2026", and `HB_RATE_SOURCE='Rightmove, December 2026'`. The card and the mortgage calculator both pick up the new rates. Golden figures in `tests/test_v097_mortgage_ready.js` and any calculator tests that use these rates get updated, then the named tests are re-run and new screenshots are sent.

## Earlier search (superseded)
Web search alone gave only partial figures from other sources (Moneyfacts 95% 6.36%; overall 2-year average 5.45% Rightmove and 5.97% Moneyfacts). The table above replaces them.

## Recommended source
Keep **Rightmove's average two-year fixed rate by loan to value** (same five bands as today, home-buyer rates, updated weekly):
https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/

## To finish
The owner says yes (or changes) the proposed figures above. Until then nothing in the app changes.

Search links used: https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/ , https://propertyindustryeye.com/mortgage-rates-hit-three-year-high-as-housing-market-pressures-mount/ , https://theintermediary.co.uk/2026/12/average-new-mortgage-rate-reaches-three-year-high-of-5-91-moneyfacts-finds/ , https://www.rightmove.co.uk/mortgages/guides/remortgage/current-remortgage-rates/
