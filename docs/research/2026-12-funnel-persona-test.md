# Funnel persona test, 6 December 2026

> **This is synthetic feedback.** Six invented people, played by AI agents, reacted to screenshots and page text. It is a guide for what to fix and what to ask real people. It is **not evidence** of how real users behave, and must not be used in decks, posts or claims ("testers said…").

Owner ask (6 Dec 2026): "deploy ideal target market agents to test our funnel once built". Build tested: `v097/social-funnel` at cc0dd51 (`/ig`, `/tt`, `/li` redirect to `/sign-up` with `utm_source` / `utm_medium=bio` / `utm_campaign=bio`; the line under the headline swaps by `utm_source`). No app code changed.

## Method
- `npm run build:site`, `dist/landing` served locally by a small Node server that reuses the worker's own `socialTarget()` for the three redirects. Not the real worker, no Cloudflare.
- Pre-installed Chromium, phone (390 px, touch) and desktop (1100 px), for each of `/ig`, `/tt`, `/li`. Captured: first screen, scroll screens, page text, layout shift, sideways scroll, outside requests, the email form.
- **Nothing was sent to the live service.** Every outside request was blocked; the `waitlist-join` call was intercepted in the browser and answered with a stub. No email, no Supabase.
- Personas built from the audience brief (`marketing/brief-dec-2026`: `.agents/product-marketing.md`, `docs/marketing/PILLARS.md`) and `docs/research/family_personas.md` for realistic incomes and household shape (invented individuals, not the Ashworths). One fresh subagent per persona saw only its own channel's screenshots and page text, and reported in character. A neutral observer pass (me) checked the measurable things.
- Screenshots: `shots/funnel-test/` (git-ignored). Page text per path: `shots/funnel-test-text/`. Raw measurements: `shots/funnel-test/report.json`.

## Limits
- Agents are not people. They read all the text; real visitors skim. They overrate how well they read small print and underrate impatience.
- They saw about the first seven screens plus the form (mobile pages are about 12,000 px tall) and the full text. The longer lower sections were judged from text only.
- Static screens: the 3D house was not played with, so how it feels to use is untested. No real network speed, real phones or in-app browsers (Instagram, TikTok and LinkedIn open links in their own browser, which can differ).
- Local server, no Turnstile check, no real Stripe or app hand-off. Everything after the page (app sign-up, plans, card) is untested.
- One run each. Agents lean towards agreeing with each other; the repeated points below are partly an echo of the same text.

## Personas
| # | Who | Channel and device | Audience |
|---|---|---|---|
| 1 | **Chloe**, 26, Leeds renter, £29k, £3,100 saved, small overdraft, confident with apps, burnt by a free trial before | Instagram, iPhone 390 px | Deposit |
| 2 | **Devinder**, 38, Wolverhampton team leader, two kids, £14k on cards, overdraft and car finance, low confidence, older Android, ashamed of the debt | Instagram, Android 390 px | Debt |
| 3 | **Jade**, 22, Cardiff retail supervisor, lives with mum, £22k, £800 saved, short attention, TikTok native | TikTok, Android 390 px | Deposit |
| 4 | **Marcus**, 31, Birmingham self-employed driver, irregular income, £9,500 on cards and a catalogue account, missed payments, hates being judged | TikTok, large Android 390 px | Debt |
| 5 | **Ruth**, 52, money coach at a Sheffield debt charity, judging whether she could mention it to clients, professionally sceptical | LinkedIn, work laptop 1100 px | Debt (as adviser) |
| 6 | **Tom**, 35, Bristol QA engineer, £18k of a £30k deposit target, reads privacy notices, uses email aliases, distrusts "we never see it" | LinkedIn, phone 390 px on a train | Deposit, privacy-wary |

## Neutral observer pass (measured)
| Check | Result |
|---|---|
| Redirects | `/ig`, `/tt`, `/li` each land on `/sign-up?utm_source=instagram\|tiktok\|linkedin&utm_medium=bio&utm_campaign=bio`. Pass. |
| Channel line | Swaps correctly: IG "Saving for a deposit? Watch it build your house."; TT "Watch your deposit turn into a house, one brick at a time."; LI "Debts, savings, deposit and net worth on one map. Built in the UK, no bank login." Pass. |
| UTMs reach the buttons | All nine "start" links carry `utm_source/medium/campaign` and a position in `utm_content`. The form post carries `utm` too. Pass. |
| Sideways scroll | None at 390 or 1100 (`scrollWidth` = `clientWidth` on all six). Pass. |
| Shifting layout | Layout shift 0.000 to 0.007. Pass. |
| Load | Local, so only indicative: 140 to 430 ms to load; about 58 KB of page before images. Real mobile timings untested. |
| Bad email | "Please check your email address. It doesn't look complete." Clear. |
| Good email (stubbed) | The form posts with `source: sign-up`, the utm block and `marketing: false`, then goes to `sign-up/thanks` ("Nearly there: check your inbox… Tap Confirm my place… deleted after 30 days"), FCA line present. Pass. Screenshot `thanks-m390.png`. |
| Outside host | `fonts.googleapis.com` (Syne, DM Sans, Share Tech Mono) is requested by the landing page. Check the privacy notice names it; the beta-client test only covers the app. |
| FCA line | In the footer and on the thanks page. Not on the first screen or near the buttons. |
| Contradictions in copy | "START FREE" (mobile header, sticky bar) vs "START 30 DAYS FREE" and "Your card is taken now". "30 days free" label vs card up front. Two different "nothing is charged" lines for two different routes. See fixes 1, 2, 5. |
| Footer naming | "PT Live Design" everywhere. The brief says Vault-It Ltd (17616791) was incorporated 3 Dec. See fix 8. |
| Brief vs page | The brief's action is "Join the beta list" (email only). The page's loudest action is the card trial. See fix 1. |

## Per-persona notes (in character, shortened)
**1. Chloe (IG, deposit).** Gets it in five seconds ("that's me, overdraft and deposit"), likes that the price is up front and the house toy. Would play with the house, not the button. The bold "Your card is taken now… To cancel, email hello@vault-it.co" is the free-trial trap she was burnt by; email-only cancel makes her nervous. Header "START FREE" with no mention of a card "feels slightly sneaky". Would take "Email me the link", but only because she spotted it on the first screen; otherwise she would have missed it. Confused by "one-payment licence", Level 3 "(coming)" sold in Pioneer, and beta vs after-beta prices. Likes the founder note and the honest "not end-to-end encrypted".

**2. Devinder (IG, debt).** The headline lands ("that's me") but "debt to owning your home outright" feels a long way off. First screen is mostly words, nothing shows his £14k going down. Jaw tightens at the card line. Taps the house toy, not the button. The house calculator (£1.5M manor, £120k) "feels for somebody else". Founder story is about "contributions" and "value I owned", which sounds like investments, not cards. Wants a line near the top: "Start with your debts, see your finish date, no card needed." Would use "Email me the link", but later and only if he scrolled to the bottom.

**3. Jade (TT, deposit).** Likes the colours and "Watch your deposit turn into a house, one brick at a time" (the one line she understood). Two paragraphs of grey text before anything to do. Would tap the house demo and the £80K/£120K buttons, not the gold button. "Card" on the first screen makes her go "nope, not yet"; email to cancel "feels like a gym". Reads the "salted, peppered hash" section as noise. "START FREE" in the corner reads to her as no card; "sneaky". Too many prices (Vaulter, Pioneer, beta, after beta). Wants to see the house with her own £800.

**4. Marcus (TT, debt).** Debt tower in "Net worth in 3D" (red, "Debt down £1,000") is the first thing that speaks to him, but it is halfway down. Cannot find "how long till I'm clear" (one line, far down). Feels judged by property sizes; wonders "is it a debt app or a house game?". Card line is "how I got stung before"; sticky bar nags. Nothing about missed payments or credit files; wants to be told it does not judge. Would use the email route, if curious.

**5. Ruth (LI, adviser).** The yellow trial button is the loudest thing; her heart sank at the card line: no card means a closed door for many clients, and forgetting day 30 is a real harm. Email-only cancel "is a hurdle; signing up is one click, cancelling should be too". No signposting at all to free debt help (StepChange, MoneyHelper, Citizens Advice; none appear on the page). Streaks and XP could pressure people in crisis. "Debt payoff plan" could be read as advice on priority vs non-priority debts. Likes: FCA line honest but wants it higher; honest data wording; unticked marketing box. Would leave an email; would **not** recommend to clients until there is a no-card route and signposting.

**6. Tom (LI, privacy-wary).** Respects "It is not end-to-end encrypted". Distrusts "we never see it" on cards (standard Stripe, but the exact phrase he is wary of). "We do not sell your data, and these pages carry no ad trackers" says "these pages": what about the app? "From paid plans only" does not rule out sharing. Wants the named third parties and who at the company can see his numbers. Would use an alias for the email route; notes the pre-ticked "Send me the link… and tips" box is marketing in disguise. "Your PIN stays unreadable": is there real two-step sign-in? Checks Companies House for the Lincoln address.

## Ranked fix list
Severity: **High** = likely to lose or mislead many visitors, or a rule problem. **Medium** = clear friction. **Low** = polish. Wording is a suggestion for the owner to approve, not a decision.

| # | Sev | Issue | Evidence | Suggested wording or change | Real-user check |
|---|---|---|---|---|---|
| 1 | High | The brief says the action is "Join the beta list" (email only), but the page leads with the card-first trial. Every persona said no to the card and would take the email route, and several said they only noticed it because of one small line or the bottom form. | `ig-m390-1-fold.png`; `ig-m390-form-filled.png` (form at the very bottom of a ~12,000 px page); owner decides which action the social links should push | Owner decision. If the social goal is the list: make "Email me the link" a real second button beside the hero button (not a text link), and move the form up under the house demo. | Compare list-signups per visitor with the form at the bottom vs under the hero, from `/ig`, `/tt`, `/li`. |
| 2 | High | "START FREE" in the mobile header and the sticky bar reads as free with no card; the card is taken at the same time. Four personas called it sneaky. Desktop header already says "START 30 DAYS FREE". | `ig-m390-1-fold.png`, `ig-m390-2-scroll.png` (header and sticky bar) | Use the same words everywhere: "START 30 DAYS FREE", and in the sticky bar "30 days free, then £3.99 a month. Card needed." | Ask 5 real visitors, before they tap: "What do you think this button does, and what will it ask you for?" |
| 3 | High | Email-only cancellation next to a card-up-front trial. Named as the main hesitation by all six, and by the charity adviser as a harm risk. | `ig-m390-1-fold.png` ("To cancel, email hello@vault-it.co") | Owner and product decision (not a copy fix): self-serve cancel in the app, or at least say "Cancel by replying to any email or from Settings" only if true. Until then say how fast the reply is. Check this matches the Stripe and terms setup and the FCA/consumer-rights position before changing. | Ask real trial users how they expected to cancel, and time a cancel request. |
| 4 | High | No route for people who cannot or will not give a card, and no free debt-help signposting. The charity adviser would not recommend it; two debt personas felt the page is for people already ahead. | `li-d1100-1-fold.png`; text search: no StepChange, MoneyHelper or Citizens Advice anywhere on the page | Add one calm line near the debt copy: "If you are struggling to pay your bills, free help is at MoneyHelper and StepChange." (check names and links with the owner). A no-card route is an offer decision for the owner. | Show the page to 2 or 3 real debt advisers or charity volunteers and ask what they would change before mentioning it. |
| 5 | Medium | Debt audience is not spoken to early: the hero and first screen talk about "owning your home outright"; the debt-down view is halfway down; the debt-free date is one line in a list; the founder note is about "contributions". | `ig-m390-2-scroll.png` (house first); the LI persona text; Devinder, Marcus | Channel line for debt visitors (once the funnel has a debt link): "See your debts, a payoff plan and a debt-free date, then your deposit." Move the "Net worth in 3D" red-to-green view up. Add a debt line to the founder section. | Run 5 real people in debt through "What would you do first, and what do you think this is for?" |
| 6 | Medium | Privacy wording gaps the privacy-wary and the adviser both spotted: "these pages carry no ad trackers" (what about the app?), "we never see it", who can see the data, third parties not named on the page, PIN vs real sign-in. | `li-m390` text, section "Your money, your data, plainly" | Must stay true to the code and the privacy notice (`docs/BETA_RUNBOOK.md`). Add one line per question or a "Who can see my data" link; do not paraphrase the approved security sentence. | Ask 3 privacy-minded people to read it and say what they still do not believe. |
| 7 | Medium | The FCA line is only in the footer (and thanks page). Adviser and a persona wanted it higher. The brief says it must show on anything about money. | `li-d1100` text; observer table | Repeat "Not regulated by the FCA. Not financial advice." in small text under the hero button (check against the sticky bar). | n/a (compliance). |
| 8 | Medium | The page says "PT Live Design" in the header text, footer and thanks page. The brief says Vault-It Ltd (17616791) was incorporated on 3 Dec. Visitors who check Companies House will not find PT Live Design for the product. | Footer text in all six text files | Owner decision on when to switch, and the privacy notice and terms must change at the same time. | n/a |
| 9 | Medium | Prices and plans overwhelm skimmers: Vaulter, Pioneer, beta vs after-beta, monthly vs yearly, "Level 3 (coming)" sold in Pioneer, "one-payment licence offer" in the marketing tickbox with no explanation, and "You choose your plan in the app" beside a "£3.99" button. | `ig-m390` pricing section; Jade, Chloe, Ruth | Hero copy only says "£3.99 a month after 30 days"; move the plan table below the form. Explain or remove "one-payment licence offer" in the tickbox. Mark "(coming)" clearly or take it out of the price list. | A/B or a 5-person "what will you be charged and when?" test. |
| 10 | Low | The hero is two paragraphs before anything to do; the house demo, the brand's best asset, is below the fold on both screens. | `ig-m390-1-fold.png`, `li-d1100-1-fold.png` (no house visual in the first screen) | Show the still house (or a looping clip) in the hero; shorten the paragraph. | Scroll-depth and tap data from the first real week. |
| 11 | Low | "Saving for a deposit?" (IG line) is a question about a personal situation, and the brief bans personal-attribute hooks like "Are you in debt?". Probably fine for a deposit, but the owner should confirm. | `ig-*` text | Owner decision. If changed: "Watch your deposit build your house." | n/a |
| 12 | Low | Gamification worries (streaks, XP, levels) for people in crisis; "Manor house £1.5M" and "Delete the mortgage" feel remote. | Ruth, Marcus, Devinder | Lead with the smaller house presets (£80k flat, £120k terrace) as the default demo; say streaks are optional if they are. | Ask real debt-first users how they felt about streaks. |
| 13 | Low | `fonts.googleapis.com` request from the landing page. | `report.json` `ext` | Check it is named in the privacy notice, or self-host as the app does. | n/a |

## What a real-user test would confirm
- Fixes 1, 2, 9, 10: unmoderated first-click tests with 5 to 8 people per audience from a real `/ig`, `/tt` or `/li` link, on their own phones, with real in-app browsers. Look at taps and time to first tap.
- Fixes 3, 4: short calls with 2 to 3 debt advisers and 5 people with real unsecured debt, recruited through a charity partner; ask what stops them starting a card trial.
- Fix 6: three privacy-conscious readers asked to find anything they do not believe.
- After launch: list-signup rate per channel, confirm rate (double opt-in), and tap on the card button vs the email button, by `utm_source`. Treat those, not this file, as evidence.

Method note for next time: run the agents on a real build (preview URL) and the app sign-up and plans screen too, since the card wall is where these personas said they would drop out.
