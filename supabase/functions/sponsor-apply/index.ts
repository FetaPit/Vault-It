// sponsor-apply — stores an application for a membership sponsored by Vault-It (vault-it.co/apply, migration 023).
// Deploy with --no-verify-jwt. Sends no e-mail. Every accepted answer looks the same, new address or not.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const TURNSTILE_SECRET = Deno.env.get('TURNSTILE_SECRET') ?? ''
const PEPPER = Deno.env.get('PIN_PEPPER') ?? SERVICE_KEY
const PRIVACY_VERSION = 'apply-2026-12-31'
const EMAIL_RE = /^[A-Za-z0-9._%+'-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

// the only answers the form can give (the same words as site/apply.html)
const OPTIONS: Record<string, string[]> = {
  home: ['Renting', 'Living with family', 'Own with a mortgage', 'Other'],
  goal: ['Clearing debt', 'Building savings', 'A house deposit', 'Paying down a mortgage'],
  when: ['Under 1 year', '1 to 3 years', '3 to 5 years', 'Over 5 years', 'Not sure'],
  pay: ['Under £1,500', '£1,500 to £2,499', '£2,500 to £3,499', '£3,500 or more', 'Prefer not to say'],
  debt: ['None', 'Under £2,000', '£2,000 to £9,999', '£10,000 or more', 'Prefer not to say'],
  saved: ['Nothing yet', 'Under £1,000', '£1,000 to £4,999', '£5,000 or more', 'Prefer not to say'],
  track: ['I don’t', 'In my head', 'Paper or spreadsheet', 'A bank app', 'Another app'],
  often: ['Weekly', 'Monthly', 'Every few months', 'Not sure'],
  feedback: ['A short survey', 'A 20 minute call', 'No thanks'],
  priority: ['It is my top priority', 'Very important', 'Fairly important', 'I am just looking'],
  time: ['Under 10 minutes', '10 to 30 minutes', '30 to 60 minutes', 'Over an hour'],
  monthly: ['Yes', 'I will try', 'Not sure'],
}
const TRIED = ['Made a budget', 'Paid off some debt', 'Saved regularly', 'Got money advice', 'Nothing yet']
const HARD = ['No clear plan', 'Irregular income', 'Debt payments', 'Cost of living', 'Losing motivation', 'Something else']

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

async function sha256(s: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// migration 008's rate_hit; fails closed, keys are salted hashes
async function limited(admin: ReturnType<typeof createClient>, scope: string, id: string, limit: number): Promise<boolean> {
  const { data, error } = await admin.rpc('rate_hit', { p_key: scope + ':' + (await sha256(`${PEPPER}|${scope}|${id}`)).slice(0, 32), p_limit: limit, p_window_secs: 3600 })
  if (error) { console.error('rate_hit failed:', error.message); return true }
  return !(data as { allowed: boolean }[])?.[0]?.allowed
}

async function humanOk(token: string): Promise<boolean> {
  const form = new URLSearchParams({ secret: TURNSTILE_SECRET, response: token })
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form, signal: AbortSignal.timeout(4000) })
    const out = await res.json()
    return out.success === true && out.hostname === 'vault-it.co'
  } catch (e) { console.error('turnstile failed:', e); return false }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  let body: any
  try { body = await req.json() } catch { return reply(400, { error: 'Bad request' }) }
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const first = typeof body?.firstName === 'string' ? body.firstName.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60) : ''
  const a = body?.answers
  const valid = email.length <= 254 && EMAIL_RE.test(email) && first && body.adult === true && a && typeof a === 'object'
    && Object.keys(a).every((k) => k === 'hard' || k === 'tried' || Object.hasOwn(OPTIONS, k))
    && Object.entries(OPTIONS).every(([k, list]) => list.includes(a[k]))
    && Array.isArray(a.tried) && a.tried.length <= TRIED.length && a.tried.every((t: unknown) => TRIED.includes(t as string))
    && Array.isArray(a.hard) && a.hard.length <= 2 && a.hard.every((h: unknown) => HARD.includes(h as string))
  if (!valid) return reply(400, { error: 'Please check your answers.' })

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
  const token = typeof body.captchaToken === 'string' ? body.captchaToken : ''
  // a token that fails is refused; with no token (the check could not load) the limits are much lower
  if (token && TURNSTILE_SECRET && !(await humanOk(token))) return reply(400, { error: 'The human check failed. Please try again.' })
  const tight = !token && !!TURNSTILE_SECRET
  if (await limited(admin, 'apply-ip', ip, tight ? 5 : 30) || await limited(admin, tight ? 'apply-all-notoken' : 'apply-all', 'all', tight ? 60 : 300)) return reply(429, { error: 'Too many tries. Please try again later.' })

  const { error } = await admin.rpc('sponsor_apply', { p_email: email, p_first_name: first, p_answers: a, p_privacy_version: PRIVACY_VERSION })
  if (error) { console.error('sponsor_apply failed:', error.message); return reply(500, { error: 'We could not save that. Please try again.' }) }
  return reply(200, { success: true })
})
