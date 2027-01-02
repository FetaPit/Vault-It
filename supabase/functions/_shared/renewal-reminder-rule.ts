// Renewal reminder trigger rule (owner, 6 Dec 2026, "Build self-serve cancel now"): who is due a reminder today. Pure functions, no network, so
// tests/test_self_serve_cancel.js can pin them with fixed dates. The sender and the send log belong to the email engine; this only decides WHO and WHEN.
//
// Two reminders, both 3 London calendar days before the charge, with a catch-up for a missed run (still before the charge day):
//   first_charge     the card trial ends and the first payment is taken (Stripe status "trialing"); day 28 of 30 for a 30-day trial
//   yearly_renewal   a yearly plan renews (status "active", billing "year")
// Never: a monthly renewal, a plan set to cancel at the end of the period, any status other than trialing or active, the lifetime licence (no charge),
// an account with no address or no price from Stripe, or a charge date already in the sent list. Idempotency key: user_id:kind:chargeDate[:sub_id] (London date of the charge).
// Hand-worked: charge 31 Dec 14:00 -> 28 Dec yes, 27 Dec no, 29 and 30 Dec yes (catch-up), 31 Dec no.

export type Kind = 'first_charge' | 'yearly_renewal'
export type Row = {
  user_id: string; email: string; status: string; billing: string; tier?: string
  cancel_at_period_end: boolean; charge_at: string; amount_pence?: number | null; sent?: string[]; sub_id?: string; discounted?: boolean
}
export type Due = { key: string; user_id: string; email: string; kind: Kind; chargeDate: string; chargeAt: string; amountPence: number | null; tier: string; billing: string; daysLeft: number; discounted: boolean }

const LEAD = 3   // days before the charge

const LONDON = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
export const londonDate = (d: Date): string => LONDON.format(d)
const dayIndex = (ymd: string): number => { const [y, m, d] = ymd.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000) }

export function dueKind(r: Row): Kind | null {
  if (r.cancel_at_period_end) return null
  if (r.status === 'trialing') return 'first_charge'
  if (r.status === 'active' && r.billing === 'year') return 'yearly_renewal'
  return null
}

export function selectRenewalDue(rows: Row[], now: Date): Due[] {
  const out: Due[] = []
  if (isNaN(now.getTime())) return out
  for (const r of rows || []) {
    if (!r || typeof r.email !== 'string' || !r.email.includes('@')) continue
    const kind = dueKind(r)
    if (!kind) continue
    if (typeof r.amount_pence !== 'number' || !(r.amount_pence > 0)) continue   // no real amount from Stripe: no reminder rather than one that names no price
    const at = new Date(r.charge_at)
    if (isNaN(at.getTime()) || at.getTime() <= now.getTime()) continue
    const chargeDate = londonDate(at)
    const daysLeft = dayIndex(chargeDate) - dayIndex(londonDate(now))
    if (daysLeft < 1 || daysLeft > LEAD) continue
    const key = `${r.user_id}:${kind}:${chargeDate}` + (r.sub_id ? `:${r.sub_id}` : '')   // two subscriptions charging the same day get one each
    if ((r.sent ?? []).includes(key)) continue
    out.push({ key, user_id: r.user_id, email: r.email, kind, chargeDate, chargeAt: r.charge_at, amountPence: r.amount_pence ?? null, tier: r.tier ?? '', billing: r.billing, daysLeft, discounted: r.discounted === true })
  }
  return out
}
