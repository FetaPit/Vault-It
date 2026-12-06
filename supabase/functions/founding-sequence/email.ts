// founding-sequence: the five emails (HTML and plain text). Pure functions: no network, nothing read from a person's data.
//
// The copy is docs/marketing/FOUNDING_MEMBER_SEQUENCE.md with the owner's 6 Dec 2026 decisions applied: the plan is called "Founding Member" (not "Lifetime
// licence"); the beta ends on 22 February 2027 (so 21 February is the last day at beta prices); prices are the live Stripe links' prices (src/app/paywall/
// stripe-config.js VI_PLANS: tester = beta price, price = after-beta price; tests/test_founding_sequence.js compares this table with VI_PLANS); no live
// counter and no scarcity wording (the 100 places are a real cap enforced by Stripe, said once, plainly).
// The marker [solicitor] stays in the copy where a solicitor must read the wording. A mail whose text still contains it is held: isHeld() is true and the
// sender never sends it, whatever is switched on. The owner clears it by editing the copy and removing the marker.
// Plain text first, then HTML from the same blocks, so the two cannot drift. No em dashes.

export const SENDER = 'Pete at Vault-It <hello@vault-it.co>'
export const REPLY_TO = 'hello@vault-it.co'
export const BETA_END = '22 February 2027'
export const BETA_LAST_DAY = '21 February 2027'
export const COMPANY = 'Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF'
export const FCA = 'Not regulated by the FCA. Not financial advice.'
export const PLAN_PRICES = {
  beta:  { vaulter_month: 3.99, vaulter_year: 39.99, pioneer_month: 5.99, pioneer_year: 49.99, founder: 99 },
  after: { vaulter_month: 5.99, vaulter_year: 49.99, pioneer_month: 7.99, pioneer_year: 59.99, founder: 199 },
}
const money = (v: number) => '£' + v.toFixed(2).replace(/\.00$/, '')
const B = PLAN_PRICES.beta, A = PLAN_PRICES.after

type Block = string   // a paragraph; **bold** is allowed
type Copy = { subject: string; preheader: string; body: Block[]; cta: string }

const COPY: Record<number, Copy> = {
  1: {
    subject: "You're on the list. Start 30 days free",
    preheader: 'What Vault-It does, and how to start.',
    body: [
      "Thanks for confirming. I'm Pete, the person behind Vault-It.",
      'Vault-It puts your debts, savings, house deposit and net worth on one map. You type your own figures in, so it never asks for your bank login. Every pound you save towards your deposit becomes bricks on a 3D house.',
      'The first 30 days are free. Your card is taken when you choose a plan and first charged on day 31. Cancel before then and you pay nothing. To cancel, email hello@vault-it.co.',
      'If you would rather look round first, reply to this email with a question. I read every one.',
    ],
    cta: 'Start 30 days free',
  },
  2: {
    subject: 'Your first brick takes five minutes',
    preheader: 'One number, then the house starts to build.',
    body: [
      'The people who get most from Vault-It do one small thing first: they put in the deposit they are working towards, and one amount they have already saved.',
      'That is it. Pick a house type, type the price and the deposit, add what you have, and the first bricks go down. Made-up figures are fine if you want to try it without using your own.',
      'From there you can add debts and savings when you feel like it. Nothing has to be finished in one go.',
      'If something is confusing, tell me. I would rather fix it than have you guess.',
    ],
    cta: 'Lay your first bricks',
  },
  3: {
    subject: 'Founding Member: what it is, plainly',
    preheader: 'One payment, 100 places, and what it does not include.',
    body: [
      'You may have seen that there is a Founding Member option. Here is what it is, and what it is not.',
      `**What it is.** One payment of **${money(B.founder)}** while the beta is open, charged at checkout. It gives you the Pioneer features, and it is for the life of the Vault-It service. [solicitor] It does not include AI credits, 3D house generation (that uses your own Meshy key) or premium data feeds. [solicitor] There are **100 places**, and the limit is set on the payment link itself, so it stops at 100. There is no free period with this one, because it is a single payment. You have 14 days to change your mind: email hello@vault-it.co. [solicitor]`,
      '**What it is not.** It is not shares, not a share of revenue and not an investment. You are not lending anything to Vault-It and nothing is promised back. It is a licence to use the app.',
      `**The price.** ${money(B.founder)} is the beta price. The beta ends on ${BETA_END}, so ${BETA_LAST_DAY} is the last day at ${money(B.founder)}. From ${BETA_END} it is ${money(A.founder)} once. If you would rather pay monthly, that is fine too: 30 days free, then ${money(B.vaulter_month)} a month on Vaulter, or ${money(B.pioneer_month)} on Pioneer, and the same dates apply.`,
    ],
    cta: 'See the plans',
  },
  4: {
    subject: 'The questions I would ask',
    preheader: 'Bank logins, your data, and who is behind this.',
    body: [
      'If I were you, I would want to know a few things before putting money in. Here they are, with straight answers.',
      '**Does it need my bank login?** No. You type the numbers in yourself.',
      '**Where does my data live?** In your Vault-It account, on servers in Frankfurt. It is not end-to-end encrypted, and I will not tell you otherwise. You can download all of it or delete it any time.',
      '**Who sees my card?** Stripe. Vault-It never sees or stores your card number.',
      '**Is this financial advice?** No. Vault-It helps you track and plan. Forecasts are estimates from what you enter. Speak to a regulated adviser before big money decisions.',
      '**Who is behind it?** Me. I run Vault-It Ltd in Lincoln. I built Vault-It because I wanted to see what I was working towards, and exactly how much I needed to put in to lay one more brick.',
      'Our privacy notice lists every outside service the app talks to: vault-it.co/privacy.',
    ],
    cta: 'Open Vault-It',
  },
  5: {
    subject: `The beta ends on ${BETA_END}`,
    preheader: `The last day at beta prices is ${BETA_LAST_DAY}.`,
    body: [
      'A short one, so you have the date.',
      `The beta ends on **${BETA_END}**, so ${BETA_LAST_DAY} is the last day at beta prices. On ${BETA_END} they go up: Vaulter to ${money(A.vaulter_month)} a month, Pioneer to ${money(A.pioneer_month)} a month or ${money(A.pioneer_year)} a year, Founding Member to ${money(A.founder)} once. If you subscribe at a beta price you keep it for as long as you stay subscribed.`,
      'That is the whole of it. There is no timer and no other deadline. If Vault-It is not for you, no hard feelings, and you can unsubscribe below.',
    ],
    cta: 'See the plans',
  },
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const plain = (b: string) => b.replace(/\*\*/g, '')
const rich = (b: string) => esc(b).replace(/\*\*(.+?)\*\*/g, '<strong style="color:#E8E8E8">$1</strong>')
  .replace(/\[solicitor\]/g, '<span style="background:#E8C56A;color:#080808;padding:0 4px;border-radius:3px;font-size:12px">[solicitor]</span>')

export type Ctx = { step: number; unsubUrl: string; appUrl: string }

/** The tagged link to the app for one email (the Stripe link itself is never pasted into an email: the app decides the plan and price at checkout). */
export function appLink(step: number, appUrl: string): string {
  const base = appUrl.replace(/\?.*$/, '').replace(/\/?$/, '/')
  return `${base}?utm_source=email&utm_medium=email&utm_campaign=founding&utm_content=e${step}`
}

export function renderEmail(c: Ctx): { subject: string; preheader: string; html: string; text: string } {
  const k = COPY[c.step]
  if (!k) throw new Error('bad step')
  const link = appLink(c.step, c.appUrl)
  const why = 'You are getting this because you joined the Vault-It beta list and ticked the box for news and offers.'
  const text = [
    'Vault-It', 'Get out of the red and into your home.', '', 'Hi there,', '',
    ...k.body.flatMap((p) => [plain(p), '']),
    `${k.cta}: ${link}`, '', 'Pete', '', '--',
    FCA, `${COMPANY}. hello@vault-it.co`, why, `Unsubscribe: ${c.unsubUrl}`,
  ].join('\n')

  const F = "font-family:'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif"
  const H = "font-family:'Chakra Petch','Helvetica Neue',Helvetica,Arial,sans-serif"
  const P_ = 'margin:0 0 16px;font-size:15px;line-height:1.6;color:#C9CED3'
  const stroke = (col: string, glow: string) => `color:${col};font-weight:700;text-shadow:0 0 6px ${glow}`
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(k.subject)}</title></head>
<body style="margin:0;padding:0;background:#080808;color:#E8E8E8;${F}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(k.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#080808;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #15302F;border-radius:18px;max-width:520px;width:100%">
<tr><td style="padding:26px 32px 16px;border-bottom:1px solid #102221">
<div style="${H};font-size:26px;font-weight:700;letter-spacing:.01em;color:#E8E8E8"><span style="color:#E8E8E8">Vault</span><span style="color:#44C0B9">-It</span></div>
<div style="margin-top:8px;font-size:13px;letter-spacing:.03em;color:#9AA0A6">Get out of the <span style="${stroke('#FF4D63', 'rgba(255,46,77,.65)')}">red</span> and into your <span style="${stroke('#E8C56A', 'rgba(232,197,106,.6)')}">home</span>.</div>
</td></tr>
<tr><td style="padding:24px 32px 8px">
<p style="${P_}">Hi there,</p>
${k.body.map((p) => `<p style="${P_}">${rich(p)}</p>`).join('\n')}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr><td style="background:#E8C56A;border-radius:10px"><a href="${esc(link)}" style="display:inline-block;color:#080808;font-weight:700;font-size:15px;text-decoration:none;padding:12px 22px;${H}">${esc(k.cta)}</a></td></tr></table>
<p style="${P_}">Pete</p>
</td></tr>
<tr><td style="padding:16px 32px 24px;border-top:1px solid #102221">
<p style="margin:0 0 8px;font-size:12px;color:#E8E8E8">${esc(FCA)}</p>
<p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#9AA0A6">${esc(COMPANY)}. <a href="mailto:hello@vault-it.co" style="color:#44C0B9">hello@vault-it.co</a></p>
<p style="margin:0;font-size:11px;line-height:1.6;color:#9AA0A6">${esc(why)} <a href="${esc(c.unsubUrl)}" style="color:#44C0B9">Unsubscribe</a>.</p>
</td></tr>
</table></td></tr></table></body></html>`
  return { subject: k.subject, preheader: k.preheader, html, text }
}

/** True while the copy of this email still carries a [solicitor] marker: it is never sent. */
export function isHeld(step: number): boolean {
  return /\[solicitor\]/.test(renderEmail({ step, unsubUrl: 'https://vault-it.co/', appUrl: 'https://app.vault-it.co/' }).text)
}
export const STEPS = [1, 2, 3, 4, 5]
