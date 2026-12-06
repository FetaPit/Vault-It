// founding-sequence: the Founding Member emails, five of them (owner, 6 Dec 2026 pick "Email engine live"). Migration 022 is the database side.
//
//   POST, header x-sequence-key: <FOUNDING_SEQUENCE_KEY>   called once a day at 09:00 London time by pg_cron through pg_net
//                                                          (docs/FOUNDING_SEQUENCE_DEPLOY.sql). Nothing else may call it.
//   POST ...?dry=1   the same selection, but sends and records nothing: answers who would get which email (addresses masked).
//
// Who is due is decided in logic.ts (London calendar days from confirming; confirmed AND ticked the news and offers box; not on a plan; weekdays; once
// each, in order); the emails are rendered in email.ts and sent through the shared mail adapter (Resend by default, Lettermint if MAIL_PROVIDER says so).
// Each email is claimed in the database before it is sent (founding_sequence_claim: at most once, and refused for anyone who has unsubscribed since the
// list was read), and the claim is released if the send fails. Every mail carries the signed unsubscribe link and List-Unsubscribe headers: the same
// link waitlist-join makes (signed with PIN_PEPPER, read here and never changed), so the existing unsubscribe page and function work unchanged.
// FAILS CLOSED: a live run sends nothing unless FOUNDING_SEQUENCE_STEPS names the emails that are switched on (for example "1,2,4,5"), and an email
// whose copy still carries a [solicitor] marker is never sent.
//
// Secrets: FOUNDING_SEQUENCE_KEY (required; without it every call is refused), FOUNDING_SEQUENCE_STEPS (which emails are on), PIN_PEPPER (already set),
// the mail key for the provider in use. Optional: FOUNDING_FROM, SITE_URL (default https://vault-it.co/), APP_URL (default https://app.vault-it.co/).
// Deploy with --no-verify-jwt (pg_cron sends the key, not a user token).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { selectDue, type Member } from './logic.ts'
import { renderEmail, isHeld, STEPS, SENDER, REPLY_TO } from './email.ts'
import { sendMail, mailConfigured } from '../_shared/mail.ts'

const env = (k: string) => Deno.env.get(k) ?? ''
const MAX_PER_RUN = 100   // the rest goes tomorrow; the late window in logic.ts allows for it
const te = new TextEncoder()
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('')
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const mask = (email: string) => { const [l, d] = email.split('@'); return (l ? l[0] : '') + '***@' + (d ?? '') }

async function same(given: string, expected: string): Promise<boolean> {
  if (!given || !expected) return false
  const [a, b] = await Promise.all([crypto.subtle.digest('SHA-256', te.encode(given)), crypto.subtle.digest('SHA-256', te.encode(expected))])
  const x = hex(a), y = hex(b); let d = 0
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i)
  return d === 0
}

/** The unsubscribe link, made exactly as waitlist-join makes it, so its own page and function accept it. */
export async function unsubscribeUrl(id: string, pepper: string, siteUrl: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', te.encode(pepper), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = hex(await crypto.subtle.sign('HMAC', key, te.encode('waitlist-unsub|' + id))).slice(0, 32)
  return `${siteUrl.replace(/\/?$/, '/')}sign-up/unsubscribe?u=${encodeURIComponent(id)}&s=${sig}`
}

type Db = { rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }> }
export type Message = { to: string; step: number; subject: string; html: string; text: string; unsubUrl: string }

const parseSteps = (v: string): number[] => v.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => n >= 1 && n <= 5)

/** One pass. `send` returns true when the email went. Exported for the tests, which give it a fixed clock. */
export async function run(o: { db: Db; now: Date; dry: boolean; send: (m: Message) => Promise<boolean>; enabled: number[]; pepper: string; siteUrl?: string; appUrl?: string }) {
  const { data, error } = await o.db.rpc('founding_sequence_candidates', { p_now: o.now.toISOString() })
  if (error) throw new Error('candidates: ' + error.message)
  const blocked = STEPS.filter((s) => isHeld(s))
  const due = selectDue((data ?? []) as Member[], o.now, { enabled: o.enabled, blocked }).slice(0, MAX_PER_RUN)
  if (o.dry) return { dry: true, now: o.now.toISOString(), enabled: o.enabled, held: blocked, would_send: due.map((d) => ({ email: mask(d.email), step: d.step, day: d.day })) }
  let sent = 0, skipped = 0, failed = 0
  for (const d of due) {
    const { data: claimed, error: ce } = await o.db.rpc('founding_sequence_claim', { p_id: d.id, p_step: d.step })
    if (ce) { console.error('claim failed:', ce.message); failed++; continue }
    if (claimed !== true) { skipped++; continue }   // another run has it, or the person has unsubscribed
    let ok = false
    try {
      const unsubUrl = await unsubscribeUrl(d.id, o.pepper, o.siteUrl || env('SITE_URL') || 'https://vault-it.co/')
      const mail = renderEmail({ step: d.step, unsubUrl, appUrl: o.appUrl || env('APP_URL') || 'https://app.vault-it.co/' })
      ok = await o.send({ to: d.email, step: d.step, subject: mail.subject, html: mail.html, text: mail.text, unsubUrl })
    } catch (e) { console.error('send threw:', String(e).slice(0, 120)) }
    if (ok) sent++
    else { failed++; const { error: re } = await o.db.rpc('founding_sequence_release', { p_id: d.id, p_step: d.step }); if (re) console.error('release failed:', re.message) }
  }
  return { dry: false, now: o.now.toISOString(), sent, skipped, failed }
}

async function viaMail(m: Message): Promise<boolean> {
  return (await sendMail({
    from: env('FOUNDING_FROM') || SENDER, replyTo: REPLY_TO, to: [m.to], subject: m.subject, html: m.html, text: m.text,
    headers: { 'List-Unsubscribe': `<${m.unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  })).ok
}

Deno.serve(async (req: Request) => {
  if (!(await same(req.headers.get('x-sequence-key') ?? '', env('FOUNDING_SEQUENCE_KEY')))) return json({ error: 'auth' }, 401)
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  const steps = parseSteps(env('FOUNDING_SEQUENCE_STEPS'))
  const pepper = env('PIN_PEPPER')
  if (!dry) {
    if (!steps.length) return json({ error: 'FOUNDING_SEQUENCE_STEPS names no email: nothing is switched on' }, 500)
    if (!pepper) return json({ error: 'PIN_PEPPER is not set: unsubscribe links cannot be signed' }, 500)
    if (!mailConfigured()) return json({ error: 'mail provider key is not set' }, 500)
  }
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY')) as unknown as Db
  try { return json(await run({ db, now: new Date(), dry, send: viaMail, enabled: dry && !steps.length ? STEPS : steps, pepper })) }
  catch (e) { console.error('run failed:', String(e).slice(0, 160)); return json({ error: 'failed' }, 500) }
})
