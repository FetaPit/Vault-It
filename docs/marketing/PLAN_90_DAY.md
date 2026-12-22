# Vault-It 90-day marketing plan (draft v1)

Written Sunday 29 Nov 2026 by the scheduled weekly run. DRAFT for owner approval. Nothing is posted, scheduled or sent.
Inputs: `docs/marketing/TEAM.md`, `docs/OFFER_AND_PRICING.md` (positioning only), `docs/research/page_practices.md` (checked 29 Nov 2026), `docs/research/B2B_ROUTE_TO_MARKET_QUESTIONNAIRE.md`, `docs/marketing/reels/2026-11-29-agent-tower.md`.
Labels: **Fact** (in the repo or the owner's answers), **Hypothesis** (to test), **MISSING** (we do not have it).

Note on tools: `.agents/product-marketing.md` does not exist yet, so the `product-marketing` step has not been run. This plan works from the repo docs. Run `product-marketing` next and reconcile.

## 1. Goal
- **Fact (owner):** grow the beta list to **1,000 confirmed subscribers** in 90 days, via vault-it.co/trial or the sign-up page, double opt-in.
- Window: **Mon 30 Nov 2026 to Sun 28 Feb 2027** (13 weeks).
- "Confirmed" means the person clicked the e-mailed link. Unconfirmed sign-ups do not count.
- MISSING: current confirmed subscriber count (baseline). Read it from the `waitlist-join` table (migration 009), excluding rows marked `legacy`. Without a baseline, the weekly targets below are shapes, not promises.
- MISSING: whether `vault-it.co/trial` is live. The repo shows the sign-up page at `vault-it.co/sign-up` (also `/`); no `/trial` route was found in `worker/` or `tools/build_site.js`. Confirm before any link goes in a bio.
- Required pace if the baseline is zero: about 77 confirmed a week, about 11 a day (arithmetic: 1,000 / 13 weeks). **Hypothesis:** organic social alone at about 5 posts a week may not reach this. The repo's own sizing (`OFFER_AND_PRICING.md` section 4) says ads should recruit testers and learn, with organic growth for the list. Paid is off for now (see section 8).

## 2. Positioning
**Fact (from `OFFER_AND_PRICING.md`, public-safe parts only):**
- One line: Vault-It puts your debts, savings, house deposit and net worth on one honest map, and turns every pound you put towards your deposit into bricks on a 3D house.
- You type the numbers in. No bank login. Built in the UK. Free while it is in beta.
- Tagline: **Get out of the red and into your home.**
- Call to action everywhere: **Join the beta list.** Email only.
- It describes a tool, not a result. No outcome promises.

**Why it is different (internal only, no competitor names in public):** the house that builds is something we have not seen elsewhere (hypothesis: verify before saying "only" or "first" in public; use "a house that builds as you save" instead).

## 3. Audience
| Group | Their problem in plain words | What Vault-It shows them |
|---|---|---|
| UK renters saving a deposit | The deposit feels far away and the number does not move. | Each pound saved becomes a brick on a house. |
| UK people paying down debt | Debt feels like a fog. You cannot see the end. | Debts, savings and net worth on one map, and a way from debt to keys. |

Rules for both: lead with the reader's problem in plain words (reading age 11 to 13), one action, and a link page that says the same as the post (`page_practices.md` rules 3 and 6).
Meta-safe: never address a personal attribute ("Are you in debt?", "Struggling with money?"). Talk about the tool and the goal ("Saving for a deposit? Watch it build your house.").
MISSING: any real audience research (interviews, tester language). Customer language must come from real testers with written permission. Until then use the founder story.

## 4. Pillars (propose, keep stable)
Full text in `docs/marketing/PILLARS.md`. Four working pillars:
1. **The house that builds** (the product hook; real screens of the 3D house).
2. **Debt to keys** (the journey; one map from debt to deposit; tagline).
3. **No bank login, built in the UK** (trust: you type the numbers in; UK-built; privacy notice true to the code).
4. **Build in public** (founder posts, the agent tower, what is shipping).

Decision for the owner: the standing brief names five pillars (the house that builds, debt to keys, no bank login, built in the UK, build in public). This plan merges "no bank login" and "built in the UK" because the run brief asked for 3 to 4. Reply yes to merge, or no to keep five.

## 5. Channel order and cadence
**Fact (owner):** Instagram first, LinkedIn second, TikTok third. About 5 approved posts a week.

| Channel | Per week | Role | Formats |
|---|---|---|---|
| Instagram | about 3 | Main brand-led channel. Visual proof of the house. | 1 reel, 1 carousel, stories (counted as one slot) |
| LinkedIn | about 2 | Founder voice and page credibility. Mainly build in public. | 1 founder text post, 1 page post |
| TikTok | repurposed | Same reel, no extra production. | Reel re-cut, native captions |

- MISSING: Instagram account and handle are not created. Use `@[handle-tbc]` in all drafts. No Instagram post can go out until the owner creates the account. Highlight covers and profile picture are already rendered in `docs/marketing/instagram/out/`.
- Every link carries UTMs per `docs/marketing/UTM.md`.
- Best times: **Hypothesis** (general starting points, not our data): Tue to Thu, 18:30 to 19:30 UK. MISSING: our own account insights.
- Owner approves in one weekly doc, about 10 minutes on Monday. Posting is by hand or through an official tool he approves.

## 6. Phases
Weekly counts are targets to test, not forecasts. Set real numbers once the baseline exists.

### Phase 1: Set up and first proof (weeks 1 to 3, 30 Nov to 20 Dec)
- Goal: account live, profile and highlights done, 9 to 15 posts out, sign-up page tested end to end on a phone.
- Weeks: W1 launch the profile and tower reel; W2 the house carousel and "no bank login" stories; W3 first real-screen walkthrough reel.
- Must finish: handle created; `/trial` confirmed; double opt-in tested from an Instagram link with UTMs; baseline recorded.
- Learn: which hook gets saves and link taps. Read the numbers on each Sunday.
- Early page tweak: one change at a time (`page_practices.md`).

### Phase 2: Find what works (weeks 4 to 8, 21 Dec to 24 Jan)
- Goal: double down on the top two formats; start a weekly rhythm; grow the list week on week.
- Note: Christmas and New Year. Hypothesis: lower reach week of 21 Dec and 28 Dec; January "fresh start" interest may help a saving-towards-a-home story. Use the story, not a resolution hook promising results.
- Add: LinkedIn founder series (build in public), one page post a week.
- Beta-list newsletter: first send only to confirmed, marketing-consented subscribers (`NEWSLETTER.md`).
- Review point at end of week 8: halfway check against the 1,000 goal. Decide whether to ask the owner about a small paid test (only if trademark view allows and Resend is upgraded).

### Phase 3: Push for 1,000 (weeks 9 to 13, 25 Jan to 28 Feb)
- Goal: repeat winners, invite sharing from confirmed subscribers (a real "send to a friend saving for a deposit" ask, no incentives that read as a price or offer), creator or partner outreach after the trademark view.
- Add TikTok volume if reels repeat well.
- Week 13: wrap-up review, report the final count against 1,000, write the next 90 days.

### Weekly rhythm (all phases)
- Sun: analyst review, strategist themes, leads draft, compliance gates, CMO assembles `weekly/YYYY-MM-DD-plan.md`.
- Mon: owner approves. Tue to Sat: posts go out. `CALENDAR.md` tracks status.

## 7. Themes by week (first four, then rolling)
| Week | Dates | Theme | Pillar |
|---|---|---|---|
| 1 | 30 Nov to 6 Dec | Meet Vault-It: the house that builds, and who builds it | House that builds, Build in public |
| 2 | 7 to 13 Dec | You type the numbers in: no bank login | No bank login, built in the UK |
| 3 | 14 to 20 Dec | Debt to keys: one map | Debt to keys |
| 4 | 21 to 27 Dec | Quiet week: behind the scenes, thank-you to the beta list | Build in public |
| 5 to 8 | 28 Dec to 24 Jan | Rotate pillars; repeat best format | all |
| 9 to 13 | 25 Jan to 28 Feb | Best performers, "share with a friend", progress notes | all |

## 8. Hard constraints (carry-over and what no longer holds)
- **Paid reach and press wait** for the trademark and attorney view (owner, 6 Nov; name is final). Organic only.
- **No paid ads yet** also because Resend is on the free plan (100 e-mails a day, shared with sign-in codes; `OFFER_AND_PRICING.md` section 7). Still holds.
- **No prices, discounts or offers in public copy.** Say "free while it is in beta" and "Join the beta list". Nothing from the tester or founding tiers appears in any post, story, caption or bio. Note: the sign-up page promises testers a first look at founding-member pricing; that is a promise to honour in e-mail, not to advertise.
- **Flag, no longer holds:** `OFFER_AND_PRICING.md` section 1 describes the old "Watch your deposit build your home, brick by brick" copy and mentions the "first look at founding-member pricing" line. Use the tagline and "house that builds" instead, and keep founding-member language out of social. Also the file shows several tier and price changes (31 Oct, 4 Nov); none are used here.
- **Flag, parked:** the B2B route questionnaire (12 Nov) is questions only and holds no figures. B2B (lenders, brokers) is **out of scope for the 90 days**; no B2B content, no affordability claims ("25% more into affordability" has no evidence).
- FCA line: "Not regulated by the FCA. Not financial advice." visible on every post that discusses money, including carousel last slides, reel end cards and captions.
- No guarantees, no competitor names, no invented quotes, numbers or users. Tester quotes only with written permission.
- Real screens only for app visuals.
- Hashtags: avoid outcome tags (debt-free, savings challenge).

## 9. What to stop (or not start)
- Stop leading with the AI tower for the renter audience. It is a build-in-public asset (founders). Keep it to about one post in four.
- Do not start paid ads, a TikTok-only content line, or influencer or press outreach before the trademark view.
- Do not start any new analytics tool or outside host without the owner's yes and a privacy notice update.
- Do not post stats, "users" counts, testimonials or review counts we cannot prove.
- Do not use "Are you in debt?" style hooks, "pay off your debt fast", or "get a mortgage" promises.
- Do not chase daily posting. About 5 a week, consistently.

## 10. Measurement
- Sign-ups by `utm_source` and `utm_campaign` from the stored first-touch tags (no pixels).
- MISSING: baseline subscribers, confirm rate (expect 27 to 54% not to confirm, per the repo's sourced note, so the form count must run above 1,000 to reach 1,000 confirmed), account insights, link-tap data.
- Weekly: posts out, link taps, saves, shares, sign-ups, confirmations. All MISSING until the first week runs.

## 11. This week (week 1: Mon 30 Nov to Sun 6 Dec)
Theme: **Meet Vault-It: the house that builds, and who builds it.**

### Instagram (about 3)
1. **Reel, Wed 2 Dec, 18:30 UK:** "My AI team has a tower" (agent tower draft at `docs/marketing/reels/2026-11-29-agent-tower.md`). Build in public. Needs Pete to film and confirm counts.
2. **Carousel, Fri 4 Dec:** "Watch your deposit become a house", 6 slides of real app screens (Overview, house builder), problem first, last slide has the FCA line and "Join the beta list". Reuse covers in `docs/marketing/instagram/out/` after the owner confirms they show real screens.
3. **Stories, Sat 5 Dec (3 frames):** "No bank login: you type the numbers in" with a poll "Which would you track first? Deposit or net worth", link sticker to the sign-up page. FCA line on the frame that mentions money.

### LinkedIn (about 2)
1. **Founder text post, Tue 1 Dec:** why a solo founder built a house that grows as you save (the founder story), ending with "Join the beta list" in the first comment. MISSING: the founder's own words and origin story; Pete to supply two or three true sentences.
2. **Page post, Thu 3 Dec:** the Vault-It page introduces the beta in plain words, one real screen, link to the sign-up page with UTMs. FCA line in the post.

### TikTok (repurposed)
- Repurpose the **agent tower reel** after the owner approves it, re-cut with native captions and no link in the video (bio link only). Hypothesis: this reel suits founders more than renters; if the owner prefers, swap to a real-screen house reel for TikTok and keep the tower for LinkedIn. `docs/marketing/instagram/out/networth-01.mp4` is a rendered candidate; MISSING: confirmation it uses real screens.

All drafts above are outlines. Full captions go into `docs/marketing/weekly/2026-11-29-plan.md` after `compliance-checker` runs.

Compliance: no prices, discounts or offers; "free while it is in beta" only; no guarantees, competitor names, invented numbers, quotes or users; FCA line required on money posts; British English, sentence case, no em dashes; handle is `@[handle-tbc]`; no paid reach or press before the trademark view. Not yet run through `compliance-checker`.
