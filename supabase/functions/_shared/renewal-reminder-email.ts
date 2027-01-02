// Renewal reminder email (owner, 6 Dec 2026): sent 3 days before the first charge (the card trial ends) and before each yearly renewal.
// Pure functions: no network, nothing read from anyone's vault. The sender and the send log belong to the email engine; this is only the template.
// A reminder about a charge is a service message, so it carries no marketing stop link; it says why the person got it and how to cancel online.
// Plain and honest: the real amount and date (from Stripe, passed in), the Stripe portal route, no urgency tricks. FCA line and company footer as every other email.

export type Kind = 'first_charge' | 'yearly_renewal'
export type Ctx = { kind: Kind; planName: string; amount: string; chargeDate: string; portalUrl: string }

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

/** "1 March 2027" from a YYYY-MM-DD London date. */
export function dateLong(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) return ''
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12))
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
}

export function renderRenewalReminder(c: Ctx): { subject: string; html: string; text: string } {
  const when = dateLong(c.chargeDate)
  const first = c.kind === 'first_charge'
  const subject = first ? `Your Vault-It free trial ends on ${when}` : `Your Vault-It yearly plan renews on ${when}`
  const lines = first
    ? [
        `Your 30 free days end on ${when}. That day your card is charged ${c.amount} for ${c.planName}.`,
        'If you want to keep Vault-It, you do not need to do anything.',
        `If you would rather not, cancel online before then and you pay nothing: open the cancel page below, enter the email you paid with and the code Stripe sends you, and choose cancel. You can also use Settings, Your plan, Manage plan in the app.`,
      ]
    : [
        `Your ${c.planName} plan renews on ${when}. That day your card is charged ${c.amount} for the next year, and the plan then runs to the end of the year you have paid for.`,
        'If you want to keep Vault-It, you do not need to do anything.',
        'If you would rather not renew, cancel online before then: open the cancel page below, enter the email you paid with and the code Stripe sends you, and choose cancel. You can also use Settings, Your plan, Manage plan in the app.',
      ]
  const why = 'You are getting this because you have a Vault-It plan with a card on file. It is a reminder about a payment, not marketing.'
  const FCA = 'Not regulated by the FCA. Not financial advice.'
  const company = 'Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF. Questions: hello@vault-it.co.'
  const text = [subject, '', ...lines.flatMap((l) => [l, '']), `Cancel or manage your plan: ${c.portalUrl}`, '', why, '', FCA, company, '© 2026 Vault-It Ltd. All rights reserved.'].join('\n')
  const F = "font-family:'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif"
  const H = "font-family:'Chakra Petch','Helvetica Neue',Helvetica,Arial,sans-serif"
  const P_ = 'margin:0 0 16px;font-size:15px;line-height:1.6;color:#C9CED3'
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#080808;color:#E8E8E8;${F}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#080808;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #15302F;border-radius:18px;max-width:520px;width:100%">
<tr><td style="padding:26px 32px 16px;border-bottom:1px solid #102221"><div style="${H};font-size:26px;font-weight:700;color:#E8E8E8"><span style="color:#E8E8E8">Vault</span><span style="color:#44C0B9">-It</span></div></td></tr>
<tr><td style="padding:24px 32px 8px">
<h1 style="margin:0 0 14px;${H};font-size:22px;font-weight:700;line-height:1.25;color:#E8E8E8">${esc(subject)}</h1>
${lines.map((l) => `<p style="${P_}">${esc(l)}</p>`).join('\n')}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr><td style="background:#E8C56A;border-radius:10px"><a href="${esc(c.portalUrl)}" style="display:inline-block;color:#1A1400;text-decoration:none;${H};font-weight:700;font-size:16px;padding:13px 24px">Cancel or manage your plan</a></td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px 24px;border-top:1px solid #102221">
<p style="margin:0 0 8px;font-size:12px;color:#E8E8E8">${esc(FCA)}</p>
<p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#9AA0A6">${esc(company)}</p>
<p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#9AA0A6">${esc(why)}</p>
<p style="margin:0;font-size:11px;line-height:1.6;color:#9AA0A6">&copy; 2026 Vault-It Ltd. All rights reserved.</p>
</td></tr></table></td></tr></table></body></html>`
  return { subject, html, text }
}
