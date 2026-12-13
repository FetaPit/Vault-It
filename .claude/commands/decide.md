---
description: Run a detailed multiple-choice round for the owner, with enough context to decide
argument-hint: "[topic, or leave blank for everything waiting on the owner]"
---
Run a decision round for the owner. Topic: $ARGUMENTS (blank = everything waiting on him).

1. Gather what is waiting: docs/QUEUE.md "Waiting on the owner", open PRs (`gh api repos/fetapit/vault-it/pulls`), drafts waiting to be sent, replies due, child sessions blocked on an owner answer (list_sessions, list_events), and decisions parked in docs/DECISIONS.md. Check each is still open; drop anything already answered or done.
2. Rank by what unblocks the most work, then by deadline. Take at most 4 questions per round, most important first.
3. For each question use AskUserQuestion with:
   - a question that stands alone (the owner may only see the dialog): name the item, its status and the date it matters;
   - 2 to 4 options, a recommended one first, each description giving what happens next, who does it, what it costs or risks, and whether it can be undone;
   - "Other" is added automatically, so no catch-all.
4. Facts only. Mark anything unverified. Never invent figures or partner/investor claims. Keep investor, adviser and deal names out of the public repo.
5. After the answers: do what was chosen within the standing rules (never send, release, deploy, merge to production or change shared Supabase without the owner's explicit yes in his own words), add queue and decisions lines, and report in one short paragraph, outcome first. Anything he skipped stays on the waiting list.
