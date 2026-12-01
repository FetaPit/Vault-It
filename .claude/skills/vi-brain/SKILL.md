---
name: vi-brain
description: Vault·It marketing memory. Recalls voice, real proof, audience words and past winners from marketing/brain before any content is written, and saves what was learned when the session ends. Use at the start of marketing work, or when the user says "wrap up", "save this session", "remember this", "what did we decide about", or "pick up where we left off".
argument-hint: "[recall <topic> | wrap up | remember <fact>]"
---

# Vault·It brain

The brain is `marketing/brain/` in this repo. Plain markdown, versioned in git. It replaces the Obsidian vault in Ootto's ai-brain skill (MIT, see `marketing/NOTICE.md`).

## Recall

Before writing anything for Vault·It marketing:

1. Read `marketing/brain/README.md` for the index.
2. Open only what the job needs.

| Job | Read |
| --- | --- |
| Any writing | `voice.md`, `proof.md` |
| Hooks, scripts | add `winners.md`, `audience.md` |
| Planning | add `pillars.md` |
| Calls to action, DMs, emails | add `offers.md` |
| "What did we decide about X" | grep `sessions/` for the topic |

3. Say in one line what you pulled: "From the brain: ...". If nothing relevant is there, say "not in the brain yet" and carry on.

Retrieve, do not reload. Never read the whole folder.

## Wrap up

When the user says "wrap up" or the work is done:

1. Pull out only what is worth keeping: decisions and why, new real facts with their source, what was made and where it lives, open questions.
2. Write `marketing/brain/sessions/YYYY-MM-DD-short-title.md`:

```
# YYYY-MM-DD: short title

## Decided
- decision, and why

## Learned
- fact (source, date)

## Made
- what, and where it is

## Open
- [ ] next step
```

3. Add one line to the session index in `marketing/brain/README.md`, newest first.
4. If a fact belongs in a standing file, put it there too: a new real number in `proof.md`, a real phrase from a real person in `audience.md`, a winner in `winners.md`.
5. Confirm in one line: "Saved: title (n decisions, m open)."

Do not commit or push unless asked.

## Remember

"Remember that..." goes straight to the right standing file, with today's date and where it came from.

## Rules

- Append only. Never edit a past session note.
- Never invent a memory.
- **The repo is public.** Do not save personal finances, private emails, phone numbers, tester names, anything under NDA or anything said in confidence. If unsure, ask before writing it down.
- A fact with no source and date is not saved as a fact. Save it under "Open" as something to check.
