// trial-reminders: the two emails (HTML and plain text). Pure functions: no network, nothing read from a person's data.
//
// Tone "Progress-led" (owner, 29 Nov 2026), without reading anyone's figures: the cloud copy can be read by the service role, but the privacy notice
// says we do not look at individual accounts unless asked, so the opening is the person's own progress in time (the day they have reached)
// and what Vault-It has been for, then the plan choice. No balances, figures, lender names or counts from a vault are ever put in an email.
//
// Prices: the app's own (src/app/paywall/stripe-config.js VI_PLANS: tester = beta price, price = after-beta price); tests/test_trial_reminders.js
// compares this table with VI_PLANS. A trial that started before the beta closed (22 Feb 2027) keeps the beta prices (viBetaHonour in the app),
// so the stage is decided by started_at, not by the date the email goes.

export type Kind = 'day23' | 'day29'
export type Ctx = { kind: Kind; daysLeft: number; startedAt: string; endsAt: string; stopUrl: string; appUrl: string }

export const BETA_CLOSE = Date.parse('2027-02-22T00:00:00Z')
export const PLAN_PRICES = {
  beta:  { vaulter_month: 3.99, vaulter_year: 39.99, pioneer_month: 5.99, pioneer_year: 49.99, founder: 99 },
  after: { vaulter_month: 5.99, vaulter_year: 49.99, pioneer_month: 7.99, pioneer_year: 59.99, founder: 199 },
}
export const SENDER = 'Vault-It <hello@vault-it.co>'

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const money = (v: number) => '£' + v.toFixed(2).replace(/\.00$/, '')

/** "Friday 1 January" in London time. */
export function dateLong(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long' }).formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.weekday} ${p.day} ${p.month}`
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
function endsPhrase(daysLeft: number): string {
  if (daysLeft <= 0) return 'today'
  if (daysLeft === 1) return 'tomorrow'
  return `in ${daysLeft} days`
}

function build(c: Ctx) {
  const stage = new Date(c.startedAt).getTime() < BETA_CLOSE ? 'beta' : 'after'
  const P = PLAN_PRICES[stage]
  const left = Number.isFinite(c.daysLeft) ? Math.max(0, Math.round(c.daysLeft)) : 0
  const day = Math.max(1, Math.min(30, 30 - left))
  const endDate = dateLong(c.endsAt)
  const plans = [
    { name: 'Vaulter', line: `${money(P.vaulter_month)} a month or ${money(P.vaulter_year)} a year. Full access to the base app.` },
    { name: 'Pioneer', line: `${money(P.pioneer_month)} a month or ${money(P.pioneer_year)} a year. Everything in Vaulter, plus the Entrepreneur tab.` },
    { name: 'Lifetime licence', line: `${money(P.founder)} once. Pioneer for the life of the service.` },
  ]
  const betaNote = stage === 'beta' ? 'These are Vault-It beta prices. You keep them because your trial started before the beta closes on 22 February 2027.' : ''
  const subject = c.kind === 'day23' ? `Your Vault-It trial: ${plural(left, 'day')} left` : (left === 1 ? 'Your Vault-It trial ends tomorrow' : `Your Vault-It trial ends ${endsPhrase(left)}`)
  const intro = c.kind === 'day23'
    ? [`You are ${day} days into your free Vault-It trial.`,
       'So far Vault-It has been your place to see your net worth, set a house deposit target and plan your way out of debt, all in one app. Anything you have added is saved to your account.',
       `Your trial ends on ${endDate}, ${endsPhrase(left) === 'tomorrow' ? 'tomorrow' : `${plural(left, 'day')} from now`}. To keep going, choose a plan before then. Your figures are kept either way.`]
    : [`You have had ${day} days of Vault-It.`,
       `Your free trial ends ${endsPhrase(left)} (${endDate}). Choose a plan to carry on. Your figures are kept either way.`]
  const showPlans = c.kind === 'day23'
  const why = 'You are getting this because you started a free Vault-It trial with this email address. We send two reminders at most, on day 23 and day 29, and then no more.'
  const trader = "Vault-It is run by PT Live Design, A57, 11 St Mary's Street, Lincoln LN5 7EQ. Questions: hello@vault-it.co."

  const text = [
    'Vault-It',
    'Get out of the red and into your home.',
    '',
    `Day ${day} of 30`,
    '',
    ...intro.flatMap((p) => [p, '']),
    ...(showPlans ? ['The plans', ...plans.map((p) => `- ${p.name}: ${p.line}`), '', ...(betaNote ? [betaNote, ''] : [])] : []),
    `Choose a plan: ${c.appUrl}`,
    '',
    '--',
    'Not regulated by the FCA. Not financial advice.',
    trader,
    why,
    `Stop these emails: ${c.stopUrl}`,
    '(c) 2026 PT Live Design. All rights reserved.',
  ].join('\n')

  const F = "font-family:'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif"
  const H = "font-family:'Chakra Petch','Helvetica Neue',Helvetica,Arial,sans-serif"
  const EYE = "margin:0 0 8px;font-family:'Share Tech Mono',Menlo,Consolas,'Courier New',monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#44C0B9"
  const P_ = 'margin:0 0 16px;font-size:15px;line-height:1.6;color:#C9CED3'
  const stroke = (col: string, glow: string) => `color:${col};font-weight:700;text-shadow:0 0 6px ${glow}`
  const planRows = plans.map((p) => `<tr><td style="padding:10px 0;border-top:1px solid #15302F;font-size:14px;line-height:1.5;color:#C9CED3"><strong style="color:#E8E8E8">${esc(p.name)}</strong><br>${esc(p.line)}</td></tr>`).join('')
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#080808;color:#E8E8E8;${F}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(intro[intro.length - 1])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#080808;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #15302F;border-radius:18px;max-width:520px;width:100%">
<tr><td style="padding:26px 32px 16px;border-bottom:1px solid #102221">
<div style="${H};font-size:26px;font-weight:700;letter-spacing:.01em;color:#E8E8E8"><span style="color:#E8E8E8">Vault</span><span style="color:#44C0B9">-It</span></div>
<div style="margin-top:8px;font-size:13px;letter-spacing:.03em;color:#9AA0A6">Get out of the <span style="${stroke('#FF4D63', 'rgba(255,46,77,.65)')}">red</span> and into your <span style="${stroke('#F5DC4A', 'rgba(242,201,76,.6)')}">home</span>.</div>
</td></tr>
<tr><td style="padding:24px 32px 8px">
<p style="${EYE}">Day ${day} of 30</p>
<h1 style="margin:0 0 14px;${H};font-size:22px;font-weight:700;line-height:1.25;color:#E8E8E8">${esc(intro[0])}</h1>
${intro.slice(1).map((p) => `<p style="${P_}">${esc(p)}</p>`).join('\n')}
${showPlans ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px"><tr><td style="${EYE};padding-bottom:6px">The plans</td></tr>${planRows}</table>${betaNote ? `<p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:#9AA0A6">${esc(betaNote)}</p>` : ''}` : ''}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr><td style="background:#E8C56A;border-radius:10px"><a href="${esc(c.appUrl)}" style="display:inline-block;color:#1A1400;text-decoration:none;${H};font-weight:700;font-size:14px;letter-spacing:.12em;text-transform:uppercase;padding:15px 26px">Choose a plan</a></td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px 24px;border-top:1px solid #102221">
<p style="margin:0 0 8px;font-size:12px;color:#E8E8E8">Not regulated by the FCA. Not financial advice.</p>
<p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#9AA0A6">Vault-It is run by PT Live Design, A57, 11 St Mary&#39;s Street, Lincoln LN5&nbsp;7EQ. Questions: <a href="mailto:hello@vault-it.co" style="color:#44C0B9">hello@vault-it.co</a>.</p>
<p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#9AA0A6">${esc(why)} <a href="${esc(c.stopUrl)}" style="color:#44C0B9">Stop these emails</a>.</p>
<p style="margin:0;font-size:11px;line-height:1.6;color:#9AA0A6">&copy; 2026 PT Live Design. All rights reserved.</p>
</td></tr>
</table></td></tr></table></body></html>`
  return { subject, html, text }
}

export function renderReminder(c: Ctx): { subject: string; html: string; text: string } { return build(c) }
