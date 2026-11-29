// trial-reminders: who is due an email today. Pure functions, no network, so tests/test_trial_reminders.js can pin them with fixed dates.
//
// Day numbers are whole London calendar days since the day the trial started: the trial starts on day 0, so day 23 is 23 calendar days later
// and the 30-day trial ends 7 days after that (the owner's "day 23" and "day 29" are then "7 days left" and "ends tomorrow").
// Hand-worked: started 2 Dec 2026 14:05, ends 1 Jan 2027 14:05. 25 Dec is day 23 (7 days before 1 Jan); 31 Dec is day 29 (1 day before).
// The day is the London date (not the UTC date): a trial started at 23:30 UTC on 1 June 2026 started at 00:30 BST on 2 June.

export type Kind = 'day23' | 'day29'
export type Candidate = {
  user_id: string; email: string; started_at: string; ends_at: string
  on_plan: boolean; free_listed: boolean; opted_out: boolean; sent: string[]
}
export type Due = { user_id: string; email: string; kind: Kind; daysLeft: number; startedAt: string; endsAt: string }

// A missed run still catches up: day 23's email may go on days 23 to 26 (at least 4 days left), day 29's on days 29 to 30 (before the end).
const DAY23_LAST = 26
const DAY29_LAST = 30

const LONDON = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })

/** The London calendar date of an instant, as YYYY-MM-DD. */
export function londonDate(d: Date): string { return LONDON.format(d) }

const dayIndex = (ymd: string): number => { const [y, m, d] = ymd.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000) }
const asDate = (v: unknown): Date | null => { const d = new Date(v as string); return isNaN(d.getTime()) ? null : d }

/** Whole London calendar days from the start date to now; NaN when the start is not a date. */
export function dayNumber(startedAt: string, now: Date): number {
  const s = asDate(startedAt)
  if (!s || isNaN(now.getTime())) return NaN
  return dayIndex(londonDate(now)) - dayIndex(londonDate(s))
}

/** London calendar days from today to the day the trial ends; NaN when the end is not a date. */
export function daysLeft(endsAt: string, now: Date): number {
  const e = asDate(endsAt)
  if (!e || isNaN(now.getTime())) return NaN
  return dayIndex(londonDate(e)) - dayIndex(londonDate(now))
}

/** The email this person is due now, or null. Never more than one kind per run. */
export function dueKind(c: Candidate, now: Date): Kind | null {
  if (!c || !c.email || typeof c.email !== 'string') return null
  if (c.on_plan || c.free_listed || c.opted_out) return null
  const s = asDate(c.started_at), e = asDate(c.ends_at)
  if (!s || !e || s.getTime() > now.getTime() || e.getTime() <= now.getTime()) return null   // not started, or the trial is over (at ends_at exactly it is over)
  const n = dayNumber(c.started_at, now)
  if (!(n >= 23)) return null
  const sent = Array.isArray(c.sent) ? c.sent : []
  if (n >= 29 && n <= DAY29_LAST) return sent.includes('day29') ? null : 'day29'
  if (n <= DAY23_LAST) return sent.includes('day23') ? null : 'day23'
  return null
}

export function selectDue(cands: Candidate[], now: Date): Due[] {
  const out: Due[] = []
  for (const c of cands || []) {
    const kind = dueKind(c, now)
    if (kind) out.push({ user_id: c.user_id, email: c.email, kind, daysLeft: daysLeft(c.ends_at, now), startedAt: c.started_at, endsAt: c.ends_at })
  }
  return out
}
