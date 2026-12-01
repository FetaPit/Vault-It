---
name: vi-email
description: Write Vault·It emails in Pete's voice. The welcome flow for new beta testers, the monthly payday ritual, the build log, stalled sign up nudges and seasonal sends. Education and habit first, offer last. Use when the user says "welcome emails", "write the email", "newsletter", "payday email", "onboarding sequence", "win back", or "what do we send people after they sign up".
argument-hint: "[welcome flow | payday | build log | stalled | seasonal <moment>]"
---

# Vault·It email

Social finds people. Email keeps them.

This skill is ours. It comes from the five DTC Mode playbooks: every one of those brands uses email to teach and to keep a habit going, with offers a small part of the mix.

## Before writing

Read `marketing/brain/voice.md`, `proof.md` and `offers.md`. Re-read vault-it.co for the current price and trial wording.

## Who gets what

The sign up form has two tick boxes. Respect them.

| Email | Goes to |
| --- | --- |
| Confirm your address | Everyone, once |
| About their own trial and billing | Everyone on a plan |
| Tester emails: the welcome flow, build log, questions | People who ticked testers |
| News: payday ritual, seasonal | People who ticked news |

Every email has a way to leave the list.

## How they read

- From Pete, first person. Plain text feel, one picture at most.
- One job per email. One link.
- Subject lines under seven words, lower case feel, no tricks.
- 60 to 150 words. If it needs more, it is two emails.
- "Reply and I'll read it" is true. Use it.
- Ends with the compliance line.

## Welcome flow

For testers, after they confirm.

| # | When | Job | Subject |
| --- | --- | --- | --- |
| 1 | At once | The link, and what to do in the first five minutes. Made-up figures are fine | "you're in. start here" |
| 2 | Day 2 | Why I built it. Ask what they are saving for | "why I built this" |
| 3 | Day 5 | How the house works: bricks, levels, what one deposit does | "how the bricks work" |
| 4 | Day 9 | Your data, plainly. No bank login. Where it is stored. How to delete it | "what happens to your numbers" |
| 5 | Day 14 | The payday ritual. Ten minutes, five numbers | "ten minutes on payday" |
| 6 | Day 21 | What it costs, per day and as billed. What happens on day 31 | "what it costs, plainly" |
| 7 | Day 27 | Reminder: first charge on day 31, and how to cancel | "heads up: day 31" |

Email 7 is a courtesy that earns trust. It is sent to everyone on a plan.

Skip any email whose job is already done. If they have laid bricks, email 3 becomes "what your first bricks mean".

## Stalled

- **Signed up, not confirmed.** Nothing. The site promises one email to confirm and no more. Unconfirmed requests are deleted after 30 days.
- **Confirmed, no numbers after three days.** "Made-up figures are fine. Two minutes."
- **Numbers in, no house target.** "Pick a house. See what one brick costs."
- **Quiet for 30 days.** One email. "Still on the climb?" Then leave them be.

No guilt. No "we miss you".

## Payday ritual

Monthly, near the end of the month, to people who ticked news.

- Five numbers: what came in, what I owe, what I saved, what I own, bricks laid.
- One short tip that explains something. Never advice.
- One link: open the app.

## Build log

Every two weeks, to testers.

- What testers asked for.
- What got built.
- One question back to them.

This is the promise on the site, kept in public: tester feedback decides what comes next.

## Seasonal

Finance has real seasons. Use them instead of discounts.

- **January.** "Lay your first brick."
- **Before 31 December 2026.** Beta pricing closes. Say it with the date. Once, maybe twice. Not a countdown.
- **New tax year, 6 April.** Explain what resets. Every figure checked at gov.uk on the day and dated.
- **Payday.** Every month.

## Never

- Advice, or a recommendation of any product or provider.
- Urgency without a real date.
- A subject line that hides what the email is.
- A tester's story without written consent.
- Anything in an email that `vi-compliance` would stop in a post.

## Output

```
EMAIL: name, who it goes to, when
SUBJECT: ...
PREVIEW: ...
BODY:
...
LINK: ...
NEXT: vi-caption voice pass, then vi-compliance
```

Draft only. Nothing is loaded into an email tool or sent without Pete's yes.
