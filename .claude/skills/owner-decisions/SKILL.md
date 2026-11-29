---
name: owner-decisions
description: Gathers every open question that waits on the owner (the "Waiting on the owner" section of docs/QUEUE.md, open items that say they wait for the owner, and hand-backs from other sessions) into one short list, newest first. Use at the start of an owner check-in, when the owner asks "what do you need from me", and before the coordinator sends the owner a batch of questions. Read-only.
---

One list, so the owner answers once instead of being asked in ten places.

## Steps
1. File sources. Run `node scripts/queue-report.js decisions` (add `--limit 40` for more). It reads `docs/QUEUE.md` only and never edits it. Dates come from the text of each line; undated lines sort last.
2. Session hand-backs (when the tools exist; skip quietly if not). Use `mcp__claude-code-remote__list_sessions` with `mine: true`, then `list_events` with `kinds: ["result"]` for sessions whose `status_bucket` is `blocked` or `review_ready`. Keep only a final message that asks the owner something. Add each as a line: date, session title, the question in one sentence.
3. Merge and drop duplicates (a hand-back that is already a queue line counts once, with the queue line number).
4. Output, nothing else:
   - A numbered list, newest first, max 15 lines, each one line: `date · item · the exact question or unlock`. Longer lists end with "N older, ask for the rest".
   - Group a question that blocks other work above the rest only when the queue says so ("blocks ...").
   - Last line: how many are over 14 days old.

## Rules
- Never answer for the owner, never tick or move a queue line. Moving a line from Open to Waiting is for the main session, with the owner's word.
- A question has an answer the owner can give in a word or a choice. If the line is a task for the owner ("create the account"), say "do:" not "decide:".
- Quote figures and names as the queue has them. Invent nothing. British English, no em dashes.
- Items with `[~]` or `[ ]` filed under "Waiting on the owner" are work items, not questions; the report skips them. Mention them once as "misfiled" so queue-keeper can move them.
