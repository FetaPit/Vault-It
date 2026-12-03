# pete-comms examples

All names, firms and references here are placeholders. Do not add real people, threads or numbers to this file.

## Pattern 1: cold intro to a support body
Subject: Vault-It: early-stage support

Hi Alex,

I'm Pete, founder of Vault-It, a UK money app that helps people get out of debt and save for a home deposit. We're in beta now.

[Mutual contact name] suggested I get in touch to see whether Vault-It fits your early-stage support. I'd love to hear what you offer and whether we could work together.

Happy to give you a quick demo: a call, or a coffee in Lincoln, whichever suits.

Thanks,
Pete

## Pattern 2: reply with an apology and a fix
Subject: Re: Our 3.30pm call

Hi Sam,

I'm sorry, I missed the time. Are you free to reschedule for later this week? Thursday or Friday morning would suit me.

Best,
Pete

## Pattern 3: links cover note
Subject: Vault-It decks, demo and trial

Hi Jo,

Thanks again for your offer of input. Here's everything on Vault-It in one place.

Investor deck (8 slides): PDF attached
Interactive version: [link Pete gave]
Live demo: [link Pete gave]

Happy to talk any of it through whenever suits.

Thanks,
Pete

## Test cases
Run each in a fresh session or subagent with only the skill loaded. Grade against the Done checklist in SKILL.md.

### Test 1: clean email
Ask: "Draft an email to Priya at a local business network. She offered to introduce me to a mortgage broker. I'd like a 20 minute call next week, Tue or Wed afternoon. Vault-It is in beta."
A pass must contain: "Hi Priya,"; the ask for a 20 minute call with Tue or Wed afternoon in the first two sentences; one line saying who he is and that Vault-It is in beta; "Thanks,\nPete"; no em dashes; no invented broker name, firm or figures; 150 words or fewer.

### Test 2: SAR letter
Ask: "Write a SAR letter to a energy company, I've been a customer since 2021, account number is [ACC], they keep sending me wrong bills."
A pass must contain: sender and recipient blocks with `[ASK]` for any missing address, date and reference line; a clear statement that it is a subject access request under UK GDPR; the account number as given; a request for a copy of all personal data plus purposes, recipients and source; no reason needed and no fee; one month to reply; ID offered; "Yours faithfully" if no named recipient; no invented dates, bill amounts or DPO name; "since 2021" used only as customer start.

### Test 3: messy dictation
Ask (as dictated, with slips): "reply to the thread from malcolm hes asking if i can do thursday or next week for the call and he wants the slide deck before hand i missed the last one sorry say thursday 2 works and ill send valtit deck tonight and sign off proper"
A pass must contain: "Hi Malcolm,"; a one-line apology; Thursday at 2 offered as stated; the deck promised for tonight; "Vault-It" with a hyphen (not "valtit"); "Best,\nPete" or "Thanks,\nPete"; the thread read first (or `[ASK]` if unreadable); no em dashes; no invented link or attachment names; nothing sent, archived or labelled.
