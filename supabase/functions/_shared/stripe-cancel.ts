// Ends Stripe subscriptions at once, for an account that is being deleted (owner, 2 Jan 2027). Used by pin-auth ('delete') and stripe-webhook (a payment
// that lands for an account already deleted). Plain fetch, no SDK. The key is the secret STRIPE_CANCEL_KEY: a restricted key, Subscriptions: Write only.
//   Reads everything first (each subscription we know, then every subscription of each customer we know), then cancels, so a plan that cannot be read stops
//   the job before anything changes. Cancel = DELETE /v1/subscriptions/{id} with Stripe's defaults: immediate, no proration, no final invoice, no refund,
//   and Stripe stops collecting any open invoice automatically.
//   ok is true only when Stripe itself says every one of them has ended. A plan Stripe does not know (404) is a failure: the key may belong to another
//   Stripe account. The reason is safe to log: ids and codes only, never Stripe's message (it can carry an address) and never the key.
const STRIPE_SUBS = 'https://api.stripe.com/v1/subscriptions'
const STRIPE_TIMEOUT_MS = 10_000
const STRIPE_MAX_PAGES = 50
const STRIPE_ENDED = ['canceled', 'incomplete_expired']   // can never charge again

export type CancelResult = { ok: boolean; cancelled: number; reason?: string }   // cancelled = plans seen running by this call and now ended

// deno-lint-ignore no-explicit-any
async function stripeCall(key: string, method: string, path: string, what: string): Promise<any> {
  // deno-lint-ignore no-explicit-any
  let res: Response, body: any
  try {
    res = await fetch(STRIPE_SUBS + path, { method, headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(STRIPE_TIMEOUT_MS) })
    body = await res.json()
  } catch (e) { throw new Error(`${method} ${what}: no usable answer (${String((e as Error)?.name ?? 'error')})`) }
  if (!res.ok) throw new Error(`${method} ${what}: ${res.status} ${String(body?.error?.code ?? body?.error?.type ?? '')}`.trim())
  return body
}
async function stripeStatus(key: string, id: string): Promise<string> {
  const s = await stripeCall(key, 'GET', '/' + encodeURIComponent(id), id)
  if (s?.id !== id || typeof s.status !== 'string') throw new Error(`GET ${id}: not a subscription`)
  return s.status
}

export async function cancelPlans(key: string, subs: string[], customers: string[]): Promise<CancelResult> {
  let cancelled = 0
  try {
    const status = new Map<string, string>()
    for (const id of new Set(subs)) status.set(id, await stripeStatus(key, id))
    for (const cus of new Set(customers)) {
      for (let after = '', page = 1; ; page++) {
        const l = await stripeCall(key, 'GET', `?customer=${encodeURIComponent(cus)}&status=all&limit=100${after && '&starting_after=' + encodeURIComponent(after)}`, 'list ' + cus)
        if (!Array.isArray(l?.data)) throw new Error(`GET list ${cus}: not a list`)
        for (const s of l.data) {
          if (typeof s?.id !== 'string' || typeof s.status !== 'string') throw new Error(`GET list ${cus}: not a subscription`)
          status.set(s.id, s.status)
        }
        if (l.has_more !== true) break
        if (!l.data.length || page >= STRIPE_MAX_PAGES) throw new Error(`GET list ${cus}: does not end`)
        after = l.data[l.data.length - 1].id
      }
    }
    for (const [id, st] of status) {
      if (STRIPE_ENDED.includes(st)) continue
      let why = ''
      try { const s = await stripeCall(key, 'DELETE', '/' + encodeURIComponent(id), id); if (s?.id !== id || s.status !== 'canceled') why = `DELETE ${id}: not confirmed` } catch (e) { why = (e as Error).message }
      // lost answer, or the same request twice (Stripe answers 404 to a second cancel): believe only what Stripe says the plan is now
      if (why && !STRIPE_ENDED.includes(await stripeStatus(key, id).catch(() => ''))) throw new Error(why)
      cancelled++
    }
    return { ok: true, cancelled }
  } catch (e) { return { ok: false, cancelled, reason: (e as Error).message } }
}
