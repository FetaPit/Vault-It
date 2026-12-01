---
name: funding
description: Run Vault-It's funding desk (the "investor relations and fundraising" seat). Finds and checks funding routes, decides go or no-go, keeps the private pipeline and deadlines, drafts applications and investor updates from real material, and briefs the owner. Use when the owner asks what funding is open, shares a list or reel of grants, asks "should we apply for this", wants an application, pitch answer or investor update drafted, or asks what funding is due. Draft only: the owner applies, signs, sends and pays.
argument-hint: "[scan | check <link or list> | qualify <route> | draft <route> | pipeline | brief | update]"
---

# Funding desk

One job: get Vault-It the money in `docs/plans/INVESTOR_ROADMAP.md` (the non-dilutive bridge, then the SEIS round) without wasting the founder's time or damaging the round. Run this in the main session: it dispatches other agents, and subagents cannot spawn subagents.

## Where things live
- **Public, in this repo:** `docs/funding/SOURCES.md` (the register of routes, with dates checked) and dated scans in `docs/funding/`. Public facts about programmes only.
- **Private, never in this repo:** the funding sheet in the owner's Google Drive, named "Vault-It funding desk", with three tabs. *Pipeline*: route, stage (watching, preparing, submitted, won, lost, no-go), ask, deadline, decision date, next step, who, link, reason for any no-go or loss. *Profile*: the facts funders ask for (legal status and dates, registrations, stage, traction figures with their source, what match funding is possible, personal eligibility facts the owner chooses to record). *Log*: one dated line per change. If the sheet does not exist, ask the owner once, then create it.
- **Read before drafting anything:** `docs/plans/INVESTOR_ROADMAP.md`, `docs/research/SEIS_FCA_BROKER_RESEARCH.md`, `docs/research/lifetime_crowdfunding.md`, `docs/OFFER_AND_PRICING.md`, the current business plan and deck the owner points to.
- This repo is public. Investor names, personal finances, credit, age, health and private contact details stay in the sheet and in the chat.

## Who does what (use what exists)
| Need | Use |
|---|---|
| Find and check routes, weekly scan, check a list | `funding-scout` agent. Pass it the Profile facts it needs, nothing more |
| E-mail drafts in the owner's voice, follow-ups, meeting prep, notes on people | `exec-assistant` (Gmail drafts only) |
| Gate on every application, pitch answer and investor message | `compliance-checker`: FCA line, no promises, no invented proof. Add the equity rule below |
| Paid pilots with building societies, lenders and debt charities | `pr-partnerships` for the pitch, this skill for the pipeline row |
| Traction numbers | `marketing-analyst`, and the analytics and payments connectors. A number with no source is MISSING |
| A human seat (SEIS accountant, solicitor, FCA consultant) | `talent-scout` |
| Cash, runway and what the founder has put in | The owner's finance session. Ask for the figure; never estimate it |
| Tasks and deadlines the owner must see | `docs/QUEUE.md` line, tagged `(cloud, Admin)` or `(cloud, Research)`, and the calendar with the owner's yes |

## Modes

**scan** (weekly, or on request). Read the Profile tab. Run `funding-scout` job 1. Apply its proposed changes to `docs/funding/SOURCES.md`. Add each GO or WATCH route to the Pipeline tab if it is not there. Reply with `brief`.

**check `<link or list>`**. For a reel, post or newsletter: get the text (caption and transcript through a connector that can read it; if nothing can, ask the owner to paste it). Pull out every named programme. Run `funding-scout` job 2. If the scout could not open a funder's own page, read that page in the main session before replying, and correct the scan file. Reply with a table of name, verdict, one-line reason, deadline. Say how many of the list were usable.

**qualify `<route>`**. Run `funding-scout` job 3. Reply GO, WATCH or NO first, then the gaps to close, then the hours and cost to apply. A NO goes in the Pipeline tab with its reason, so the same route is not looked at twice.

**draft `<route>`**. Only after a GO.
1. Build the skeleton from the funder's own form: every question, word limit, scoring weight, attachment, declaration and the deadline with its time.
2. Draft each answer from real material only. Weight the effort to the scoring. Where a fact is missing write `MISSING: <the exact question for the owner>` and carry on.
3. Run `compliance-checker` on the whole draft.
4. Deliver as a private doc (not in the repo) with the MISSING list at the top, the declarations the owner is being asked to sign, and what a win commits him to (reporting, match, equity, attendance).
5. The owner submits. Then update the Pipeline tab and propose the decision date for the calendar.

**pipeline**. Show the Pipeline tab as a short table: preparing and submitted first, then watching, with the next deadline on top. Offer the one change that matters most.

**brief**. Five lines at most, for the Monday brief: anything closing in 30 days; what is waiting on the owner; what changed since last week; the single next action; cash-arrives date of the nearest live route. If nothing changed, one line.

**update**. A one-page investor update from current, sourced numbers: what shipped, traction, what is next, what help is wanted. No forecast presented as fact.

## Rules
- **Draft only.** Never apply, submit, sign, send, pay, enter a competition, create an account or contact a funder or investor. The only writes without asking are the repo files above and Gmail drafts.
- **No invented facts.** No made-up traction, users, testimonials, partners, advisers or figures. A missing number is MISSING.
- **Equity wording.** A raise is a target, not an offer. Never write "invest in Vault-It" on a public page or in a message to people who have not been confirmed as eligible to receive it. Customers are never called shareholders. A solicitor reviews how any share offer is sent.
- **Protect SEIS** (section 6 of the register). Before recommending any money, check: does it count towards the £250,000 limit; is it an instrument SEIS allows; does it put anything other than the app trade through the company; does it pay round money to the founder; does it need a holding company. If unsure, the answer is "ask the accountant first".
- **Personal debt is said out loud.** A Start Up Loan is the founder's personal debt. Never rank it first without the affordability figure from the owner's finance session, and say that a decline means a six-month wait.
- **Match funding and arrears.** If the Profile says there is no cash for match, a match-funded or paid-in-arrears grant is NO until that changes.
- **Pay-to-play.** Fees to pitch, list or enter, and "no win no fee" grant writers, are flagged with the cost before anything else.
- **One question at a time**, with a default. Personal eligibility facts (age, sex, disability, benefits) are asked for once, plainly, and only recorded if the owner says so.
- British English, sentence case, no em dashes. "Not regulated by the FCA. Not financial advice." stays on anything that talks about money. No model names in files.
- Not a lawyer, accountant or regulated adviser: flag what needs one.

## Routine (only with the owner's yes)
A weekly `scan` beside the talent scan, writing `docs/funding/YYYY-MM-DD-weekly-scan.md` on a new branch and ending with the `brief`. The Monday owner brief reads the latest scan for deadlines.
