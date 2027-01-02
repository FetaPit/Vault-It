// stripe-webhook: the only way an account becomes paid (secure paid gateway, owner 31 Oct 2026).
//   Stripe POSTs events here. The Stripe-Signature header is checked against STRIPE_WEBHOOK_SECRET (HMAC-SHA256, 5-minute window)
//   before anything is read; then the event is applied once through stripe_apply (migration 011), which also skips stale events.
//   checkout.session.completed / async_payment_succeeded → the account in client_reference_id (the app adds it to every Payment Link)
//   customer.subscription.created / updated / deleted    → renewals, late payments and cancellations
//   Everything else is acknowledged and ignored. Test-mode events are ignored unless STRIPE_ALLOW_TEST = 1.
// Tier and billing period (owner, 13 Nov 2026; migration 015): a payment says WHICH tier (vaulter | pioneer | founder) and HOW it is billed
//   (month | year | once), read from our own link and price ids, then the metadata.tier / metadata.interval our links and prices carry, then the
//   old metadata.plan names (monthly = Vaulter monthly, yearly = Pioneer yearly). The interval alone is never used to guess a tier: a Vaulter
//   yearly payment is not a Pioneer one. A checkout whose tier cannot be told changes nothing; a subscription event whose tier cannot be told
//   still updates the status and dates and leaves the tier as it was.
//   Order of work: apply migration 015, deploy this function, release the app, then switch the new Payment Links on.
// A payment for an account that has been deleted (owner, 2 Jan 2027: deleting an account cancels the plan): someone paid and deleted before this event
//   arrived, or paid through an old link afterwards. When stripe_apply matched nobody, the payment names an account and that account no longer exists, the
//   new subscription is cancelled at once (_shared/stripe-cancel.ts; no refund, so any money taken is for a person to look at). If the account cannot be
//   looked up or Stripe does not confirm, the answer is 500 and Stripe sends the event again. Without the secret STRIPE_CANCEL_KEY it is only logged.
// Deploy with --no-verify-jwt (Stripe sends no Supabase token; the signature is the check). Secrets: STRIPE_WEBHOOK_SECRET
// (several, comma-separated, while rotating), STRIPE_CANCEL_KEY (restricted key, Subscriptions: Write only), plus the usual SUPABASE_URL /
// SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { cancelPlans } from '../_shared/stripe-cancel.ts'

const SECRETS       = (Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
const SUPABASE_URL  = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY   = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const ALLOW_TEST    = Deno.env.get('STRIPE_ALLOW_TEST') === '1'
const TOLERANCE_S   = 300
const CANCEL_KEY    = (Deno.env.get('STRIPE_CANCEL_KEY') ?? '').trim()

type Tier = { tier: string; billing: string }
const T = (tier: string, billing: string): Tier => ({ tier, billing })
const VM = T('vaulter', 'month'), PY = T('pioneer', 'year'), FO = T('founder', 'once')
// The old one-value plan names: monthly = Vaulter monthly, yearly = Pioneer yearly, founder = Lifetime licence / Founding Member.
const LEGACY: Record<string, Tier> = {
  monthly: VM, yearly: PY, founder: FO,
  pioneer_monthly: VM, pioneer_monthly_tester: VM, pioneer_yearly: PY, pioneer_yearly_tester: PY, founding_member: FO, founding_member_tester: FO,
}
// Live Payment Links and prices (docs/OFFER_AND_PRICING.md). The link decides the tier; the metadata and the legacy names are fallbacks.
const LINK_TIER: Record<string, Tier> = {
  plink_1TdPyE9mgKf6HntyJ3h5SAhd: VM,                // monthly £5.99 (the old link on the Pioneer product; retired 1 Jan 2027)
  plink_1UWamD9mgKf6HntyUntyzIXi: VM,                // monthly, beta tester £3.99
  plink_1UWamA9mgKf6HntyEUGFyoUl: PY,                // yearly £49.99
  plink_1UWamF9mgKf6Hnty4WkoKDk4: PY,                // yearly, beta tester £21.99 (switched off 31 Oct)
  plink_1UWeLV9mgKf6HntypWOAliQr: PY,                // yearly, beta tester £39.99 (31 Oct)
  plink_1UWeLX9mgKf6Hnty371EuOTR: FO,                // Founding Member, beta tester £99 once (31 Oct)
  plink_1UWamU9mgKf6HntyFvzfNyKe: FO,                // Founding Member £149 once
  plink_1TdPyH9mgKf6Hnty9IT0ARfh: PY,                // the retired £59.99 yearly link (switched off; earlier buyers)
  // 13 Nov 2026, all switched off until the app that uses them is released:
  plink_1UbPcb9mgKf6HntypiCAPDqz: T('vaulter', 'year'),   // Vaulter yearly, beta £39.99
  plink_1UbPcd9mgKf6Hntyr33CGVez: T('vaulter', 'year'),   // Vaulter yearly £49.99
  plink_1UbPce9mgKf6HntyylLXRFg6: VM,                     // Vaulter monthly £5.99
  plink_1UbPcf9mgKf6HntyGNqI1QJ3: T('pioneer', 'month'),  // Pioneer monthly, beta £5.99
  plink_1UbPcg9mgKf6HntyYjN02YOU: T('pioneer', 'month'),  // Pioneer monthly £9.99
  plink_1UbPch9mgKf6Hnty5BRJAvVP: PY,                     // Pioneer yearly £79.99
  plink_1UbPci9mgKf6HntyJ3SnYk84: FO,                     // Founding Member £199 once
  // 29 Nov 2026 (v0.96 part D2), all OFF in Stripe until the release. The metadata (tier, interval, stage) already says the same: this is the belt and braces.
  plink_1Uh0p09mgKf6HntyaH86scPI: T('pioneer', 'month'),  // Pioneer monthly £7.99 (after the beta), 30-day trial
  plink_1Uh0p39mgKf6HntynFqotafr: T('pioneer', 'year'),   // Pioneer yearly £59.99 (after the beta), 30-day trial
  plink_1Uh1TP9mgKf6Hntyx6kypy0f: T('vaulter', 'year'),   // Vaulter yearly £39.99 (beta), NO trial: for QR-trial accounts (variant qr_no_trial)
  plink_1Uh1TS9mgKf6HntyNVmaTjUs: T('pioneer', 'month'),  // Pioneer monthly £5.99 (beta), NO trial: for QR-trial accounts (variant qr_no_trial)
}
const PRICE_TIER: Record<string, Tier> = {
  price_1TdPy79mgKf6Hnty9GNgtoIp: VM, price_1UWalr9mgKf6Hntyo8fCeWYH: VM, price_1UYB4B9mgKf6HntykphmVwvp: VM,   // monthly (the last is Vaulter £3.99)
  price_1UWalp9mgKf6HntyQzc6DFgy: PY, price_1UWalt9mgKf6Hntyj2Fu1WLO: PY, price_1UWeLL9mgKf6HntydosAUcXr: PY,   // yearly
  price_1UWam79mgKf6HntyipUcP8oo: FO, price_1UWeLN9mgKf6Hnty3Rboi2or: FO,                                       // Founding Member
  price_1UbPba9mgKf6HntyQlYl332s: T('vaulter', 'year'), price_1UbPbs9mgKf6HntyDoAyhjYq: T('vaulter', 'year'), price_1UbPbt9mgKf6HntyB1fL72qQ: VM,
  price_1UbPbu9mgKf6HntyyTMlEK8Y: T('pioneer', 'month'), price_1UbPbv9mgKf6HntyGcpvBozA: T('pioneer', 'month'), price_1UbPbw9mgKf6HntyJ3es3svT: PY,
  price_1UbPbx9mgKf6HntyjUxaM42U: FO,
  // 29 Nov 2026 (D2): Pioneer after the beta. The no-trial links reuse the two beta prices above (price_1UbPba..., price_1UbPbu...).
  price_1Uh0ok9mgKf6Hnty3y9vobeR: T('pioneer', 'month'),   // Pioneer £7.99 a month
  price_1TdPyB9mgKf6HntyvjViAMQg: T('pioneer', 'year'),    // Pioneer £59.99 a year
}
// metadata.tier + metadata.interval, as our new links, prices and subscriptions carry them
// deno-lint-ignore no-explicit-any
function metaTier(m: any): Tier | null {
  const t = String(m?.tier ?? ''), i = String(m?.interval ?? '')
  if (t === 'founder') return FO
  return (t === 'vaulter' || t === 'pioneer') && (i === 'month' || i === 'year') ? T(t, i) : null
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const te = new TextEncoder()
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('')
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 }

export async function verifySignature(body: string, header: string, secrets: string[], nowS = Date.now() / 1000): Promise<boolean> {
  if (!header || !secrets.length) return false
  let t = ''; const v1: string[] = []
  for (const part of header.split(',')) {
    const i = part.indexOf('='); if (i < 0) continue
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim()
    if (k === 't') t = v; else if (k === 'v1' && /^[0-9a-f]{64}$/.test(v)) v1.push(v)
  }
  if (!/^\d{1,12}$/.test(t) || !v1.length || Math.abs(nowS - Number(t)) > TOLERANCE_S) return false
  for (const s of secrets) {
    const key = await crypto.subtle.importKey('raw', te.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const mac = hex(await crypto.subtle.sign('HMAC', key, te.encode(t + '.' + body)))
    if (v1.some((x) => same(x, mac))) return true
  }
  return false
}

const idOf = (x: unknown): string | null => typeof x === 'string' ? x : (x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string') ? (x as { id: string }).id : null
const iso = (s: unknown): string | null => typeof s === 'number' && s > 0 ? new Date(s * 1000).toISOString() : null
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })

// deno-lint-ignore no-explicit-any
function checkoutArgs(ev: any) {
  const s = ev.data?.object ?? {}
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return null   // bank payments: async_payment_succeeded follows
  const t = LINK_TIER[idOf(s.payment_link) ?? ''] ?? metaTier(s.metadata) ?? LEGACY[String(s.metadata?.plan ?? '')]
    ?? (s.mode === 'payment' && (s.amount_total === 14900 || s.amount_total === 9900 || s.amount_total === 19900) && s.currency === 'gbp' ? FO : null)
  if (!t) return null                                                                            // not one of our plans, or its tier cannot be told
  const ref = typeof s.client_reference_id === 'string' && UUID_RE.test(s.client_reference_id) ? s.client_reference_id.toLowerCase() : null
  const created = (typeof ev.created === 'number' ? ev.created : 0)
  // until the subscription event brings the real period end: a month or a year from now, plus three days' grace
  const until = t.billing === 'once' ? null : iso(created + (t.billing === 'year' ? 368 : 34) * 86400)
  const email = s.customer_details?.email ?? s.customer_email ?? null
  return { p_kind: 'checkout', p_user: ref, p_email: typeof email === 'string' ? email.toLowerCase().slice(0, 254) : null,
    p_customer: idOf(s.customer), p_sub: idOf(s.subscription), p_plan: null, p_tier: t.tier, p_billing: t.billing, p_status: null, p_paid_until: until }
}

// deno-lint-ignore no-explicit-any
function subscriptionArgs(ev: any) {
  const o = ev.data?.object ?? {}
  const item = o.items?.data?.[0] ?? {}
  const ended = ev.type === 'customer.subscription.deleted'
  const end = o.current_period_end ?? item.current_period_end   // older API versions keep it on the subscription, newer on the item
  const price = item.price ?? item.plan ?? {}
  // the tier is never guessed from the interval: with no tier information the status and dates still apply and the tier stays as recorded
  const t = PRICE_TIER[idOf(price) ?? ''] ?? metaTier(o.metadata) ?? metaTier(price.metadata) ?? LEGACY[String(o.metadata?.plan ?? '')] ?? null
  const sub = t && t.tier !== 'founder' ? t : null              // a subscription event never makes anyone a founder
  return { p_kind: 'subscription', p_user: null, p_email: null, p_customer: idOf(o.customer), p_sub: idOf(o.id),
    p_plan: null, p_tier: sub ? sub.tier : null, p_billing: sub ? sub.billing : null, p_status: ended ? 'canceled' : String(o.status ?? ''),
    p_paid_until: ended ? (iso(o.ended_at) ?? iso(end)) : iso(end) }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' })
  if (!SECRETS.length || !SUPABASE_URL || !SERVICE_KEY) { console.error('stripe-webhook: not configured'); return json(500, { error: 'not configured' }) }
  const body = await req.text()
  if (body.length > 512 * 1024) return json(413, { error: 'too large' })
  if (!(await verifySignature(body, req.headers.get('stripe-signature') ?? '', SECRETS))) return json(400, { error: 'bad signature' })

  // deno-lint-ignore no-explicit-any
  let ev: any; try { ev = JSON.parse(body) } catch { return json(400, { error: 'bad json' }) }
  if (typeof ev?.id !== 'string' || !/^evt_[A-Za-z0-9]+$/.test(ev.id) || typeof ev.type !== 'string') return json(400, { error: 'not an event' })
  if (ev.livemode !== true && !ALLOW_TEST) return json(200, { ignored: 'test mode' })

  let args = null
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') args = checkoutArgs(ev)
  else if (ev.type === 'customer.subscription.created' || ev.type === 'customer.subscription.updated' || ev.type === 'customer.subscription.deleted') args = subscriptionArgs(ev)
  if (!args) {
    if (ev.type.startsWith('checkout.')) console.warn('stripe-webhook: a checkout whose plan could not be read, nothing recorded', ev.id, ev.type)   // a charged customer must be findable
    return json(200, { ignored: ev.type })
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const { data, error } = await admin.rpc('stripe_apply', { p_event: ev.id, p_created: iso(ev.created) ?? new Date().toISOString(), ...args })
  if (error) { console.error('stripe-webhook: stripe_apply failed', ev.id, error.message); return json(500, { error: 'not applied' }) }   // Stripe retries
  if (data === 'no_user') console.warn('stripe-webhook: no account matched', ev.id, ev.type)
  // the account in this payment has been deleted: end the plan it started
  if (ev.type.startsWith('checkout.') && args.p_user && args.p_sub && (data === 'no_user' || data === 'duplicate')) {
    let orphan = data === 'no_user'
    if (!orphan) {   // sent again: only if the first delivery matched nobody (it may have gone to a living account by its customer or address)
      const first = await admin.from('stripe_events').select('result').eq('id', ev.id).maybeSingle()
      if (first.error) { console.error('stripe-webhook: first result not read', ev.id, first.error.code); return json(500, { error: 'not checked' }) }
      orphan = first.data?.result === 'no_user'
    }
    if (orphan) {
      const who = await admin.auth.admin.getUserById(args.p_user)
      // only Supabase's own "user not found" means deleted; any other failure is not an answer
      const absent = !!who.error && (who.error.code === 'user_not_found' || (who.error.status === 404 && /^user not found$/i.test(who.error.message)))
      if (!absent && (who.error || !who.data?.user)) { console.error('stripe-webhook: account not looked up', ev.id, who.error?.status); return json(500, { error: 'not checked' }) }
      if (absent && !CANCEL_KEY) console.error('stripe-webhook: STRIPE_CANCEL_KEY is not set, cancel by hand: a plan for a deleted account', ev.id, args.p_sub)
      else if (absent) {
        const r = await cancelPlans(CANCEL_KEY, [args.p_sub], [])
        if (!r.ok) { console.error('stripe-webhook: plan of a deleted account not cancelled', ev.id, args.p_sub, r.reason); return json(500, { error: 'not cancelled' }) }
        console.warn('stripe-webhook: plan of a deleted account cancelled, check whether money was taken', ev.id, args.p_sub)
      }
    }
  }
  // the renewal reminder's facts (migration 023). A failure answers 500 so Stripe sends the event again (stripe_apply then says "duplicate" and the
  // note runs again): a lost cancel flag would send "you will be charged" to someone who cancelled. Before 023 is applied the function is missing: 200.
  const noteFailed = (e: { code?: string; message: string }) => {
    console.warn('stripe-webhook: subscription note failed (migration 023 applied?)', ev.id, e.message)
    return e.code !== 'PGRST202' && e.code !== '42883'
  }
  if (ev.type.startsWith('checkout.') && args.p_sub && args.p_user) {
    const link = await admin.rpc('stripe_link_subscription', { p_sub: args.p_sub, p_customer: args.p_customer, p_user: args.p_user })
    if (link.error && noteFailed(link.error)) return json(500, { error: 'not noted' })
  }
  if (ev.type.startsWith('customer.subscription.')) {
    const o = ev.data?.object ?? {}, item = o.items?.data?.[0] ?? {}, price = item.price ?? item.plan ?? {}
    const interval = price.recurring?.interval ?? price.interval
    const end = o.current_period_end ?? item.current_period_end
    const next = o.status === 'trialing' ? (o.trial_end ?? end) : end
    // a cancel date later than the next charge does not stop that charge
    const cancels = o.cancel_at_period_end === true || (typeof o.cancel_at === 'number' && o.cancel_at > 0 && (typeof next !== 'number' || o.cancel_at <= next))
    const qty = Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 1
    const note = await admin.rpc('stripe_note_subscription', {
      p_sub: idOf(o.id), p_customer: idOf(o.customer), p_status: ev.type === 'customer.subscription.deleted' ? 'canceled' : String(o.status ?? ''),
      p_cancel: cancels, p_period_end: iso(end), p_trial_end: iso(o.trial_end), p_billing: interval === 'year' ? 'year' : interval === 'month' ? 'month' : null,
      p_amount: Number.isInteger(price.unit_amount) ? price.unit_amount * qty : null, p_created: iso(ev.created),
      p_tier: args.p_tier, p_discounted: !!o.discount || (Array.isArray(o.discounts) && o.discounts.length > 0) })
    if (note.error && noteFailed(note.error)) return json(500, { error: 'not noted' })
  }
  return json(200, { result: data })
})
