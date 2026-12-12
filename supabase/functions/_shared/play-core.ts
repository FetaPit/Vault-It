// Vault-It: Google Play Billing, the shared server side of play-verify, play-rtdn and play-reconcile (queue line "Google Play: both ways to
// subscribe"; owner, 11 Dec 2026). Reads a purchase from Google (purchases.subscriptionsv2.get, Google's source of truth), maps it
// (play-state.ts), applies it through play_apply (migration 022) and acknowledges a new purchase. Tested in tests/test_play_server.js.
//   Google access: a service account (PLAY_SERVICE_ACCOUNT_JSON, the JSON key file Play Console's API access gives) signs an RS256 JWT for the
//   androidpublisher scope, exchanged at its token_uri for an access token that is reused until a minute before it ends.
//   Acknowledgement: CONFIRMED that Google refunds and revokes a new subscription not acknowledged within three days. It is acknowledged only
//   after play_apply has written it to the right account (applied or conflict) and only in a state that gives access (trial, active,
//   grace, or cancelled with paid time left).
//   CONFIRMED against the Google Play Developer API reference (developers.google.com, read 11 Dec 2026): GET .../applications/{packageName}/
//   purchases/subscriptionsv2/tokens/{token}; POST .../applications/{packageName}/purchases/subscriptions/{subscriptionId}/tokens/{token}:acknowledge
//   (subscriptionId is the product id; optional since 21 May 2025, still accepted; the body is optional, empty here); both need the
//   androidpublisher scope. There is no subscriptionsv2 acknowledge method.
import { mapPlaySubscription, type PlayMapped } from './play-state.ts'

export const PACKAGE = 'co.vaultit.app'          // owner, 11 Dec 2026 (permanent)
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const LIVE = new Set(['trial', 'active', 'grace'])
// The purchase account tag (owner, 11 Dec 2026): the app tags each purchase (setObfuscatedAccountId) with the lowercase hex SHA-256 of the
// lower-case Supabase user id, never the plain id (Google: no personal data, at most 64 characters, a one-way hash recommended).
export async function accountTag(userId: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId.toLowerCase()))
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const isTag = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)

const b64url = (b: Uint8Array | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : b
  let s = ''; for (const x of bytes) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function pemToDer(pem: string): Uint8Array {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '')
  const bin = atob(body); const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

type SA = { client_email: string; private_key: string; token_uri?: string }
export function readServiceAccount(raw: string | undefined): SA | null {
  if (!raw) return null
  try { const j = JSON.parse(raw); return j && typeof j.client_email === 'string' && typeof j.private_key === 'string' ? j : null } catch { return null }
}

let cached: { who: string; token: string; until: number } | null = null
async function accessToken(sa: SA): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  if (cached && cached.who === sa.client_email && cached.until > now) return cached.token
  const aud = sa.token_uri || 'https://oauth2.googleapis.com/token'
  const unsigned = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' +
    b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud, iat: now, exp: now + 3600 }))
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)))
  const res = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + b64url(sig) }).toString() })
  if (!res.ok) throw new Error('google token exchange ' + res.status)
  const j = await res.json()
  if (!j || typeof j.access_token !== 'string') throw new Error('google token exchange: no token')
  cached = { who: sa.client_email, token: j.access_token, until: now + Math.max(60, Number(j.expires_in) || 3600) - 60 }
  return j.access_token
}

// purchases.subscriptionsv2.get. 'gone' = final, never retried: 404 notFound, 410 purchaseTokenNoLongerValid or subscriptionNoLongerAvailable
// (over 60 days since expiry), 400 invalidValue (a malformed token) and the other 400s (CONFIRMED error table). 5xx and anything else is retried.
async function getSubscription(sa: SA, token: string): Promise<{ ok: true; body: any } | { ok: false; gone: boolean; status: number }> {
  const at = await accessToken(sa)
  const res = await fetch(API + PACKAGE + '/purchases/subscriptionsv2/tokens/' + encodeURIComponent(token), { headers: { Authorization: 'Bearer ' + at } })
  if (res.ok) return { ok: true, body: await res.json() }
  if (res.status === 400) console.error('play: Google refused the token read (400)')
  return { ok: false, gone: res.status === 400 || res.status === 404 || res.status === 410, status: res.status }
}
async function acknowledge(sa: SA, productId: string, token: string): Promise<boolean> {
  try {
    const at = await accessToken(sa)
    const res = await fetch(API + PACKAGE + '/purchases/subscriptions/' + encodeURIComponent(productId) + '/tokens/' + encodeURIComponent(token) + ':acknowledge',
      { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: '{}' })
    if (!res.ok) console.error('play acknowledge failed:', res.status)
    return res.ok
  } catch (e) { console.error('play acknowledge threw:', String(e).slice(0, 120)); return false }
}

export type Outcome =
  | { kind: 'gone' } | { kind: 'google_error'; detail: string } | { kind: 'unmapped'; reason: string } | { kind: 'test_purchase' }
  | { kind: 'other_account' } | { kind: 'no_account_tag' } | { kind: 'db_error'; detail: string }
  | { kind: 'done'; result: string; mapped: Extract<PlayMapped, { ok: true }>; acked: boolean }

// Read one purchase from Google, map it, apply it, acknowledge it if new.
//   caller: the signed-in account (play-verify): a purchase Google holds for another account is refused, and the caller is the account written.
//   byToken (play-reconcile): no account is passed; play_apply finds the row by the purchase token (a re-read never binds a new account).
//   Otherwise (play-rtdn) the account is looked up from the purchase's hashed tag (play_account_for_tag, migration 022); a tag that is not one
//   of our hashes, or matches no account, is passed as null and play_apply finds the account by the token.
//   For play-verify the tag must be the caller's own hash: no tag, a plain user id or another account's hash is refused.
export async function readAndApply(db: any, sa: SA, o: { messageId: string; eventTime: string; token: string; caller?: string | null;
  notificationType?: number; voided?: boolean; allowTest: boolean; byToken?: boolean }): Promise<Outcome> {
  let g
  try { g = await getSubscription(sa, o.token) } catch (e) { return { kind: 'google_error', detail: String(e).slice(0, 120) } }
  if (!g.ok) return g.gone ? { kind: 'gone' } : { kind: 'google_error', detail: 'status ' + g.status }
  const m = mapPlaySubscription(g.body, { notificationType: o.notificationType, voided: o.voided })
  if (!m.ok) return { kind: 'unmapped', reason: m.reason }
  if (m.testPurchase && !o.allowTest) return { kind: 'test_purchase' }
  let user: string | null
  if (o.caller) {
    // owner, 12 Dec 2026: the app always tags the purchase, so a purchase with no tag is refused (nothing written, not acknowledged)
    if (!m.accountId) return { kind: 'no_account_tag' }
    if (m.accountId !== await accountTag(o.caller)) return { kind: 'other_account' }
    user = o.caller
  } else if (!o.byToken && isTag(m.accountId)) {
    const { data, error } = await db.rpc('play_account_for_tag', { p_tag: m.accountId })
    if (error) return { kind: 'db_error', detail: String(error.message || error).slice(0, 120) }
    user = typeof data === 'string' && data ? data : null
  } else user = null
  const { data, error } = await db.rpc('play_apply', {
    p_message_id: o.messageId, p_event_time: o.eventTime, p_user: user, p_token: o.token, p_product: m.productId, p_base_plan: m.basePlanId,
    p_tier: m.tier, p_billing: m.billing, p_state: m.state, p_period_end: m.periodEnd, p_grace_until: m.graceUntil })
  if (error) return { kind: 'db_error', detail: String(error.message || error).slice(0, 120) }
  const result = String(data)
  let acked = false
  // acknowledge whatever still gives access, including a purchase already cancelled with paid time left (unacknowledged, Google would refund it)
  const gives = LIVE.has(m.state) || (m.state === 'cancelled' && !!m.periodEnd && Date.parse(m.periodEnd) > Date.now())
  if ((result === 'applied' || result === 'conflict') && gives && !m.acknowledged) acked = await acknowledge(sa, m.productId, o.token)
  if (result === 'conflict') console.error('play: double subscription (Stripe and Play) flagged for the owner')
  return { kind: 'done', result, mapped: m, acked }
}

// constant-time comparison of two secrets
export function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b)
  let d = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return d === 0 && a.length > 0
}
