// vcard-enquiry: the PT Live Design "virtual business card" enquiry form (page: site/digital-business-card).
//   POST {name, email, business, website?, phone?, purpose?, extras?:[animated|qr|nfc|savecontact|booking], notes?, consent:true, company_site (honeypot, must be empty), page?}
//        -> {ok:true}  and an e-mail to Pete (reply-to = the visitor). Nothing is stored: no table, no migration.
//   Errors: 400 {error:'invalid', field}, 413 too large, 429 {error:'rate_limited'}, 502 {error:'send_failed'} (the page then shows a mailto fallback), 405 not POST.
// A filled honeypot is answered with {ok:true} and nothing is sent, so a bot learns nothing.
// Limits reuse rate_hit (migration 008, already applied for the other functions) per IP and overall; if the counter cannot be read the enquiry still goes through.
//
// Secrets / settings: RESEND_API_KEY (required to send), VCARD_TO (default pete@ptlive.design, to be confirmed by the owner),
//   VCARD_FROM (default 'PT Live Design <hello@vault-it.co>': must be on a domain verified in Resend), VCARD_IP_PER_HOUR (5), VCARD_GLOBAL_PER_HOUR (60).
// Deploy (owner's yes first): supabase functions deploy vcard-enquiry --no-verify-jwt
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? ''
const SUPABASE_URL   = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY    = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const TO             = (Deno.env.get('VCARD_TO') || 'pete@ptlive.design').trim()
const FROM           = Deno.env.get('VCARD_FROM') || 'PT Live Design <hello@vault-it.co>'
const PEPPER         = Deno.env.get('PIN_PEPPER') ?? SERVICE_KEY
const num = (k: string, d: number) => { const n = parseInt(Deno.env.get(k) ?? '', 10); return n > 0 ? n : d }
const IP_PER_HOUR     = num('VCARD_IP_PER_HOUR', 5)
const GLOBAL_PER_HOUR = num('VCARD_GLOBAL_PER_HOUR', 60)

const MAX_BODY = 20_000
const EMAIL_RE = /^[A-Za-z0-9._%+'-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/
const EXTRAS: Record<string, string> = {
  animated: 'Animated signature or logo', qr: 'QR code', nfc: 'NFC tag or physical card', savecontact: 'Save contact button', booking: 'Booking link',
}
const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const oneLine = (v: string) => v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()   // \s also covers the line and paragraph separators U+2028 and U+2029
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
const rawIp = (req: Request) => req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'

async function limited(scope: string, id: string, limit: number): Promise<number> {
  if (!SUPABASE_URL || !SERVICE_KEY) return 0
  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
    const { data, error } = await admin.rpc('rate_hit', { p_key: scope + ':' + (await sha256(`${PEPPER}|${scope}|${id}`)).slice(0, 32), p_limit: limit, p_window_secs: 3600 })
    if (error) { console.error('rate_hit failed:', error.message); return 0 }
    const row = Array.isArray(data) ? data[0] : data
    return row && row.allowed === false ? Math.max(1, Number(row.retry_after) || 60) : 0
  } catch (e) { console.error('rate_hit threw:', e); return 0 }
}

type Clean = { name: string; email: string; business: string; website: string; phone: string; purpose: string; notes: string; extras: string[] }
function clean(b: any): { ok: true; v: Clean } | { ok: false; field: string } {
  const bad = (field: string) => ({ ok: false as const, field })
  if (!b || typeof b !== 'object') return bad('body')
  const text = (k: string, max: number, required: boolean, single = true): string | null => {
    const raw = b[k]
    if (raw === undefined || raw === null || raw === '') return required ? null : ''
    if (typeof raw !== 'string') return null
    const s = single ? oneLine(raw) : raw.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim()
    if (required && !s) return null
    return s.length > max ? null : s
  }
  const name = text('name', 100, true); if (name === null) return bad('name')
  const email = text('email', 120, true); if (email === null || !EMAIL_RE.test(email)) return bad('email')
  const business = text('business', 120, true); if (business === null) return bad('business')
  const website = text('website', 200, false); if (website === null) return bad('website')
  if (website && /^[a-z][a-z0-9+.-]*:/i.test(website) && !/^https?:\/\//i.test(website)) return bad('website')   // no javascript:, data: and the like
  const phone = text('phone', 40, false); if (phone === null) return bad('phone')
  const purpose = text('purpose', 2000, false, false); if (purpose === null) return bad('purpose')
  const notes = text('notes', 2000, false, false); if (notes === null) return bad('notes')
  const raw = b.extras === undefined ? [] : b.extras
  if (!Array.isArray(raw) || raw.length > 10 || raw.some((x: unknown) => typeof x !== 'string' || !(x in EXTRAS))) return bad('extras')
  if (b.consent !== true) return bad('consent')
  return { ok: true, v: { name, email, business, website, phone, purpose, notes, extras: [...new Set<string>(raw)] } }
}

function mail(v: Clean, page: string) {
  const extras = v.extras.map((k) => EXTRAS[k])
  const rows: [string, string][] = [['Name', v.name], ['Email', v.email], ['Business', v.business], ['Website', v.website || 'not given'], ['Phone or WhatsApp', v.phone || 'not given'],
    ['What the card is for', v.purpose || 'not given'], ['Extras', extras.length ? extras.join(', ') : 'none ticked'], ['Anything else', v.notes || 'not given']]
  const html = `<!DOCTYPE html><html lang="en-GB"><body style="margin:0;padding:24px;background:#f4f6f7;font-family:Arial,Helvetica,sans-serif;color:#10181c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #cfd8dc;border-radius:10px"><tr><td style="padding:22px 24px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#006780">Virtual business card enquiry</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3">${esc(v.business)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([k, val]) => `<tr><td style="padding:6px 12px 6px 0;vertical-align:top;font-size:13px;color:#5b6b73;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-size:14px;line-height:1.5;white-space:pre-wrap">${esc(val)}</td></tr>`).join('')}</table>
<p style="margin:18px 0 0;font-size:12px;color:#5b6b73">Reply to this e-mail to answer ${esc(v.name)} directly. Sent from the enquiry form${page ? ' at ' + esc(page) : ''}.</p>
</td></tr></table></body></html>`
  const text = ['Virtual business card enquiry', '', ...rows.map(([k, val]) => `${k}: ${val}`), '', `Reply to this e-mail to answer ${v.name} directly.`].join('\n')
  return { html, text, subject: oneLine(`Card enquiry: ${v.business} (${v.name})`).slice(0, 150) }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const len = Number(req.headers.get('content-length') ?? 0)
  if (len > MAX_BODY) return json({ error: 'too_large' }, 413)
  let raw = ''; try { raw = await req.text() } catch { return json({ error: 'invalid', field: 'body' }, 400) }
  if (raw.length > MAX_BODY) return json({ error: 'too_large' }, 413)
  let body: any; try { body = JSON.parse(raw) } catch { return json({ error: 'invalid', field: 'body' }, 400) }

  if (body && typeof body.company_site === 'string' && body.company_site.trim() !== '') return json({ ok: true })   // honeypot: thank the bot, send nothing
  const c = clean(body)
  if (!c.ok) return json({ error: 'invalid', field: c.field }, 400)

  const ip = rawIp(req)
  const retry = (await limited('vcard-ip', ip, IP_PER_HOUR)) || (await limited('vcard-all', 'all', GLOBAL_PER_HOUR))
  if (retry) return json({ error: 'rate_limited', retry_after: retry }, 429)

  if (!RESEND_API_KEY) { console.error('vcard-enquiry: RESEND_API_KEY is not set'); return json({ error: 'send_failed' }, 502 ) }
  const m = mail(c.v, typeof body.page === 'string' ? oneLine(body.page).slice(0, 200) : '')
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [TO], reply_to: c.v.email, subject: m.subject, html: m.html, text: m.text }),
    })
    if (!res.ok) { console.error('vcard-enquiry: Resend', res.status); return json({ error: 'send_failed' }, 502) }
  } catch (e) { console.error('vcard-enquiry: send threw', e); return json({ error: 'send_failed' }, 502) }
  return json({ ok: true })
})
