// One place that sends transactional e-mail. Every function that mails someone goes through sendMail().
// Provider switch: secret MAIL_PROVIDER = 'resend' (default, so a deploy changes nothing) or 'lettermint'.
// Keys (Supabase secrets, never in code): RESEND_API_KEY, LETTERMINT_API_TOKEN (a Lettermint project "Sending API" token).
// Switch-over order and rollback: docs/LETTERMINT.md. The privacy notice names the provider in use (VI_MAIL_PROVIDER in index.html).
// Lettermint request shape (POST /v1/send, x-lettermint-token) is from its public docs; see docs/LETTERMINT.md for what is unconfirmed.

export type Mail = {
  from: string
  to: string[]
  subject: string
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
  idempotencyKey?: string   // Resend only: the same key is not sent twice
}
export type MailResult = { ok: boolean; status: number }

export function mailProvider(): 'resend' | 'lettermint' {
  return (Deno.env.get('MAIL_PROVIDER') ?? '').trim().toLowerCase() === 'lettermint' ? 'lettermint' : 'resend'
}

// True when the selected provider has its key. No silent fallback to the other provider: a half-switched setup should fail loudly.
export function mailConfigured(): boolean {
  return mailProvider() === 'lettermint' ? !!Deno.env.get('LETTERMINT_API_TOKEN') : !!Deno.env.get('RESEND_API_KEY')
}

// Default sender when FROM_EMAIL is not set. Resend's test sender only works on Resend; Lettermint needs a verified domain.
export function defaultFrom(): string {
  return mailProvider() === 'lettermint' ? 'Vault-It <hello@vault-it.co>' : 'Vault-It <onboarding@resend.dev>'
}

// Sends one message. Never throws; logs the provider, status and message but never the recipient or any key.
export async function sendMail(m: Mail, timeoutMs = 10000): Promise<MailResult> {
  const provider = mailProvider()
  try {
    let url: string
    let headers: Record<string, string>
    let body: Record<string, unknown>
    if (provider === 'lettermint') {
      url = 'https://api.lettermint.co/v1/send'
      headers = { 'x-lettermint-token': Deno.env.get('LETTERMINT_API_TOKEN') ?? '', 'Content-Type': 'application/json' }
      body = { from: m.from, to: m.to, subject: m.subject }
      if (m.replyTo) body.reply_to = [m.replyTo]
    } else {
      url = 'https://api.resend.com/emails'
      headers = { 'Authorization': `Bearer ${Deno.env.get('RESEND_API_KEY') ?? ''}`, 'Content-Type': 'application/json' }
      body = { from: m.from, to: m.to, subject: m.subject }
      if (m.replyTo) body.reply_to = m.replyTo
      if (m.idempotencyKey) headers['Idempotency-Key'] = m.idempotencyKey
    }
    if (m.html) body.html = m.html
    if (m.text) body.text = m.text
    if (m.headers) body.headers = m.headers
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) })
    if (!r.ok) {
      const d = await r.json().catch(() => ({} as Record<string, unknown>))
      console.error(`mail (${provider}) refused: ${r.status} ${String((d as Record<string, unknown>).message ?? '').replace(/[^\s@]*@[^\s@]*/g, '[address]').slice(0, 120)}`)
    }
    return { ok: r.ok, status: r.status }
  } catch (e) {
    console.error(`mail (${provider}) unreachable:`, String(e).slice(0, 120))
    return { ok: false, status: 0 }
  }
}
