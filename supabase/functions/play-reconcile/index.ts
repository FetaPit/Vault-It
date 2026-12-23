// play-reconcile: the daily re-read of Play purchases (Google Play Billing, step 3; owner, 11 Dec 2026). A missed or lost notification (for
//   example an expiry) would otherwise leave a row live; this reads every Play row that is live or ended in the last 60 days (never a refunded
//   one: a refund is final, and play_apply refuses to reopen it too) again from Google
//   (subscriptionsv2, the source of truth; a token is readable until 60 days after expiry, CONFIRMED) and applies it through play_apply as
//   'reconcile:<UTC day>:<token>', so a second run on the same day is a duplicate. It also makes any acknowledgement still pending.
//   POST with header x-reconcile-secret: <PLAY_RECONCILE_SECRET> (constant-time compare; no secret set = 503). Answers 200 { read, applied, gone,
//   refused, errors }. One failed read does not stop the rest.
//   Code only: NO schedule is set up. A daily pg_cron + pg_net call (like docs/TRIAL_REMINDERS_DEPLOY.sql) needs the owner's yes.
// Deploy with --no-verify-jwt. Secrets: PLAY_RECONCILE_SECRET, PLAY_SERVICE_ACCOUNT_JSON, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Not deployed.
// Tested locally: tests/test_play_server.js.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { readAndApply, readServiceAccount, sameSecret } from '../_shared/play-core.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SECRET       = Deno.env.get('PLAY_RECONCILE_SECRET') ?? ''
const SA           = readServiceAccount(Deno.env.get('PLAY_SERVICE_ACCOUNT_JSON'))
const ALLOW_TEST   = Deno.env.get('PLAY_ALLOW_TEST') === '1'
const MAX_ROWS     = 1000

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  if (!SECRET || !SUPABASE_URL || !SERVICE_KEY || !SA) return json({ error: 'not_configured' }, 503)
  if (!sameSecret(req.headers.get('x-reconcile-secret') ?? '', SECRET)) return json({ error: 'auth' }, 401)

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const cutoff = new Date(Date.now() - 60 * 864e5).toISOString()
  const { data: rows, error } = await db.from('entitlements').select('provider_ref, state').eq('provider', 'play').neq('state', 'refunded')
    .or(`state.in.(trial,active,grace,on_hold),period_end.gt.${cutoff}`).limit(MAX_ROWS)
  if (error) { console.error('play-reconcile list:', error.message); return json({ error: 'server' }, 500) }

  const day = new Date().toISOString().slice(0, 10)
  const out = { read: 0, applied: 0, gone: 0, refused: 0, errors: 0 }
  for (const r of rows ?? []) {
    const token = r && r.provider_ref
    if (typeof token !== 'string' || !token) continue
    out.read++
    const o = await readAndApply(db, SA, { messageId: `reconcile:${day}:${token}`, eventTime: new Date().toISOString(), token, caller: null, byToken: true, allowTest: ALLOW_TEST })
    if (o.kind === 'done') { if (o.result === 'applied' || o.result === 'conflict') out.applied++ }
    else if (o.kind === 'gone') out.gone++
    else if (o.kind === 'google_error' || o.kind === 'db_error') { out.errors++; console.error('play-reconcile', o.kind, o.detail) }
    else out.refused++
  }
  return json(out)
}

Deno.serve(handle)
