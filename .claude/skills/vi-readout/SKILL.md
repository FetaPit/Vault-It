---
name: vi-readout
description: Read Vault·It's content and funnel numbers in plain English and say what to make more of, what to stop and the two things to change next week. Judges every post against our own median, finds where a reel lost people, tracks the path from view to plan chosen and logs winners to the brain. Use when the user says "how did we do", "read my insights", "weekly readout", "explain these numbers", "what's working", or on a Friday.
argument-hint: "[paste insights, or point at the account]"
---

# Vault·It readout

Our numbers, against our own baseline, with two actions. Not twelve.

Adapted from Ootto's analytics-readout and content-audit (MIT, see `marketing/NOTICE.md`).

## What to bring

Paste the week's insights per post, or use a connector that can read them: views, reach, non follower share, three second hold or retention curve, average watch time, saves, shares, comments, follows, link clicks. Plus the funnel table from `vi-lead-loop` and confirmed emails and plans chosen from the site.

Every number must come from what was pasted or pulled. If it is not there, say so. Do not estimate.

## The readout

1. **The number that matters.** One per goal.

| Goal | Watch | Ignore |
| --- | --- | --- |
| Reach | Three second hold, non follower views | Likes |
| Save | Saves per reach | Views |
| Share | Shares per reach | Comments |
| Follow | Follows per reach | Views |
| Lead | Keyword comments per view, then link clicks | Everything else |

2. **Against our median.** Every post as a multiple of our own median for that format. A winner is three times or more. A flop is a third or less. No outside benchmarks, no "industry average".
3. **Where it broke.** If there is a retention curve: a drop by 3 seconds is the hook, around 10 to 15 is the middle, at the end is the ask. Name which.
4. **The funnel.** Views, keyword comments, DMs, clicks, confirmed emails, plans chosen. Name the biggest drop.
5. **Two actions.** The two that would move the number in point 1.
6. **What this cannot tell us.** Small samples, one week, anything missing. "Not enough signal" is a valid answer.

Under about 20 posts, treat everything as a hint, not a finding.

## Log it

After the readout:

- Winners and flops go into `marketing/brain/winners.md`, with the first three seconds described and the reason.
- Update the median row.
- A pattern goes under "Patterns we have earned" only when three posts support it.
- New objections and phrases from comments go to `marketing/brain/audience.md`.

Then `vi-calendar` weights next week towards what won.

## Monthly

Once a month, a wider look:

- Each pillar: over served or under served, against what it earned.
- Each series: keep, fix or stop.
- The keyword: still pulling comments per view, or tired.
- Email: opens, clicks and replies per email in the welcome flow. Which one loses people.
- Trial to paid at day 31, once there is data.

## Output

```
WEEK OF [date]: one line verdict

WINNERS: post, multiple, why
FLOPS: post, multiple, what broke, the one change
FUNNEL: the table, biggest drop named
TWO ACTIONS:
1. ...
2. ...
CAN'T TELL: ...
SAVED TO THE BRAIN: ...
```

Judge selling posts on replies, clicks and plans chosen. Judge reach posts on hold and non follower views. Never mix the two.
