// trial-reminders: the QR trial reminder emails, day 23 and day 29 (owner, 28 and 29 Nov 2026). Migration 019 is the database side.
//
//   POST, header x-reminders-key: <TRIAL_REMINDERS_KEY>   called once a day at 09:00 London time by pg_cron through pg_net
//                                                          (docs/TRIAL_REMINDERS_DEPLOY.sql). Nothing else may call it.
//   POST ...?dry=1   the same selection, but sends and records nothing: answers who would get which email (addresses masked).
//   GET or POST ...?stop=<user id>.<signature>   the "stop these emails" link in every email (and the one-click POST that mail apps send).
//                    The signature is HMAC-SHA256 of the user id under TRIAL_REMINDERS_KEY, so a link cannot be made for someone else.
//
// Who is due is decided in logic.ts (London calendar days from the trial start; not on a plan, not on the free-access list, not opted out,
// not sent already); the emails are rendered in email.ts and sent through Resend from hello@vault-it.co, the way send-auth-email does.
// Each email is claimed in the database before it is sent (trial_reminder_claim: at most once), and the claim is released if the send fails.
// No figures from anyone's vault are read: only the trial dates, the address and the plan flags.
//
// Secrets: TRIAL_REMINDERS_KEY (required; without it every call is refused), RESEND_API_KEY (already set). Optional: REMINDER_FROM (default
// "Vault-It <hello@vault-it.co>"; hello@ needs the vault-it.co domain verified in Resend), APP_URL (default https://app.vault-it.co/).
// Deploy with --no-verify-jwt (pg_cron sends the key, not a user token).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { selectDue, type Candidate, type Due } from './logic.ts'
import { renderReminder, SENDER } from './email.ts'

const env = (k: string) => Deno.env.get(k) ?? ''
const MAX_PER_RUN = 100   // the rest goes tomorrow; the catch-up days in logic.ts allow for it
const te = new TextEncoder()
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('')
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const plain = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Constant-time check: both sides are hashed first, so neither the content nor the length leaks through timing. */
async function same(given: string, expected: string): Promise<boolean> {
  if (!given || !expected) return false
  const [a, b] = await Promise.all([crypto.subtle.digest('SHA-256', te.encode(given)), crypto.subtle.digest('SHA-256', te.encode(expected))])
  const x = hex(a), y = hex(b); let d = 0
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i)
  return d === 0
}
async function sign(userId: string, key: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', te.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', k, te.encode('trial-reminders-stop:' + userId.toLowerCase())))
}
const stopUrl = async (userId: string, key: string) => `${env('SUPABASE_URL')}/functions/v1/trial-reminders?stop=${userId}.${await sign(userId, key)}`
const mask = (email: string) => { const [l, d] = email.split('@'); return (l ? l[0] : '') + '***@' + (d ?? '') }

type Db = { rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }> }
export type Message = { to: string; kind: string; subject: string; html: string; text: string; stopUrl: string }

/** One pass. `send` returns true when the email went. Exported for the tests, which give it a fixed clock. */
export async function run(o: { db: Db; now: Date; dry: boolean; send: (m: Message) => Promise<boolean>; key?: string }) {
  const { data, error } = await o.db.rpc('trial_reminder_candidates', { p_now: o.now.toISOString() })
  if (error) throw new Error('candidates: ' + error.message)
  const due: Due[] = selectDue((data ?? []) as Candidate[], o.now).slice(0, MAX_PER_RUN)
  if (o.dry) return { dry: true, now: o.now.toISOString(), would_send: due.map((d) => ({ user_id: d.user_id, email: mask(d.email), kind: d.kind, days_left: d.daysLeft })) }
  let sent = 0, skipped = 0, failed = 0
  for (const d of due) {
    const { data: claimed, error: ce } = await o.db.rpc('trial_reminder_claim', { p_user: d.user_id, p_kind: d.kind })
    if (ce) { console.error('claim failed:', ce.message); failed++; continue }
    if (claimed !== true) { skipped++; continue }   // another run has it
    let ok = false
    try {
      const stop = await stopUrl(d.user_id, o.key ?? env('TRIAL_REMINDERS_KEY'))
      const mail = renderReminder({ kind: d.kind, daysLeft: d.daysLeft, startedAt: d.startedAt, endsAt: d.endsAt, stopUrl: stop, appUrl: env('APP_URL') || 'https://app.vault-it.co/' })
      ok = await o.send({ to: d.email, kind: d.kind, ...mail, stopUrl: stop })
    } catch (e) { console.error('send threw:', String(e).slice(0, 120)) }
    if (ok) sent++
    else { failed++; const { error: re } = await o.db.rpc('trial_reminder_release', { p_user: d.user_id, p_kind: d.kind }); if (re) console.error('release failed:', re.message) }
  }
  return { dry: false, now: o.now.toISOString(), sent, skipped, failed }
}

async function viaResend(m: Message): Promise<boolean> {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env('REMINDER_FROM') || SENDER, to: [m.to], subject: m.subject, html: m.html, text: m.text,
        headers: { 'List-Unsubscribe': `<${m.stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }),
    })
    if (!r.ok) { console.error('Resend error:', r.status); return false }
    return true
  } catch (e) { console.error('Resend unreachable:', String(e).slice(0, 120)); return false }
}

Deno.serve(async (req: Request) => {
  const key = env('TRIAL_REMINDERS_KEY')
  const url = new URL(req.url)
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY')) as unknown as Db

  // the stop link: a valid signature, nothing else
  if (url.searchParams.has('stop')) {
    const [uid, sig] = (url.searchParams.get('stop') ?? '').split('.')
    if (!key || !uid || !sig || !UUID.test(uid) || !(await same(sig, await sign(uid, key)))) return plain('This link is not valid. To stop these emails, write to hello@vault-it.co.', 400)
    const { error } = await db.rpc('trial_reminder_stop', { p_user: uid.toLowerCase() })
    if (error) { console.error('stop failed:', error.message); return plain('Something went wrong. Please write to hello@vault-it.co and we will stop them by hand.', 500) }
    return plain('Done. You will get no more trial reminder emails from Vault-It. Your account and your figures are not affected.')
  }

  if (!(await same(req.headers.get('x-reminders-key') ?? '', key))) return json({ error: 'auth' }, 401)
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const dry = url.searchParams.get('dry') === '1'
  if (!dry && !env('RESEND_API_KEY')) return json({ error: 'RESEND_API_KEY is not set' }, 500)
  try { return json(await run({ db, now: new Date(), dry, send: viaResend })) }
  catch (e) { console.error('run failed:', String(e).slice(0, 160)); return json({ error: 'failed' }, 500) }
})
