# Welcome flow and nudges

Drafts for Pete's yes. Nothing has been loaded into an email tool or sent.

Facts are from `brain/proof.md` (vault-it.co, read 1 December 2026). Re-read the site before loading, above all the prices.

## Before loading

- **Who gets what.** Emails 1 to 5 go to people who ticked testers. Emails 6 and 7 are about their own trial and go to everyone on a plan.
- **Days.** Emails 1 to 5 count from the day they confirm. Emails 6 and 7 count from the day they choose a plan, because that is when the 30 days start.
- **Merge fields.** `{first_name}`, `{plan}`, `{price}`, `{first_charge_date}`. If the tool cannot fill `{plan}`, `{price}` and `{first_charge_date}`, do not send 6 and 7 until it can.
- **Every email ends with** the line "Vault·It is a tracking and planning tool. Not regulated by the FCA. Not financial advice." and a link to leave the list.
- **No reminder to people who have not confirmed.** The site promises one email to confirm and nothing else.
- **Skip an email whose job is done.** If they have already laid bricks, skip email 3.

## 1. At once

**Subject:** you're in. start here
**Preview:** The link, and what to do in your first five minutes.

> Hi {first_name},
>
> You're in. Here's the link: app.vault-it.co
>
> Three things to do in your first five minutes:
>
> 1. Add what comes in and what goes out each month.
> 2. Add what you owe and what you've saved.
> 3. Pick a house and a deposit target.
>
> Made-up figures are fine if you'd rather look round first. You type everything in. It never asks for your bank login.
>
> If something's confusing, broken or ugly, reply and tell me. I read every one.
>
> Pete

## 2. Day 2

**Subject:** why I built this
**Preview:** And one question for you.

> Hi {first_name},
>
> I built Vault·It because I couldn't see where my money was going, or what I actually owned.
>
> I wanted to see what I was working towards, and how much it takes to lay one more brick. I couldn't find that anywhere, so I made it.
>
> It's a beta. That means rough edges. It also means testers decide what gets built next.
>
> One question. What are you saving for, or trying to clear? Reply with one line. It shapes what I build.
>
> Pete

## 3. Day 5

**Subject:** how the bricks work
**Preview:** What one deposit does to the house.

> Hi {first_name},
>
> A quick guide to the house.
>
> You pick a house and a deposit target. Every time you save, you add it, and bricks go on.
>
> The first bit is groundwork, so the first bricks appear a little way in. After that, every deposit lays the bricks it pays for. On the sample house, £50 is about 39 bricks.
>
> When the deposit's done, level 2 starts. The house fills in as you pay the mortgage down.
>
> Open the house builder: app.vault-it.co
>
> Pete

**Check before loading:** the groundwork line and "about 39 bricks" come from the 3D engine in this repo, on a £120,000 house with a 20% deposit. Confirm both on screen in the live app. If the live app differs, change the line.

## 4. Day 9

**Subject:** what happens to your numbers
**Preview:** No bank login. Where it's stored. How to delete it.

> Hi {first_name},
>
> Your numbers, plainly.
>
> You type everything in. Vault·It does not connect to your bank and never asks for your banking details.
>
> Your account is held by Supabase in Frankfurt, encrypted in transit and at rest. It is not end-to-end encrypted.
>
> You can download all your data, or delete your account and everything in it, yourself in Settings.
>
> We make money from paid plans. We don't sell your data.
>
> The privacy notice has the detail: [privacy notice link]
>
> Any question on this, reply and ask.
>
> Pete

## 5. Day 14

**Subject:** ten minutes on payday
**Preview:** Five numbers. That's the whole habit.

> Hi {first_name},
>
> The one habit that makes this work: ten minutes on payday.
>
> Five numbers:
>
> 1. What came in.
> 2. What you owe.
> 3. What you saved.
> 4. What you own.
> 5. Bricks laid this month.
>
> Update them, watch the house move, close the app. That's it.
>
> Put it in your calendar for your next payday: app.vault-it.co
>
> Pete

## 6. Day 21 of the trial

**Subject:** what it costs, plainly
**Preview:** Your plan, your first charge date and how to cancel.

> Hi {first_name},
>
> You're three weeks into your 30 days free. Here's the cost, with nothing hidden.
>
> You chose {plan} at {price}. Your card is first charged on {first_charge_date}, which is day 31.
>
> If it's not for you, email hello@vault-it.co before {first_charge_date} and you pay nothing.
>
> If it is for you, you don't need to do anything.
>
> Pete

**Optional line, Vaulter yearly at the beta price only:** "That's £39.99 a year, about 11p a day." Beta pricing ends on 31 December 2026. Do not send this line to anyone on a different price.

## 7. Day 27 of the trial

**Subject:** heads up: day 31
**Preview:** Your 30 days free end soon.

> Hi {first_name},
>
> A heads up. Your 30 days free end soon.
>
> Your card is first charged {price} on {first_charge_date}.
>
> To cancel, email hello@vault-it.co before then and you pay nothing. To carry on, do nothing.
>
> Either way, thanks for testing. If one thing would have made it better, reply and tell me.
>
> Pete

## Nudges

One each. No guilt, no chasing.

### Confirmed, no numbers after three days

**Subject:** two minutes, made-up figures are fine

> Hi {first_name},
>
> You're in, but there's nothing in your map yet.
>
> You don't need real numbers to start. Put in made-up figures, pick a house, and see how it works. Two minutes.
>
> app.vault-it.co
>
> Pete

### Numbers in, no house picked

**Subject:** pick a house

> Hi {first_name},
>
> Your numbers are in. The good bit is next.
>
> Pick a house and a deposit target. Then add what you've saved so far and watch the bricks go on.
>
> app.vault-it.co
>
> Pete

### Quiet for 30 days

**Subject:** still on the climb?

> Hi {first_name},
>
> You haven't opened Vault·It for a while. No problem if it's not for you.
>
> If something put you off, I'd like to know what. Reply with one line.
>
> Pete

## Payday ritual

Monthly, near payday, to people who ticked news.

**Subject:** payday. ten minutes
**Preview:** Five numbers, then close the app.

> Hi {first_name},
>
> It's about payday. Ten minutes, five numbers:
>
> 1. What came in.
> 2. What you owe.
> 3. What you saved.
> 4. What you own.
> 5. Bricks laid this month.
>
> One thing worth knowing this month: [one short explainer, checked at its source on the day. Never advice.]
>
> Open the app: app.vault-it.co
>
> Pete

## Build log

Every two weeks, to testers. Needs real content from Pete each time.

**Subject:** what you asked for, what I built

> Hi {first_name},
>
> What testers asked for these two weeks: [one or two real requests].
>
> What I built: [what shipped].
>
> What's next: [one thing].
>
> One question back: [a real question you want answered].
>
> Reply and tell me. I read every one.
>
> Pete

## Compliance: green, with three checks

1. Email 3: confirm the groundwork line and the brick count in the live app.
2. Emails 6 and 7: only with real merge fields. No hard-coded price.
3. Email 4: replace the placeholder with the real privacy notice link.

No advice, no promises, no urgency without a date, no product recommendations.

## Loading them

These can go into whichever tool sends your tester emails. Kit is connected here, but it needs a paid Kit plan before I can load them for you.
