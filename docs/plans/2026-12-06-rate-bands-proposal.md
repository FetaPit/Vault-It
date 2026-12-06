# Example rate bands: refresh proposal (Mortgage ready check, v0.97)

Owner, 6 Dec 2026 (via the exec assistant session): "Refresh rates first". No monthly repayment. Merge on hold.
Rule: never guess figures. `HB_RATE_BANDS` (src/app/house/mortgage.js, shared with the mortgage calculator) is **not changed** until the owner approves figures below.

## Status: not ready to approve
This cloud session cannot open the primary sources. www.rightmove.co.uk, moneyfactsgroup.co.uk, moneyfactscompare.co.uk, propertyindustryeye.com and theintermediary.co.uk all fail with a DNS error (the environment's network allowlist). The figures below come from web search summaries only, so none of them has been read from the source page.

## Today's table vs what search found

| Loan to value | Today (Rightmove, Oct 2025) | Found, Dec 2026 (unverified) | Source and date as the search reported it |
| --- | --- | --- | --- |
| up to 60% | 4.08% | not found | none |
| up to 75% | 4.37% | not found | none |
| up to 85% | 4.44% | not found | none |
| up to 90% | 4.67% | not found | none |
| up to 95% | 5.16% | 6.36% | Moneyfacts, December 2026 (via Property Industry Eye) |
| All, average 2-yr fixed | n/a | 5.45% | Rightmove current mortgage rates page, 5 Dec 2026 |
| All, average 2-yr fixed | n/a | 5.97% | Moneyfacts, 1 Dec 2026 |

Not used: Rightmove's remortgage page (4 Dec 2026, rates by Podium: 60% 5.03%, 90% 5.73%, 95% 6.11%). These are remortgage and product transfer rates, not home-buyer rates, and the search could not say which column was which.

Rates are clearly higher than the October 2025 table (the overall 2-year average is about 5.5% to 6.0% now), so the card's example rates are currently on the low side. The card already shows the date and says they may be out of date.

## Recommended source
Keep **Rightmove's average two-year fixed rate by loan to value** (same five bands as today, home-buyer rates, updated weekly):
https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/

## To finish (owner picks one)
1. Allow www.rightmove.co.uk for this environment. I then read the page, fill the table with the URL and date for each figure, and send it back for your yes.
2. Or paste the five 2-year fixed figures from that page, with its date. I then update `HB_RATE_BANDS` and its source line together, re-run the tests and send screenshots.

Search links used: https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/ , https://propertyindustryeye.com/mortgage-rates-hit-three-year-high-as-housing-market-pressures-mount/ , https://theintermediary.co.uk/2026/12/average-new-mortgage-rate-reaches-three-year-high-of-5-91-moneyfacts-finds/ , https://www.rightmove.co.uk/mortgages/guides/remortgage/current-remortgage-rates/
