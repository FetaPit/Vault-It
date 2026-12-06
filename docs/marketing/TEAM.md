# Vault-It marketing team: brief, guardrails and weekly cycle

Set up 29 Nov 2026 from the owner's questionnaire answers (three rounds). Queue item: "End-to-end marketing team: Instagram, then LinkedIn, then TikTok growth".

## The brief (owner's answers)
| Question | Answer |
|---|---|
| Channel order | **Instagram, then LinkedIn, then TikTok** |
| 90-day goal | **Beta sign-ups: grow the list to 1,000 subscribers**, routed to vault-it.co/trial (double opt-in) |
| Audience | UK renters saving a deposit; UK people paying down debt |
| Publishing | Draft, then **schedule only on the owner's yes** (official tools only, never private endpoints) |
| Brand | **Vault-It**, handle placeholder `@[handle-tbc]` |
| Volume | About **5 approved posts a week** (Instagram about 3, LinkedIn about 2, TikTok repurposed from reels) |
| Voice | Mix: brand-led visuals plus occasional founder posts, mainly LinkedIn |
| Formats | Short video / Reels, carousels, stories and community replies (text posts for LinkedIn) |
| Off limits | Earnings or savings guarantees; competitor attacks; price or discount claims |
| Always | "Not regulated by the FCA. Not financial advice." wherever money is discussed (standing rule) |
| Work lives in | The repo (`docs/marketing/`) plus **one weekly review doc** the owner approves in one go |
| Run | **Scheduled weekly routine** drafts next week's plan every Sunday; agents also run on demand |

## The team (12 agents, `.claude/agents/`)
| Agent | Does | Model |
|---|---|---|
| `marketing-cmo` | Runs the weekly cycle, assembles the review doc | Sonnet |
| `marketing-strategist` | Positioning, pillars, 90-day plan | Sonnet |
| `instagram-lead` | Channel 1: carousels, reels, stories, post timing | Sonnet |
| `linkedin-lead` | Channel 2: founder and page posts, Premium features | Sonnet |
| `tiktok-lead` | Channel 3: repurposed short video | Sonnet |
| `video-scriptwriter` | Reel and TikTok scripts, shot lists | Sonnet |
| `visuals-designer` | Slides, covers, thumbnails from real screens | Sonnet |
| `community-manager` | Reply and comment drafts (owner pastes them) | Sonnet |
| `email-newsletter-lead` | Beta-list newsletter and welcome, sign-up routes | Sonnet |
| `pr-partnerships` | Creator, press and partner shortlists and pitches | Sonnet |
| `marketing-analyst` | UTMs, weekly review, MISSING data | Sonnet |
| `compliance-checker` | Read-only PASS / FIX / ASK gate on every draft | Sonnet |

## Weekly cycle
1. **Sunday (scheduled):** `marketing-analyst` writes the review of the last week; `marketing-strategist` sets themes; channel leads draft; `compliance-checker` gates; `marketing-cmo` assembles `weekly/YYYY-MM-DD-plan.md`.
2. **Owner (Monday, about 10 minutes):** read the one doc, tick yes or no on each post.
3. **After yes:** the owner posts by hand, or schedules through an official tool he has approved. Status goes in `CALENDAR.md`.
4. **Following Sunday:** the numbers feed the next cycle.

## Tools
- **marketing-skills plugin** (Corey Haines, MIT): `product-marketing`, `marketing-plan`, `content-strategy`, `social`, `video`, `emails`, `analytics`, `launch`, `public-relations`, `community-marketing`.
- **Creator skills** (owner's download, 29 Nov 2026, installed in `.claude/skills/`): `creator-content-week`, `creator-ig-profile`, `creator-carousel`, `creator-reel-script`, `creator-hook-lab`, `creator-comment-replies`, `creator-analytics-review`, `creator-virality-scan`. Prompt-only, no outside calls; each carries a Vault-It rules footer. Channel leads may use them; the compliance gate still applies.
- **Instagram Agent Skill** (Jake Schincariol, MIT, optional): `/ig-plan`, `/ig-reel`, `/ig-carousel`, `/ig-caption`, `/ig-reply`, `/ig-comment`. Draft-only. The owner reviews the repo before it is installed. Not yet installed.
- **proyecto26 Instagram plugin:** not installed. It uses private endpoints against Instagram's terms; decision pending on the owner's explicit yes, test account first.

## LinkedIn Premium (owner screenshots, 29 Nov 2026)
Company Page Premium on "Vault-It.co" (renews 5 Dec 2026): who's visited, who's engaged, auto-invite content engagers (On), expanded invite to follow, custom call to action, competitor insights, service requests, verification badge, custom testimonial, credibility highlights, Premium badge, enhanced brand presence. Personal: Sales Navigator, InMail credits, analytics. Details in `.claude/agents/linkedin-lead.md`.

## Open decisions (owner)
- **Brand name and trademark** (UKIPO word mark VAULTIT; `docs/QUEUE.md`, Waiting on the owner): public campaigns, paid reach and press wait on this. Organic drafts can continue with a placeholder.
- Instagram account and handle not yet created.
- LinkedIn Premium renewal on 5 Dec 2026: keep or drop after the first month's page analytics.
- Auto-invite is On: keep?
- Whether to install the Instagram Agent Skill after the owner has reviewed it.

## Guardrails every draft must pass
No guarantees, no competitor attacks, no prices or discounts, FCA line visible, real screens only, no invented quotes, numbers or advisors, British English, sentence case, no em dashes, Meta-safe copy (no personal-attribute hooks like "Are you in debt?"), paid or gifted content labelled.
