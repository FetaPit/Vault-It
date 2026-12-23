// play-verify: the Android app hands over a Play purchase token straight after a purchase (Google Play Billing, step 3; owner, 11 Dec 2026).
//   POST, Authorization: Bearer <the signed-in user's access token>, body { purchaseToken }.
//   The purchase is read from Google, never trusted from the app; a purchase Google holds for another account is refused; play_apply
//   (migration 022) writes it to the caller and refuses a token already bound to another account; a new purchase is then acknowledged.
//   Answers 200 { result, access } (access = vi_access_for the caller) · 202 pending (payment not through yet) · 400 bad body or unknown purchase ·
//   401 not signed in · 403 bought for another account, untagged (no_account_tag), or a trial product on an account that has had a trial (trial_used) · 409 the purchase belongs to another account · 422 a product we do not sell, or a
//   licence-test purchase (allowed only with PLAY_ALLOW_TEST=1) · 502 Google unreachable · 503 not configured · 500 database error.
// Secrets: PLAY_SERVICE_ACCOUNT_JSON, plus the usual SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Apply migration 022 before deploying.
// Not deployed (owner's yes needed). Built and tested locally only: tests/test_play_server.js.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { readAndApply, readServiceAccount } from '../_shared/play-core.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SA           = readServiceAccount(Deno.env.get('PLAY_SERVICE_ACCOUNT_JSON'))
const ALLOW_TEST   = Deno.env.get('PLAY_ALLOW_TEST') === '1'
const MAX_BODY     = 4096

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST')    return json({ error: 'method' }, 405)
  if (!SUPABASE_URL || !SERVICE_KEY || !SA) return json({ error: 'not_configured' }, 503)

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: u, error: uerr } = jwt ? await db.auth.getUser(jwt) : { data: null, error: true }
  const uid = u?.user?.id
  if (uerr || !uid) return json({ error: 'auth' }, 401)

  const raw = await req.text()
  if (raw.length > MAX_BODY) return json({ error: 'bad_request' }, 400)
  let body: any
  try { body = JSON.parse(raw) } catch { return json({ error: 'bad_request' }, 400) }
  const token = body && typeof body === 'object' ? body.purchaseToken : null
  if (typeof token !== 'string' || !token || token.length > 512) return json({ error: 'bad_request' }, 400)

  const o = await readAndApply(db, SA, { messageId: 'verify:' + crypto.randomUUID(), eventTime: new Date().toISOString(), token, caller: uid, allowTest: ALLOW_TEST })
  switch (o.kind) {
    case 'gone':          return json({ error: 'unknown_purchase' }, 400)
    case 'google_error':  console.error('play-verify google:', o.detail); return json({ error: 'google' }, 502)
    case 'unmapped':      return o.reason === 'pending' ? json({ pending: true }, 202) : json({ error: o.reason }, 422)
    case 'test_purchase': return json({ error: 'test_purchase' }, 422)
    case 'other_account': return json({ error: 'other_account' }, 403)
    case 'no_account_tag': return json({ error: 'no_account_tag' }, 403)   // owner, 12 Dec 2026: an untagged purchase is never bound
    case 'db_error':      console.error('play-verify db:', o.detail); return json({ error: 'server' }, 500)
  }
  if (o.result === 'token_other_account') return json({ error: 'other_account' }, 409)
  if (o.result === 'trial_ineligible') return json({ error: 'trial_used' }, 403)   // not acknowledged: Google refunds it
  const { data: acc } = await db.rpc('vi_access_for', { p_uid: uid })
  return json({ result: o.result, access: Array.isArray(acc) ? acc[0] ?? null : acc ?? null })
}

Deno.serve(handle)
