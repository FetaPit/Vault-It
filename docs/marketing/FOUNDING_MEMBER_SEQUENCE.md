# Founding Member email sequence: five emails (DRAFT)

> **Updated 6 Dec 2026 with the owner's decisions** (plan name "Founding Member"; the beta ends 22 February 2027, 21 February is the last day at beta prices; no live counter; footer "Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF"). **The sendable copy now lives in `supabase/functions/founding-sequence/email.ts`** and is built, tested and rendered in `docs/marketing/founding-previews/`; how it sends: `docs/FOUNDING_SEQUENCE.md`. The text below is the original draft; where it differs (beta dates, `{{places_left}}`, the PT Live Design footer, "Lifetime licence" worries), the code and the previews win.

**Draft for the owner's approval. Nothing is sent, scheduled or loaded into Resend or Kit.** Written 6 Dec 2026 for queue item 26.001.35 and the social lead funnel (`the UTM scheme (docs/marketing/UTM.md on the marketing branches)`). Voice follows `welcome-email.html` and `tester-card-wall-note.md`: first person, plain, short.

## Before it goes (owner)

1. **Who gets it.** Only rows on the beta list with `status = 'confirmed'` **and** `marketing_consent = true`. The sign-up box says "Also email me product news and the one-payment licence offer", so offer emails need that tick. Email 1 is also sent only to rows with `marketing_consent = true`, because it carries a call to action and that is promotional under PECR. Someone who confirmed without the tick gets the confirm page and the beta link email only, and nothing from this sequence. Every email has the unsubscribe link (`{{unsubscribe_url}}`).
2. **Prices and dates** are the ones in `docs/OFFER_AND_PRICING.md` and `src/app/paywall/stripe-config.js` on 6 Dec 2026: Founding Member **£99 once while the beta is open (to and including 21 Feb 2027), £199 once from 22 Feb 2027**, 100 places, the cap enforced by Stripe on the payment link, no free period, 14 days to change your mind. If any of that changes, change the emails first.
3. **Solicitor's read** of the wording marked `[solicitor]` (the "life of the service" line and the 14-day line), the same read the trial wording is waiting on.
4. **Naming.** The app's plans screen calls this plan "Lifetime licence"; these emails say "Founding Member" as in the brief. Decide one name before anything is sent, otherwise a reader sees two names for one product. The sign-up page names no one-off price (`tests/test_honest_pricing.js`), so the offer reaches people through these emails and the app only.
5. **Live number.** No email says how many places are left. If you want that, it has to be the real count from the server (`campaign_counts()`, migration 014), shown as it is, never rounded up for effect. The drafts leave a marked slot (`{{places_left}}`) in email 5 that is deleted if you do not want it.
6. **Links** go to the app with tags, so results show by email: `https://app.vault-it.co/?utm_source=email&utm_medium=email&utm_campaign=founding&utm_content=e1` (e2 to e5 for the others). The app decides the plan and the price at checkout; the Stripe link itself is never pasted into an email.
7. **Footer on every email** (already in the drafts): the FCA line, PT Live Design and its address, hello@vault-it.co, the unsubscribe link. From: Pete at hello@vault-it.co, one email per person.
8. **Not advice, not an investment.** Founding Member is a licence to use Vault-It. No equity, no share of revenue, no return. The drafts say so in email 3; keep that line.

## Timing

| Email | When | Goal | Reads as |
|---|---|---|---|
| 1 | on confirming (replaces nothing; the confirm page and the welcome stay) | start the trial | the beta, what it is |
| 2 | day 2 | first brick | how to start in five minutes |
| 3 | day 5 | explain the offer | Founding Member, plainly |
| 4 | day 9 | answer the doubts | trust, data, who is behind it |
| 5 | day 14 | decide | the date the beta price ends |

Stop the sequence for anyone who unsubscribes, buys Founding Member or starts a plan (a plan holder is not sent offers for the plan they are already on). Do not send on weekends.

---

## Email 1: day 0, on confirming

**Subject:** You're on the list. Start 30 days free
**Preview:** What Vault-It does, and how to start.

Hi {{first_name|there}},

Thanks for confirming. I'm Pete, the person behind Vault-It.

Vault-It puts your debts, savings, house deposit and net worth on one map. You type your own figures in, so it never asks for your bank login. Every pound you save towards your deposit becomes bricks on a 3D house.

The first 30 days are free. Your card is taken when you choose a plan and first charged on day 31. Cancel before then and you pay nothing. To cancel, email hello@vault-it.co.

**[Start 30 days free]** (link: e1)

If you would rather look round first, reply to this email with a question. I read every one.

Pete

---

## Email 2: day 2

**Subject:** Your first brick takes five minutes
**Preview:** One number, then the house starts to build.

Hi {{first_name|there}},

The people who get most from Vault-It do one small thing first: they put in the deposit they are working towards, and one amount they have already saved.

That is it. Pick a house type, type the price and the deposit, add what you have, and the first bricks go down. Made-up figures are fine if you want to try it without using your own.

From there you can add debts and savings when you feel like it. Nothing has to be finished in one go.

**[Lay your first bricks]** (link: e2)

If something is confusing, tell me. I would rather fix it than have you guess.

Pete

---

## Email 3: day 5

**Subject:** Founding Member: what it is, plainly
**Preview:** One payment, 100 places, and what it does not include.

Hi {{first_name|there}},

You may have seen that there is a Founding Member option. Here is what it is, and what it is not.

**What it is.** One payment of **£99** while the beta is open, charged at checkout. It gives you the Pioneer features, and it is for the life of the Vault-It service. `[solicitor]` It does not include AI credits, 3D house generation (that uses your own Meshy key) or premium data feeds. `[solicitor]` There are **100 places**, and the limit is set on the payment link itself, so it stops at 100. There is no free period with this one, because it is a single payment. You have 14 days to change your mind: email hello@vault-it.co. `[solicitor]`

**What it is not.** It is not shares, not a share of revenue and not an investment. You are not lending anything to Vault-It and nothing is promised back. It is a licence to use the app.

**The price.** £99 is the beta price and it ends on 21 February 2027. From 22 February 2027 it is £199 once. If you would rather pay monthly, that is fine too: the 30 days free, then £3.99 a month on Vaulter, or £5.99 on Pioneer, and the same dates apply.

**[See the plans]** (link: e3)

Pete

---

## Email 4: day 9

**Subject:** The questions I would ask
**Preview:** Bank logins, your data, and who is behind this.

Hi {{first_name|there}},

If I were you, I would want to know a few things before putting money in. Here they are, with straight answers.

**Does it need my bank login?** No. You type the numbers in yourself.

**Where does my data live?** In your Vault-It account, on servers in Frankfurt. It is not end-to-end encrypted, and I will not tell you otherwise. You can download all of it or delete it any time.

**Who sees my card?** Stripe. Vault-It never sees or stores your card number.

**Is this financial advice?** No. Vault-It helps you track and plan. Forecasts are estimates from what you enter. Speak to a regulated adviser before big money decisions.

**Who is behind it?** Me. I run PT Live Design in Lincoln. I built Vault-It because I wanted to see what I was working towards, and exactly how much I needed to put in to lay one more brick.

Our privacy notice lists every outside service the app talks to: vault-it.co/privacy.

**[Open Vault-It]** (link: e4)

Pete

---

## Email 5: day 14

**Subject:** The date the beta price ends
**Preview:** 21 February 2027, and nothing before it.

Hi {{first_name|there}},

A short one, so you have the date.

Beta prices run to and including **21 February 2027**. On 22 February 2027 they go up: Vaulter to £5.99 a month, Pioneer to £7.99 a month or £59.99 a year, Founding Member to £199 once. If you subscribe at a beta price you keep it for as long as you stay subscribed.

{{places_left|delete this line unless you want it: "X of the 100 Founding Member places are taken." Use the real number from the server, or leave it out.}}

That is the whole of it. No countdown timer, no other deadline. If Vault-It is not for you, no hard feelings, and you can unsubscribe below.

**[See the plans]** (link: e5)

Pete

---

*Footer on every email*

Not regulated by the FCA. Not financial advice.
Vault-It is a product of PT Live Design, A57, 11 St Mary's Street, Lincoln LN5 7EQ. hello@vault-it.co
You are getting this because you joined the Vault-It beta list and ticked the box for news and offers. {{unsubscribe_url}}
