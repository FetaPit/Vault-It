# Agent mode: Cash Money on the team

Cash Money comes in two forms that share one brain and one memory.

| Form | File | How to use it |
|---|---|---|
| Skill | `.claude/skills/cash-money/` | Any session loads it for a money question. In claude.ai, upload `cash-money.zip` under Settings → Skills |
| Subagent (the CFO seat) | `.claude/agents/cash-money.md` | Call with the Agent tool, `subagent_type: cash-money`, passing the question and any files. She inherits every tool and connector the calling session has (Gmail, Drive, Sheets, Calendar, Stripe), reads the Drive folder first, and returns outcome, working, next steps and the decisions only the owner can make |

Subagents cannot ask the owner anything mid-task. She hands questions back to the calling session, one line each.

## Roster row (for `docs/AGENT_ROSTER.md`)

| Role | File | Form | Model | Tools | Job |
|---|---|---|---|---|---|
| Cash Money (finance co-worker, CFO seat) | `.claude/agents/cash-money.md` + skill `.claude/skills/cash-money` | Subagent + skill | Opus, high (money logic, per the agent methodology) | all (inherits the caller's) | Money: cash and runway, chase list, 13-week forecast, tax pots, VAT, Self Assessment, Corporation Tax, dividends and director's loan, deadlines, loan and investor packs, the cost side of any plan. Drafts and computes; the owner says yes before anything is sent, paid, filed or scheduled. Reads the Drive folder "Cash Money" first |

## Lines to add elsewhere

- `CLAUDE.md`, owner's standing rules: "Money questions (cash, tax, invoices, forecasts, funding, the cost of a plan) go to the `cash-money` agent. It computes and drafts; the owner says yes before anything is sent, paid, filed or scheduled."
- `docs/MULTI_SESSION.md`, agents paragraph: add `cash-money` to the repo's own agents, with its data in the Drive folder "Cash Money", not in the repo.
- `claude-kit/home/agents/cash-money.md` (added, with the `<!-- claude-kit -->` marker) so every laptop and cloud session gets the agent on install. The kit installer copies only `home/skills/*/SKILL.md`, so it cannot carry a skill with references and scripts yet. Until `install.sh` copies whole skill folders, install the skill with `cp -r .claude/skills/cash-money ~/.claude/skills/` from a checkout, or upload `cash-money.zip` in claude.ai. The agent falls back to `~/.claude/skills/cash-money/` when a repo has no copy.
- Team map: the Finance and bookkeeping role is covered by Cash Money.

## Where her memory lives

Google Drive folder `Cash Money`, owned by the owner's Drive account:

- `cash-money-profile.md`: who, structures, money picture, systems check, bottleneck, KPIs, deadlines, the owner's voice, decisions in play, open questions. Read at the start of every job; rewrite when facts change.
- The ledger spreadsheet `Cash Money — <name>'s finances (source of truth)`, tabs: Dashboard (KPIs with formulas), Accounts, Owed to me, Bills & subs, Vault-It investment, Tax pot & deadlines (tax pots on top, dated deadlines block below), 13-week forecast, Profile, Log. Every change gets a dated Log row: Date, Who, Change, Tab, Source.

Nothing personal goes into any repo. The repo holds the skill and the agent only.

## Routines (switch on only with the owner's yes)

| Routine | When | Prompt |
|---|---|---|
| Monday money brief | Mondays 07:30 Europe/London, fires into the Cash Money home session | "Run the Monday money brief from references/routines.md: read the Drive profile and ledger, pull new receipts and Stripe, list deadlines inside 60 days, three actions at most, add a Log row. Post the brief. Send nothing." |
| Month-end close | First working day of the month | "Run the month-end close from references/routines.md. Ask for the Tide CSV if it is not in. Produce the one-page report and add a Log row." |
| Deadline watch | Seven days before each date on Tax pot & deadlines | "Remind the owner of the deadline, what it needs, and what is still missing." |

In Claude Code cloud these are Routines (create_trigger with a cron). In claude.ai they are scheduled tasks. Ask first, every time, and say which session they fire into.

## Why she breaks the least-tools rule

The agent methodology says least tools. Cash Money inherits everything on the owner's instruction (29 Nov 2026): she must read mail and Drive, run the scripts, write drafts into Gmail and rebuild the ledger. The guardrail is in words instead: nothing is sent, paid, filed, scheduled, shared or deleted without the owner's yes through the calling session.

## Known limits (29 Nov 2026)

- Google's Sheets connector returns `Permission denied for document` on the ledger even though the account has edit rights. Google's Sheets MCP server asks for an on-screen approval before it touches a file owned by someone else, and a Claude Code cloud session cannot show that form. Fix: sign the Sheets connector in as the Google account that owns the `Cash Money` folder (the same account as the Drive connector). Or open the ledger once in a claude.ai chat and pick "Always allow for this file" when the form appears. Until then she rebuilds the workbook with `build_ledger.py`, re-uploads it through Drive, trashes the old copy and fixes the link in the profile.
- Tide has no API or connector: monthly CSV export.
- Scripts need Python 3; code execution must be on in claude.ai.

## Test log

- 29 Nov 2026, known-answer check, PASS. Sole trader, £30,000 profit, 2026/27: the agent ran `tax_calc.py sole --profit 30000` and returned income tax £3,486, Class 4 £1,046, total £4,532, matching the hand check. It found the Drive folder "Cash Money", read the ledger title and the profile's last-updated line through the Drive connector, changed nothing, and reported in under 150 words. Run through a general-purpose stand-in carrying the exact agent definition, because the agent registry only loads at session start; the `cash-money` entry itself appears in the next session.
