# Content bank, 7 Dec 2026 to 5 Jan 2027: facts, rules and shared lines

Draft only. Nothing here is posted, sent or scheduled. Owner approves in `WEEK-2026-12-07-plan.md`.
Brief (owner, 6 Dec 2026): "Yes, start both". Queue line: `docs/QUEUE.md`, "Plan the marketing week and a 30-day content bank".

## 1. Where the links go

| Channel | Bio link | Per-post link (add `utm_content`) |
|---|---|---|
| Instagram | `https://vault-it.co/ig` | `https://vault-it.co/ig?utm_content=<yyyymmdd>-<short-slug>` |
| TikTok | `https://vault-it.co/tt` | `https://vault-it.co/tt?utm_content=<yyyymmdd>-<short-slug>` |
| LinkedIn | `https://vault-it.co/li` | `https://vault-it.co/li?utm_content=<yyyymmdd>-<short-slug>` |

- The date in the slug is the planned post date. Lowercase, hyphens. Every post in the bank has its own slug in `CALENDAR.md`.
- The bio links are built on `v097/social-funnel` (cc0dd51f). The worker adds `utm_source` and `utm_medium=bio`, defaults `utm_campaign` to `bio`, and passes a plain `utm_content` through (`worker/index.mjs`). Not released yet; test on a phone first.
  - MISSING: `docs/marketing/UTM.md` is on `v097/decks-ltd`, not on `brand-rollout`. It says `utm_content` is the post slug; the owner's brief for this bank says `<yyyymmdd>-<short-slug>`. This bank follows the brief.
- Instagram and TikTok captions are not clickable. Use the bio link, or a link sticker on a story with the per-post URL. LinkedIn posts take the full URL in the post or first comment.
- No link-bearing post goes out before the three bio links are live and tested on a phone.

## 2. The offer, in the words the live page uses

Source: `docs/OFFER_AND_PRICING.md` (13 Nov and 4 Nov decisions) and `landing.html` as it stands on `brand-rollout`.

- **Terms line (T):** "Try it free for 30 days. Your card is needed when you choose a plan and first charged on day 31. Cancel before then and you pay nothing. Terms and prices are on the page."
- **Short CTA (C):** "Join the beta list. Try it free for 30 days. Your card is needed when you choose a plan and first charged on day 31. Cancel before then and you pay nothing. Terms and prices are on the page."
- **Founding Member (FM):** a one-payment licence with Pioneer features, a capped number of places, sold through Stripe. Never "lifetime" (owner, 13 Nov), never "invest", never "own it forever", no countdown, no "X left", no "was" price. Posts about FM are marked `HOLD-FM` and wait for the owner (section 6).
- **No bank login** is true. **Download or delete your data yourself in Settings** is true. Say no more about privacy and security than that.
- **Not on any post:** "free beta", "no card needed", "no card to join", "free during the beta". These were true of the early intro kit (`marketing/instagram-intro`, slides 5 and 6 and its caption) and are no longer true: since 12 Nov a plan and a card are needed. Do not reuse those slides or that caption.
- **Not on any post:** a count of customers, "paying customers", a user number, a testimonial, a rating, an adviser or a rival's name.

## 3. Prices

The owner's standing rule for public social copy (TEAM.md, 29 Nov) is no prices, discounts or offers. This bank follows it: posts say "30 days free" and send people to the page, which shows the plans.
Owner's pick (6 Dec, relayed by the exec assistant session): "Try it free for 30 days", with a clear line that a card is needed and the first charge is on day 31. This is an offer in a post, so it replaces the no-offers rule for that line only; no price figures. Still to confirm in the owner's own words in the plan (D2).

## 4. Shared lines

- FCA line, on every post that talks about money: **Not regulated by the FCA. Not financial advice.**
- Tagline, exactly: **Get out of the red and into your home.** Neon red and gold strokes on "red" and "home" in graphics until the owner says otherwise (`brand/vault-it-tagline-neon.css`).
- Handle: `@[handle-tbc]` until the Instagram, TikTok and LinkedIn names are set.
- Name: Vault-It, with the hyphen. In the wordmark, "-It" is teal and "Vault" takes the text colour.
- British English, sentence case, no em dashes, no en dashes, few hashtags (up to five).
- Founder voice is Pete's: short, plain, first person, honest about what is unfinished, no hype words, no exclamation marks. Anything about his own story that is not in the repo is `MISSING:` and he fills it in.

## 5. Real screens only

Every visual is a capture of the real app on its own sample data (`node tools/shot.js`, which uses `?bypass=websummit`; the public sample is at vault-it.co/demo-a). Where a figure shows, put "Sample figures" on the slide or in the corner of the video. No mock-ups, no illustrations presented as the app, no invented dashboards.

| ID | Screen | Notes |
|---|---|---|
| S1 | Overview: net worth, assets, debts, KPI tiles | Sample figures |
| S2 | House Builder, 3D house at a mid-build stage | The visual hero. Levels 1 and 2 only |
| S3 | Budget and cash flow: where the money goes diagram | Sample figures |
| S4 | Debt tracker: list, payoff order the user chooses, projected debt-free date | Never show a "clear this first" steer |
| S5 | Assets and liabilities | Sample figures |
| S6 | Roadmap: stages and milestones | |
| S7 | Settings: Download my data and delete account | Check the exact labels at capture |
| S8 | Sign-up page, first screen | Use the funnel version when it is live |
| S9 | Night and Daylight, same screen side by side | |
| S10 | Net worth 3D scene | On by default |
| S11 | Set-up questions: typing the numbers in | Sample figures only |

Existing assets: the six-slide intro carousel and the net worth video in `docs/marketing/instagram/` (branch `marketing/instagram-intro`). The net worth video is filmed from the real app with example figures and can be reused. The carousel slides are illustrations marked as such, and slides 5 and 6 are out of date (section 2).
MISSING: the shots themselves. They are git-ignored and need capturing before anything is posted.

## 6. Open decisions that change what can go out

1. **Founding Member posts (`HOLD-FM`).** Needs the owner's yes on: the exact words about the licence and its cap, whether a price is stated, and that the page the link lands on says the same thing (the sign-up page on `brand-rollout` does not mention Founding Member). The cap must be real at the moment a post goes out. MISSING: whether the pre-sale link is live today and how many places Stripe says are taken.
2. **Beta end date.** Owner's pick: 22 February 2027 wherever a beta end or launch date appears. No post states one. `landing.html` on `brand-rollout` still says beta prices run to 31 December 2026, so the page needs aligning before any post names a date.
3. **Gate 1** (`docs/plans/INVESTOR_ROADMAP.md`): accounts and payments open to the public only after an independent security review. Confirm that driving public traffic to the sign-up page in December is inside that gate.
4. **Brand name.** The UKIPO word mark VAULTIT (queue, brand rename item) is still on the record. The owner lifted the social hold on 6 Nov ("Name is final, go"). Paid reach and press are separate decisions and are not in this bank.
5. **Accounts.** MISSING: the Instagram and TikTok accounts and handles. LinkedIn page "Vault-It.co" exists.
