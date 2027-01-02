// renewal-reminders: the card-trial and yearly renewal reminder (owner, 6 Dec 2026). Selection is _shared/renewal-reminder-rule.ts, the email is
// _shared/renewal-reminder-email.ts, the sender is the shared mail adapter (_shared/mail.ts), from hello@vault-it.co. Migration 023 is the database side.
//   POST, header x-reminders-key: <RENEWAL_REMINDERS_KEY>   called once a day by a schedule (pg_cron through pg_net, set up by hand with the owner's yes).
//   POST ...?dry=1   the same selection, sends and records nothing: answers who would get which reminder (addresses masked).
// Each reminder is claimed in the database before it is sent (at most once per user, kind and charge date); the claim is released if the send fails.
// A service notice about a charge, so no marketing stop link. Reads no figures from anyone's vault: only the subscription facts Stripe sent.
// Secrets: RENEWAL_REMINDERS_KEY (required; without it every call is refused). Optional: PORTAL_URL. Deploy with --no-verify-jwt. NOT deployed yet.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { selectRenewalDue, type Row } from '../_shared/renewal-reminder-rule.ts'
import { renderRenewalReminder } from '../_shared/renewal-reminder-email.ts'
import { sendMail, mailConfigured } from '../_shared/mail.ts'

const env = (k: string) => Deno.env.get(k) ?? ''
const te = new TextEncoder()
const PORTAL = 'https://billing.stripe.com/p/login/4gM9AN3D0gvv5yR7SS2VG00'
const SENDER = 'Vault-It <hello@vault-it.co>'
const MAX_PER_RUN = 100
const BUDGET_MS = 90_000   // stop starting sends well before the function is cut off; the next scheduled run takes what is left
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })
const mask = (e: string) => { const [l, d] = e.split('@'); return (l ? l[0] : '') + '***@' + (d ?? '') }
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('')
async function same(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false
  const [x, y] = (await Promise.all([crypto.subtle.digest('SHA-256', te.encode(a)), crypto.subtle.digest('SHA-256', te.encode(b))])).map(hex)
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0
}
const pounds = (p: number | null) => p == null ? '' : '£' + (p / 100).toFixed(2).replace(/\.00$/, '')
const planName = (tier: string, billing: string) => (tier === 'pioneer' ? 'Pioneer' : 'Vaulter') + (billing === 'year' ? ' yearly' : ' monthly')

type Db = { rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }> }
export type Message = { to: string; key: string; kind: string; subject: string; html: string; text: string }

export async function run(o: { db: Db; now: Date; dry: boolean; send: (m: Message) => Promise<boolean>; portalUrl?: string; clock?: () => number; budgetMs?: number }) {
  const { data, error } = await o.db.rpc('renewal_reminder_candidates', { p_now: o.now.toISOString() })
  if (error) throw new Error('candidates: ' + error.message)
  const rows = (data ?? []) as Row[]
  const ids = rows.map((r) => r.user_id)
  const { data: sentRows } = ids.length ? await o.db.rpc('renewal_reminder_sent', { p_users: ids }) : { data: [] }
  const sent = new Map<string, string[]>()
  for (const s of (sentRows ?? []) as { user_id: string; key: string }[]) sent.set(s.user_id, [...(sent.get(s.user_id) ?? []), s.key])
  const all = selectRenewalDue(rows.map((r) => ({ ...r, sent: sent.get(r.user_id) ?? [] })), o.now)
  const due = all.slice(0, MAX_PER_RUN), clock = o.clock ?? Date.now, started = clock()
  if (o.dry) return { dry: true, now: o.now.toISOString(), would_send: due.map((d) => ({ user_id: d.user_id, email: mask(d.email), kind: d.kind, charge_date: d.chargeDate })) }
  let n = 0, skipped = 0, failed = 0, tried = 0
  for (const d of due) {
    if (clock() - started >= (o.budgetMs ?? BUDGET_MS)) break
    tried++
    const { data: claimed, error: ce } = await o.db.rpc('renewal_reminder_claim', { p_user: d.user_id, p_key: d.key })
    if (ce) { console.error('claim failed:', ce.message); failed++; continue }
    if (claimed !== true) { skipped++; continue }
    let ok = false
    try {
      const mail = renderRenewalReminder({ kind: d.kind, planName: planName(d.tier, d.billing), amount: (d.discounted ? 'up to ' : '') + pounds(d.amountPence), chargeDate: d.chargeDate, portalUrl: o.portalUrl ?? PORTAL })
      ok = await o.send({ to: d.email, key: d.key, kind: d.kind, ...mail })
    } catch (e) { console.error('send threw:', String(e).slice(0, 120)) }
    if (ok) n++
    else { failed++; const { error: re } = await o.db.rpc('renewal_reminder_release', { p_user: d.user_id, p_key: d.key }); if (re) console.error('release failed:', re.message) }
  }
  return { dry: false, now: o.now.toISOString(), sent: n, skipped, failed, left: all.length - tried }
}

async function viaMail(m: Message): Promise<boolean> {
  return (await sendMail({ from: SENDER, to: [m.to], subject: m.subject, html: m.html, text: m.text, replyTo: 'hello@vault-it.co', idempotencyKey: m.key })).ok
}

Deno.serve(async (req: Request) => {
  if (!(await same(req.headers.get('x-reminders-key') ?? '', env('RENEWAL_REMINDERS_KEY')))) return json({ error: 'auth' }, 401)
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  if (!dry && !mailConfigured()) return json({ error: 'mail provider key is not set' }, 500)
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY')) as unknown as Db
  try { return json(await run({ db, now: new Date(), dry, send: viaMail, portalUrl: env('PORTAL_URL') || PORTAL })) }
  catch (e) { console.error('run failed:', String(e).slice(0, 160)); return json({ error: 'failed' }, 500) }
})
