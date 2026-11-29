---
name: marketing-week
description: Run the weekly Vault-It marketing cycle: review last week, plan this week, draft Instagram, LinkedIn and TikTok posts, gate with compliance, and produce ONE review doc for the owner. Use on the Sunday routine or when the owner says "plan the marketing week".
---

# Weekly marketing cycle (draft only)

Read `docs/marketing/TEAM.md` first. Nothing is posted, sent or scheduled by this skill.

1. Run the `queue-keeper` agent once with "weekly marketing cycle"; obey a STOP.
2. `marketing-analyst`: write `docs/marketing/weekly/<date>-review.md` from whatever numbers the owner has put in `docs/marketing/weekly/data/` (create the folder if missing). Missing numbers are `MISSING`, never estimated.
3. `marketing-strategist`: this week's themes against `PLAN_90_DAY.md` (create it on the first run).
4. In this order: `instagram-lead` (about 3 posts), `linkedin-lead` (about 2), `tiktok-lead` (repurposes reels). `video-scriptwriter`, `visuals-designer`, `email-newsletter-lead` and `community-manager` as needed.
5. `compliance-checker` on every draft. FIX goes back to the author, once. ASK goes to the owner.
6. `marketing-cmo` assembles `docs/marketing/weekly/<date>-plan.md` from `TEMPLATE-plan.md` and updates `CALENDAR.md` with status `draft`.
7. Reply to the owner in under 100 words: file path, count of posts per channel, anything needing a decision.

Rules: British English, no em dashes, no prices, no guarantees, no competitor names, FCA line visible, handle placeholder `@[handle-tbc]` until the account exists.
