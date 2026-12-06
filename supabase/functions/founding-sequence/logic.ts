// founding-sequence: who is due which email today. Pure functions, no network, so tests/test_founding_sequence.js can pin them with fixed dates.
//
// The five emails go on London calendar days 0, 2, 5, 9 and 14 counted from the day the person confirmed their address (docs/marketing/FOUNDING_MEMBER_SEQUENCE.md).
// Rules, all checked here as well as in the database (migration 022) so a change in one place cannot mail someone it should not:
//   - only status 'confirmed' AND marketing_consent (PECR), not a plan holder, never after unsubscribing;
//   - weekdays only (London), at most one email per person per London day, each email once, always in order (nobody gets email 3 after email 4);
//   - a step that is switched off or held (blocked) is skipped, and the next enabled one goes on its own day;
//   - an email more than LATE_DAYS after its day is dropped, not sent late; and a person who has had nothing starts only at email 1 within its window,
//     so switching the sender on never sends email 4 to someone confirmed three months ago (no back-catalogue send);
//   - nothing goes on or after 22 Feb 2027 (the beta close): the copy names beta prices, so it needs rewriting first.

export type Member = {
  id: string; email: string; status: string; marketing_consent: boolean; confirmed_at: string | null
  sent: number[]; last_sent_at: string | null; on_plan: boolean
}
export type Due = { id: string; email: string; step: number; day: number }
export type Opts = { enabled?: number[]; blocked?: number[] }

export const STEP_DAYS = [0, 2, 5, 9, 14]
export const LATE_DAYS = 7
export const BETA_CLOSE = Date.parse('2027-02-22T00:00:00Z')   // 22 Feb 2027 is a Monday in winter time: UTC midnight is London midnight

const LONDON = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
const WEEKDAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short' })

/** The London calendar date of an instant, as YYYY-MM-DD. */
export function londonDate(d: Date): string { return LONDON.format(d) }
const dayIndex = (ymd: string): number => { const [y, m, d] = ymd.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000) }
const asDate = (v: unknown): Date | null => { if (v == null || v === '') return null; const d = new Date(v as string); return isNaN(d.getTime()) ? null : d }

/** Whole London calendar days from the confirming day to now; NaN when the start is not a date. */
export function dayNumber(confirmedAt: string, now: Date): number {
  const s = asDate(confirmedAt)
  if (!s || isNaN(now.getTime())) return NaN
  return dayIndex(londonDate(now)) - dayIndex(londonDate(s))
}

export function isWeekend(now: Date): boolean { const w = WEEKDAY.format(now); return w === 'Sat' || w === 'Sun' }

/** The email this person is due now (1 to 5), or null. Never more than one per run. */
export function dueStep(c: Member, now: Date, opts: Opts = {}): number | null {
  if (!c || !c.email || typeof c.email !== 'string') return null
  if (c.status !== 'confirmed' || c.marketing_consent !== true || c.on_plan) return null
  const conf = asDate(c.confirmed_at)
  if (!conf || conf.getTime() > now.getTime() || isNaN(now.getTime())) return null
  if (now.getTime() >= BETA_CLOSE || isWeekend(now)) return null
  const blocked = new Set(opts.blocked ?? [])
  const enabled = new Set((opts.enabled ?? [1, 2, 3, 4, 5]).filter((s) => s >= 1 && s <= 5 && !blocked.has(s)))
  const sent = (Array.isArray(c.sent) ? c.sent : []).map(Number)
  const last = asDate(c.last_sent_at)
  if (last && londonDate(last) === londonDate(now)) return null   // one a day
  const day = dayNumber(c.confirmed_at as string, now)
  if (!(day >= 0)) return null
  let next: number | null = null
  if (sent.length === 0) { if (enabled.has(1)) next = 1 }
  else { const top = Math.max(...sent); for (let s = top + 1; s <= 5; s++) if (enabled.has(s)) { next = s; break } }
  if (next === null) return null
  const due = STEP_DAYS[next - 1]
  return day >= due && day <= due + LATE_DAYS ? next : null
}

export function selectDue(members: Member[] | null, now: Date, opts: Opts = {}): Due[] {
  const out: Due[] = []
  for (const c of members || []) {
    const step = dueStep(c, now, opts)
    if (step) out.push({ id: c.id, email: c.email, step, day: dayNumber(c.confirmed_at as string, now) })
  }
  return out
}
