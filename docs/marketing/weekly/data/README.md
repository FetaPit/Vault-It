# Weekly data exports

Drop the owner's exports here so the Sunday review can use real numbers. Without them every figure in the review is `MISSING:`; nothing is estimated.

## What to drop, and when
Export the closed Monday to Sunday window and name files `YYYY-MM-DD-<channel>.csv` (the Sunday's date), for example `2026-11-29-instagram.csv`.

| File | Source | Fields wanted |
|---|---|---|
| `YYYY-MM-DD-instagram.csv` | Instagram Insights (once the account exists) | posts, reach, saves, shares, comments, profile link clicks |
| `YYYY-MM-DD-linkedin.csv` | LinkedIn page analytics (Vault-It.co page, Premium: visitors, engagers) | posts, impressions or reach, reactions, comments, shares, custom CTA clicks |
| `YYYY-MM-DD-tiktok.csv` | TikTok analytics | posts, views, saves, shares, comments, link clicks |
| `YYYY-MM-DD-signups.csv` | Waitlist data or PostHog the owner approves | confirmed sign-ups per `utm_source` (instagram, linkedin, tiktok, newsletter), plus `utm_campaign` and `utm_content` if held |

## Rules
- Same closed window for every channel, so channels compare like with like.
- Screenshots of the insights screens are fine if CSV is not offered; name them the same way.
- No personal data about individual sign-ups: counts only.
- UTM scheme: `docs/marketing/UTM.md`.
