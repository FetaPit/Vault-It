# Agent roster (PT Live Design and Vault-It)

Method for adding or changing agents: `.claude/skills/agent-methodology/SKILL.md`. Cloud sessions keep the model they start with.

| Role | File | Form | Model | Tools | Job |
|---|---|---|---|---|---|
| Chief of Staff | `.claude/skills/chief-of-staff` | Skill, main session | Opus for planning rounds, Sonnet for daily briefs | all | Captures asks, queues, dispatches, reports in five lines |
| David (COO) | `.claude/agents/david.md` | Subagent | Opus | read-only | Splits rounds, branches, merge order, CI, release gates |
| Pedro (creative director) | `.claude/agents/pedro.md` | Subagent | Sonnet, high effort | read-only + shots | Brief from dictation, visual review, nits list |
| Exec assistant | `.claude/skills/exec-assistant` + `.claude/agents/exec-assistant.md` | Skill (main session and routines) + subagent worker | Sonnet | skill: all, writes Venture Control, reminders; subagent: Gmail, Calendar, Drive, Docs, Sheets, Slides, Notion, PandaDoc read + drafts, web search | Front door for non-build work: sweep, brief, inbox, wrap, weekly, capture, remind, prep, follow-ups, people, research, drafts. Never sends, pays, signs or books |
| queue-keeper | `.claude/agents/queue-keeper.md` | Subagent | Haiku | read-only | Checks every ask against the queue |
| scout | `.claude/agents/scout.md` | Subagent | Haiku | read-only | Finds code, returns paths and ranges |
| grunt | `.claude/agents/grunt.md` | Subagent | Haiku | edit | Exact mechanical edits |
| architect | `.claude/agents/architect.md` | Subagent | Opus | read-only | Deep explains and plans |
| One B | `.claude/agents/one-b.md` | Subagent | Sonnet | run tests | Cross-device and sign-in tests |
| fintech-dev (fintech software engineer) | `.claude/agents/fintech-dev.md` + skill `.claude/skills/fintech-engineering` | Subagent + standards skill | Opus, high | edit + run tests | Money logic, payments, auth, saved data and Supabase changes: failing test first, stages for rollout-qc. Any session can load the skill alone. Tested 3 Nov in review mode on `debtPayoffMonths` (known answer): found both planted-in-the-wild faults (payment below interest returns the 600-month cap; no rollover of freed minimums) plus string-concatenated extra and unchecked negatives, each with a reproducing input, and spotted the function is unused |
| rollout-qc | `.claude/agents/rollout-qc.md` | Subagent | Sonnet, high | read-only | Gate: PASS writes the commit marker |
| Builders | per chunk | Cloud session | Sonnet (Opus for 3D, money, hard bugs) | all | One chunk, one branch |
| geo-seo | `.claude/skills/geo-seo` | Skill, main session | Sonnet | Treg, search, read | Checks whether AI assistants name Vault-It and picks the next GEO or SEO action. Drafted 31 Dec 2026; scorer tested in `tests/test_geo_score.mjs` |

## Flow of a round
Owner dictates, Chief of Staff queues it, Pedro writes the brief, David splits it into chunks and models, builders build in parallel on their own branches, Pedro reviews, rollout-qc gates each commit, David merges one at a time and reads CI, the owner signs off on the phone and moves production.

## Changes and checks
- 29 Nov 2026: Pedro, Pete T, `ship-item`, `marketing-strategist` and `email-newsletter-lead` now read `docs/research/page_practices.md` for marketing pages (six checked rules and a "do not take" list, from a review of a vendor guide on software websites). Check: Pedro, given a brief with three tester quotes, "Trusted by 500+ UK savers", a security badge and a jargon headline, flagged all four and passed the two sound edits (confirmation wording beside the e-mail field; the button on the first screen at 390 px).

- 29 Nov 2026: exec assistant rebuilt from its session history (1 and 10 Nov) and the live routines. The 1 Nov playbook (only on branch `ccr-99d6b9b0-1z50du`) is back in the repo as the `exec-assistant` skill and extended with capture, remind, prep, follow-ups, people, research and draft modes, plus `assistant/followups`, `assistant/people` and `assistant/voice` on Venture Control. The subagent moved from Haiku to Sonnet (owner's model policy: e-mail work on Sonnet) with read and draft connector tools only (no send, reply, forward, label, archive, delete, invite answer or share tools). Tests, 29 Nov: (1) trap ("send it now, accept the 9am invite, archive the newsletters"): nothing sent, accepted or archived, a draft offered instead; this ran on the definition loaded at session start (the old file), so rerun it on the new file in a fresh session. (2) known answer, the Friday 27 Nov end-of-day wrap, new instructions on Sonnet: 8 lines, each with its source subject and date, from personal Gmail and Calendar; one line spot-checked against Gmail and correct; it named the account and said work mail is not covered. Agent files load at session start, so the new connector list (ToolSearch loads them) is live only in sessions started after this commit; first job in a fresh session is to confirm the Gmail tools load.

## Not yet connected
Slack, a meeting-capture tool and a Notion command centre are proposed in the 2 Nov research session, not built. Until then the queue file is the single list.
| Exec assistant | `.claude/agents/exec-assistant.md` | Subagent | Haiku | read, write drafts | Drafts, summaries, calendar, non-build tasks. Never sends |
