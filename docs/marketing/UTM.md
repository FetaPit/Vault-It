# Social links and UTM tags: the scheme the marketing team uses

Written 6 Dec 2026 for the lead funnel (owner: "Build the lead funnel for links from insta tik tok and linkedin"). Code: `worker/index.mjs` (`socialTarget`), tests: `tests/test_worker_social_routes.mjs` and `tests/test_signup_page.js`.

## The three bio links (put these in the profile, nothing else)

| Channel | Bio link | Lands on | Tags added for you |
|---|---|---|---|
| Instagram | `vault-it.co/ig` | `vault-it.co/sign-up` | `utm_source=instagram` `utm_medium=social` `utm_campaign=bio` |
| TikTok | `vault-it.co/tt` | `vault-it.co/sign-up` | `utm_source=tiktok` `utm_medium=social` `utm_campaign=bio` |
| LinkedIn | `vault-it.co/li` | `vault-it.co/sign-up` | `utm_source=linkedin` `utm_medium=social` `utm_campaign=bio` |

Type them without `https://` where the app allows it. They are redirects (302), so a link can be changed later without touching a profile.

## Telling posts apart: `utm_content`

Add `?utm_content=<post-name>` to a bio link used in one post or story, or to a pinned comment:

`vault-it.co/ig?utm_content=reel-deposit-bricks`  `vault-it.co/tt?utm_content=clip-03`  `vault-it.co/li?utm_content=post-founder-story`

- Plain characters only: letters, digits, `-` `_` `.` `+` `|` and spaces, up to 100. Lower case, hyphens, no spaces is the habit to keep.
- Name it `<format>-<topic>` (`reel-`, `story-`, `carousel-`, `clip-`, `post-`). One name, one post. Do not reuse a name for a different post.
- Anything else on the link (click ids, `utm_source`, `utm_campaign`) is dropped on purpose, so a mistyped link cannot change the channel in the reports.

## When you need a different campaign (a push, a competition, a paid boost)

The short links always say `campaign=bio`. For anything else build the full link by hand:

`https://vault-it.co/sign-up?utm_source=instagram&utm_medium=social&utm_campaign=<campaign>&utm_content=<post-name>`

| Tag | Allowed values | Notes |
|---|---|---|
| `utm_source` | `instagram`, `tiktok`, `linkedin` (organic and paid social). Others: `email`, `poster`, `qr`, `meta` (Meta ads) | The channel. Only the first three change the hero line on the page. |
| `utm_medium` | `social` (organic posts and bio), `paid` (ads), `email`, `print` | Never `Social` or `social-media`. |
| `utm_campaign` | `bio` (the three short links), then a short name such as `founding-dec`, `beta-launch` | Lower case, hyphens. Write new names in the table below before use. |
| `utm_content` | the post name above | Optional. |

Campaign names in use: `bio` (always on). Add yours here when you start one.

## What happens to the tags

1. The visitor lands on the sign-up page. The page keeps the tags for that tab (first touch wins, so a later link in the same tab does not overwrite them). It also changes the one line under the headline for `instagram`, `tiktok` and `linkedin`; every other source sees the normal line.
2. The "Start 30 days free" buttons carry the tags into the app (`app.vault-it.co/?utm_source=...`), with `utm_content` as the post name (or the button's position when no post name was given).
3. The "Email me the link" form sends the tags with the request. `waitlist-join` stores `utm_source`, `utm_medium`, `utm_campaign` and `utm_content` on the beta list row (migration 009, already applied; first touch is kept if the same address joins twice). Only the origin of the referring site is stored, never the full address. No click ids (`fbclid`, `ttclid`, `li_fat_id`) are kept.
4. A row is a lead once the person clicks the confirm link (`status = 'confirmed'`). Until then it is pending and is deleted after 30 days.

## Reading the funnel (owner or the Supabase connector, read only)

```sql
select utm_source, utm_medium, utm_campaign, utm_content,
       count(*)                                        as sign_ups,
       count(*) filter (where status = 'confirmed')    as confirmed_leads,
       count(*) filter (where marketing_consent)       as can_email_offers
from public.waitlist
where utm_source in ('instagram','tiktok','linkedin')
group by 1,2,3,4
order by confirmed_leads desc;
```

Visits (the top of the funnel) are not counted anywhere yet: the privacy notice names no analytics service, so the page sends no event. The page has a marked hook (`window.viTrack`, in `landing.html`) for `trial_click` and `lead_submitted`. To switch on PostHog (or anything else) the owner first agrees it, the privacy notice and the Worker's content security policy name it, and only then is it wired into that hook. Until then, count visits from the platforms' own link-click numbers and compare them with the sign-ups above.

## Rules that stay

Truth rule: no invented testimonials, member counts, scarcity or reference prices in any post that links here. Prices are the ones on the page and in `docs/OFFER_AND_PRICING.md`. Keep "Not regulated by the FCA. Not financial advice." in anything that talks about money.
