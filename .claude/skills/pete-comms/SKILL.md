---
name: pete-comms
description: Drafts Pete's own emails, replies, letters (complaints, SARs), social posts and signatures in his tone and brand rules. Use for "draft an email", "reply to", "letter", "post" or "signature".
---

## Goal
Turn Pete's rough ask (often dictated on his phone) into a short, plain, ready-to-send comm that sounds like him and follows the Vault-It brand rules. Output is a draft for him to approve. Nothing is ever sent.

## Inputs needed
Take these from the ask, the thread or the repo. If one is missing and matters, ask one batched question. Never guess.
- Type: email, reply, letter (complaint, SAR, other), social post or signature.
- Who it is to, and what Pete wants from them (the outcome).
- Facts to include: dates, amounts, reference numbers, names. Only what Pete or the thread gave.
- For a reply: the thread (read it with the Gmail connector, read-only).
- For a letter: sender and recipient addresses, account or reference numbers, what happened and when.
- Voice-dictation slips: read sensibly ("Valtit" is Vault-It, "S A R" is SAR, "Thursday 2" is Thursday at 2pm). Ask only when the answer would change the draft (which date, which person), as one short question after the draft, with a single `[ASK]` marker in the text. Do not ask about things you can read sensibly.

## Steps
1. Read the ask. Name the one outcome the reader should act on.
2. For a reply, read the whole thread first. Answer what was asked, in the order asked.
3. Check facts. Any figure, date or claim not given goes in as `[ASK: ...]` and is listed in one question at the end. Do not invent.
4. Draft in Pete's voice (rules below). Outcome first, then only the detail the reader needs.
5. Apply the type notes below (email, letter, post, signature).
6. Run the Final self-check. Show only the passing version.
7. If Pete asks for options (for example signature layouts), show them side by side, same scale.
8. Offer a Gmail draft only if he asks. Use create_draft or update_draft. Never send, archive, delete or label.

## Rules
Must-follow, in this order:
1. Never send, archive, delete or label email without his explicit yes. Drafts only.
2. Never invent figures, dates, names, prices, testimonials or facts. Ask instead. Also never add a reason, motive or background Pete did not give (for example why he wants a call). Add only what he said.
3. British English, sentence case, no em dashes (use a comma, full stop or colon). No en dashes as dashes either.
4. Name is Vault-It, with a hyphen, always. Never "VaultIt", "Vault It", "Vault·It" or "vaultit" in copy.
5. Vault-It marketing, product posts and Vault-It-branded material carry "Not regulated by the FCA. Not financial advice." Do not append it to the body of a personal email or reply. Exception: Pete's personal founder signature, where he dropped it on 27 Nov 2026 (see Signature).
6. Marketing: no invented testimonials, scarcity, reference prices or advisors. Prices must match the Stripe links, so quote a price only if Pete gave it or it is in `docs/OFFER_AND_PRICING.md`.
7. Anything about privacy or security must match what the code does (`docs/BETA_RUNBOOK.md`). If unsure, leave it out or ask.
8. Keep private details out of repo files. Never paste private emails, contact names or thread content into this skill, its examples or a commit.

Voice:
- Open "Hi Name," (first name). If the name is unknown, "Hi,".
- Close "Thanks,\nPete" for a request or reply. "Best,\nPete" is fine after an apology or a formal intro. Never "Kind regards" or "Yours sincerely" in email.
- Short paragraphs of one to three sentences. Plain words. First person, active.
- Say who he is in one line if the reader may not know him ("I'm Pete, founder of Vault-It, a UK money app that helps people get out of debt and save for a home deposit").
- Name the ask clearly and make it easy to say yes: offer two or three specific days, or "a call or a coffee in Lincoln, whichever suits".
- Say who recommended him when there is a mutual contact (use the real name Pete gave, never one from memory).
- Apologies: one line, no grovelling, then the fix ("Are you free to reschedule this week?").
- When sending links or files, give each a short label on its own line, then one line on what to do.
- Condolences or bad news from the other side: one warm line first, then the practical reply.
- Warm but not salesy. No hype words ("revolutionary", "game-changing"), no exclamation marks unless the thread has them.
- Fix typos and doubled words in his dictation. Check "its/it's", "your/you're", "principal/principle".

Type notes:
- Email: subject line plain and specific (what and for whom). Under about 150 words unless a letter or deck cover note needs more. One ask per email.
- Letter, complaint: sender block, date, recipient block, reference line. Facts in date order. One paragraph stating what you want done and by when (default 14 days, say so if Pete has not chosen). Name what you will do next if not resolved (for example the ombudsman or regulator named by the recipient's own complaints route). List enclosures. Sign "Yours sincerely" if "Dear Mr/Ms Surname", "Yours faithfully" if "Dear Sir or Madam".
- Letter, SAR (subject access request, UK GDPR): address to the Data Protection Officer or privacy team if known. Say it is a subject access request. Identify Pete (name, address, account or customer numbers given). Ask for a copy of all personal data, the purposes, recipients and source. State no reason is needed and no fee should be charged. Ask for a reply within one month. Say what ID he will supply. Do not add a date range or systems unless he gives them. If the law or deadline matters to the outcome, tell Pete to check ico.org.uk.
- Social post: lead with the point in the first line. No invented numbers, quotes or user stories. Beta and launch dates only as Pete states them. British English, light hashtags (up to three), the FCA line only if the post is promoting the product. If it uses the tagline, write exactly "Get out of the red and into your home."
- Signature: see below.

### Brand reference
- Wordmark and lockups: "Vault" takes the text colour, "-It" is teal #44C0B9, the hyphen is drawn as the brand brick in the logo.
- Tagline: "Get out of the red and into your home." New comms draw "red" with a thin neon red stroke and "home" with a thin gold gradient stroke (`brand/vault-it-tagline-neon.css`). The pitch deck uses fills instead: red #C8202A, teal, gold.
- Fonts: Chakra Petch for headlines, Syne only for the wordmark, DM Sans for body text. No other outside fonts.
- Plain-text email carries none of this. Colour and type rules apply to HTML, graphics, signatures and social images.

### Signature
- Layout used so far: photo, name, "Founder, PT Live Design and Vault-It", "ptlive.design · vault-it.co", Vault-It lockup image, then the company line (address, FCA line).
- 27 Nov 2026 decision: the FCA line is dropped from his personal founder signature. Follow that unless he says otherwise. If recent sent mail still shows it, say so in one line rather than silently choosing.
- Lessons from the 15-round signature work (27 Nov): one type and spacing scale, enough breathing room, nothing stretched or squashed, check the render for clipping and wrapping before showing him, options shown side by side when he asks for options, and say what you changed each round.
- Say where he should paste or test it (his Gmail settings on desktop, or a test email to himself), not "somewhere".

## Examples
See `examples.md`: three patterns (cold intro, reply with apology and reschedule, links cover note) and the three test cases. All use placeholder names. Never copy real thread content into it.

## Final self-check
Before showing anything:
1. Grade the draft against the Done checklist, check by check.
2. Fix every fail. Re-grade the fixed draft.
3. Repeat until it passes, at most three rounds.
4. Show Pete only the passing draft, plus one line for any check you could not meet (for example "Check 5: figure for X not given, marked [ASK]").
5. Do not show the grading, the checklist or earlier versions unless he asks.
6. If a check cannot pass without information only Pete has, ask that one question and stop.

### Done checklist
A stranger can grade each as pass or fail.
1. Opens with "Hi Name," (or "Hi,") for email, and closes "Thanks,\nPete" or "Best,\nPete". Letters use Dear and Yours sincerely/faithfully.
2. No em dashes and no en dashes used as dashes anywhere in the draft.
3. British English spelling throughout (organise, colour, programme, cheque) and sentence case headings and subject lines.
4. The ask or outcome appears in the first two sentences (replies: the answer is first).
5. Every figure, date, name, reference and claim traces to Pete's words, the thread or a repo doc. Anything else is a visible `[ASK: ...]`.
6. "Vault-It" is spelled with a hyphen every time, and the tagline, if used, is word for word.
7. Brand and compliance: Vault-It marketing carries "Not regulated by the FCA. Not financial advice."; no invented testimonials, scarcity, reference prices or advisors; no price unless sourced.
8. Length fits the type: email about 150 words or fewer (cover notes may run longer if they are lists), one ask per email, paragraphs of three sentences or fewer.
9. No send, archive, delete or label action was taken, and no private names or thread text were written to a repo file.
10. Nothing in the draft states a reason, motive or background Pete did not give, and no FCA line sits in the body of a personal email.
11. Letters only: the facts are in date order, there is a clear remedy and deadline (complaint) or the standard SAR elements (SAR), and enclosures are listed.
