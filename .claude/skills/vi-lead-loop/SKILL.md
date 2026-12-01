---
name: vi-lead-loop
description: Set up and run the Vault·It comment keyword loop. A viewer comments BRICK, gets a link free public reply and a DM with the brick calculator, then joins the beta on our own form. Covers the rule, the replies, the DM, what to do with questions and distress, and the weekly check. Use when the user says "set up the BRICK loop", "comment to DM", "auto reply", "turn comments into sign ups", "reply to these comments", or before any post with a keyword goes live.
argument-hint: "[set up | reply to <pasted comments> | check]"
---

# Vault·It lead loop

A post ends with "Comment BRICK and I'll send you the calculator." This is the back half.

Adapted from Ootto's comment-responder (MIT, see `marketing/NOTICE.md`).

## The loop

```
reel ends on BRICK
  -> viewer comments BRICK
  -> public reply, no link
  -> DM with one link to vault-it.co
  -> brick calculator, then the beta form with its tick boxes
  -> welcome emails (vi-email)
```

Read `marketing/brain/offers.md` first. It holds the keyword, the replies and the DM.

## Set up

1. **Choose the tool.** A comment automation that works through the platform's official API, or a connector in this session that can read comments and send DMs. If neither exists, run it by hand twice a day until it is worth automating.
2. **Write the rule.**

```
match:   BRICK, BRICKS, common typos, with or without emoji
scope:   the posts that carry the keyword
reply:   one of the link free replies in offers.md, rotated
dm:      the DM in offers.md, one link, says it is automated
no match: leave it for a person
```

3. **Test it** from a second account before the post goes live. Comment the keyword, check the reply, check the DM, tap the link.
4. **Tell Pete it is live**, with a screenshot of the test.

A keyword post never goes out before the loop is tested. If the reel promises it, the DM sends it.

## Rules

- **No link in the public reply.** The link lives in the DM.
- **One link.** To vault-it.co.
- **Say it is automated** when it is.
- **No emails, phone numbers or financial details in DMs.** The email is given on our own form.
- **No advice.** To "what should I do?", use the signposting reply in `offers.md`, then stop.
- **No match, no guess.** Anything that is not the keyword waits for a person.
- **Distress goes to Pete.** Words like "can't pay", "bailiffs", "evicted", "desperate". Reply by hand, kindly, with the free debt advice line. Never an automation.

## Replying by hand

When the user pastes comments:

1. Sort them: keyword, real question, objection, praise, distress, spam.
2. Draft a reply for each real one, in Pete's voice, one or two lines.
3. Questions about how the app works get a straight answer from `marketing/brain/proof.md`.
4. Questions about their own money get the signposting reply.
5. Objections get an honest answer and go into `marketing/brain/audience.md` as "what stops them".
6. Show the drafts. Send nothing without a yes.

## Weekly check

| Step | Number | Where it leaks |
| --- | --- | --- |
| Views | | Hook |
| Keyword comments | | The ask, or the promise is not worth a comment |
| DMs delivered | | The automation |
| Link clicks | | The DM wording |
| Confirmed emails | | The page |
| Plans chosen | | The offer, or the first five minutes |

Find the biggest drop and fix that one thing. Hand the table to `vi-readout`.

Retire the keyword when comments per view fall for three weeks running. Pick the next one with Pete.
