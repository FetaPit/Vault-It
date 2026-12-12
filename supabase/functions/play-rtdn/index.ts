// play-rtdn: Google Play Real-time developer notifications, pushed by Pub/Sub (Google Play Billing, step 3; owner, 11 Dec 2026).
//   Pub/Sub POSTs { message: { data: base64(DeveloperNotification), messageId, publishTime }, subscription } to
//   https://<project>.supabase.co/functions/v1/play-rtdn?token=<PLAY_RTDN_SECRET>. The secret in the push URL is the check (compared in constant
//   time; no secret set = 503, fail closed). Moving to Pub/Sub's signed OIDC push token later is a possible hardening.
//   DeveloperNotification (CONFIRMED 11 Dec 2026): version, packageName, eventTimeMillis, plus one of subscriptionNotification,
//   oneTimeProductNotification, voidedPurchaseNotification, pendingRefundReviewNotification, testNotification.
//   A subscription notification is never trusted on its own: the purchase is read again from Google (subscriptionsv2, the source of truth),
//   mapped and applied once per messageId by play_apply (migration 022). REVOKED (12) and a voided subscription (productType 1) are refunds.
//   Answers: 200 for everything final (applied, conflict, duplicate, stale, no_user, token_other_account, trial_ineligible, refunded_final, ignored, unreadable), so Pub/Sub does
//   not retry; 500 when Google or the database could not be reached, so it does. 401 wrong secret, 405 not POST.
// Deploy with --no-verify-jwt (Pub/Sub sends no Supabase token). Secrets: PLAY_RTDN_SECRET, PLAY_SERVICE_ACCOUNT_JSON, SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY. Not deployed (owner's yes needed). Tested locally: tests/test_play_server.js.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { PACKAGE, readAndApply, readServiceAccount, sameSecret } from '../_shared/play-core.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SECRET       = Deno.env.get('PLAY_RTDN_SECRET') ?? ''
const SA           = readServiceAccount(Deno.env.get('PLAY_SERVICE_ACCOUNT_JSON'))
const ALLOW_TEST   = Deno.env.get('PLAY_ALLOW_TEST') === '1'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const ignored = (why: string) => { console.log('play-rtdn ignored:', why); return json({ ignored: why }) }

function decode(data: unknown): any {
  if (typeof data !== 'string' || !/^[A-Za-z0-9+/=_-]+$/.test(data)) return null
  try {
    const bin = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const j = JSON.parse(new TextDecoder().decode(bytes))
    return j && typeof j === 'object' && !Array.isArray(j) ? j : null
  } catch { return null }
}

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  if (!SECRET || !SUPABASE_URL || !SERVICE_KEY || !SA) return json({ error: 'not_configured' }, 503)
  if (!sameSecret(new URL(req.url).searchParams.get('token') ?? '', SECRET)) return json({ error: 'auth' }, 401)

  let push: any
  try { push = JSON.parse(await req.text()) } catch { return ignored('body') }
  const msg = push && push.message
  const messageId = msg && (msg.messageId ?? msg.message_id)
  if (typeof messageId !== 'string' || !messageId) return ignored('no_message_id')
  const dn = decode(msg.data)
  if (!dn) return ignored('unreadable')
  if (dn.packageName !== PACKAGE) return ignored('package')
  if (dn.testNotification) return json({ test: true })

  let token: string | null = null, notificationType: number | undefined, voided = false
  if (dn.subscriptionNotification) {
    token = dn.subscriptionNotification.purchaseToken; notificationType = Number(dn.subscriptionNotification.notificationType)
  } else if (dn.voidedPurchaseNotification) {
    if (Number(dn.voidedPurchaseNotification.productType) !== 1) return ignored('voided_one_time')   // 1 subscription, 2 one-time (CONFIRMED)
    token = dn.voidedPurchaseNotification.purchaseToken; voided = true
  } else return ignored('kind')                                                                     // one-time products, refund reviews
  if (typeof token !== 'string' || !token || token.length > 512) return ignored('token')

  const ms = Number(dn.eventTimeMillis)
  const eventTime = isFinite(ms) && ms > 0 ? new Date(ms).toISOString()
    : (typeof msg.publishTime === 'string' && isFinite(Date.parse(msg.publishTime)) ? new Date(msg.publishTime).toISOString() : new Date().toISOString())

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const o = await readAndApply(db, SA, { messageId: 'rtdn:' + messageId, eventTime, token, caller: null, notificationType, voided, allowTest: ALLOW_TEST })
  switch (o.kind) {
    case 'gone':          return ignored('gone')
    case 'google_error':  console.error('play-rtdn google:', o.detail); return json({ error: 'google' }, 500)
    case 'db_error':      console.error('play-rtdn db:', o.detail); return json({ error: 'server' }, 500)
    case 'unmapped':      if (o.reason !== 'pending') console.error('play-rtdn refused:', o.reason); return ignored(o.reason)
    case 'test_purchase': return ignored('test_purchase')
    case 'other_account': return ignored('other_account')
    case 'no_account_tag': return ignored('no_account_tag')
  }
  if (o.result === 'no_user' || o.result === 'token_other_account' || o.result === 'trial_ineligible') console.error('play-rtdn:', o.result)   // final: the owner reconciles by hand
  return json({ result: o.result })
}

Deno.serve(handle)
