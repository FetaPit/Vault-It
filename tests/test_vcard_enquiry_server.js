// vcard-enquiry: the PT Live Design card enquiry form's server side. Validation, honeypot, the e-mail to Pete (escaped, reply-to the visitor),
// limits, and that a failed send is an honest error so the page can show the mailto fallback. Nothing is stored. Page: tests/test_vcard_form.js.
const fs = require('fs'); const esbuild = require('esbuild');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
let src = fs.readFileSync(require('path').join(require('./lib/vi').ROOT, 'supabase/functions/vcard-enquiry/index.ts'), 'utf8');
src = src.replace(/import \{ createClient \} from [^\n]+\n/, 'const createClient=globalThis.__createClient;\n');
const js = esbuild.transformSync(src, { loader: 'ts', format: 'cjs' }).code;

const rate = {}; let rateDown = false, sent = [], resendOk = true;
globalThis.__createClient = () => ({ rpc: async (fn, a) => {
  if (fn !== 'rate_hit') return { data: null, error: { message: 'unknown' } };
  if (rateDown) return { data: null, error: { message: 'missing' } };
  const now = Date.now(); let r = rate[a.p_key]; if (!r || r.start < now - a.p_window_secs * 1000) r = rate[a.p_key] = { n: 0, start: now }; r.n++;
  const allowed = r.n <= a.p_limit; return { data: [{ allowed, retry_after: allowed ? 0 : 60 }], error: null };
} });
globalThis.fetch = async (url, init) => { sent.push({ url, auth: init.headers.Authorization, body: JSON.parse(init.body) }); return resendOk ? { ok: true, json: async () => ({}) } : { ok: false, status: 500, json: async () => ({ message: 'nope' }) }; };
const BASE = { SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'svc', RESEND_API_KEY: 're_test', VCARD_IP_PER_HOUR: '5', VCARD_GLOBAL_PER_HOUR: '1000' };
const load = (env) => { globalThis.Deno = { env: { get: (k) => ({ ...BASE, ...env })[k] }, serve: (h) => { globalThis.__h = h; } }; new Function('require', 'module', 'exports', js)(require, { exports: {} }, {}); };
load({});
let n = 0;
const GOOD = { name: 'Sam Carter', email: 'sam@example.com', business: 'Carter & Sons', website: 'carter.example', phone: '+44 7700 900123', purpose: 'Links to WhatsApp and LinkedIn', extras: ['qr', 'nfc'], notes: 'Hello', consent: true, company_site: '' };
const call = async (body, ip, method = 'POST') => { const r = await globalThis.__h(new Request('http://x/vcard-enquiry', { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip || ('198.51.100.' + (++n % 250)) }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined })); let b = null; try { b = await r.json(); } catch (e) {} return { s: r.status, b, h: r.headers }; };

(async () => {
  let r = await call(GOOD);
  ok(r.s === 200 && r.b.ok === true && sent.length === 1, 'a good enquiry is accepted and e-mailed once');
  const m = sent[0].body;
  ok(sent[0].url === 'https://api.resend.com/emails' && sent[0].auth === 'Bearer re_test', 'sent through Resend with the server key');
  ok(m.to.length === 1 && m.to[0] === 'pete@ptlive.design', 'goes to pete@ptlive.design by default');
  ok(m.reply_to === 'sam@example.com', 'reply-to is the visitor, so Pete can just reply');
  ok(/Carter/.test(m.subject) && !/[\r\n]/.test(m.subject), 'subject names the business and has no line breaks');
  ok(/Sam Carter/.test(m.html) && /carter\.example/.test(m.html) && /WhatsApp and LinkedIn/.test(m.html) && /QR code/.test(m.html) && /NFC/.test(m.html), 'the e-mail carries every answer, extras by their plain names');
  ok(/Sam Carter/.test(m.text) && /sam@example\.com/.test(m.text) && /QR code/.test(m.text), 'plain-text copy too');
  ok(!/Vault-It|FCA/i.test(m.html), 'the e-mail is a PT Live Design e-mail, not Vault-It');
  ok(!/—/.test(m.html + m.text), 'no em dashes in the e-mail');

  // escaping: html in answers is inert
  sent = []; r = await call({ ...GOOD, business: '<img src=x onerror=alert(1)>', name: 'A"B\r\nBcc: x@y.z', notes: '<script>alert(1)</script>' });
  ok(r.s === 200 && !/<img|<script/i.test(sent[0].body.html) && !/[\r\n]/.test(sent[0].body.subject), 'HTML in answers is escaped and header injection cannot reach the subject');

  // honeypot: a bot is thanked and nothing is sent
  sent = []; r = await call({ ...GOOD, company_site: 'spam inc' });
  ok(r.s === 200 && r.b.ok === true && sent.length === 0, 'a filled honeypot is quietly thanked and nothing is e-mailed');

  // validation
  const bads = { name: '', email: 'nope', business: '', consent: false };
  for (const [k, v] of Object.entries(bads)) { r = await call({ ...GOOD, [k]: v }); ok(r.s === 400 && r.b.error === 'invalid' && r.b.field === k, 'refused: bad ' + k); }
  r = await call({ ...GOOD, consent: 'yes' }); ok(r.s === 400, 'consent must be exactly true');
  r = await call({ ...GOOD, extras: ['qr', 'rm -rf'] }); ok(r.s === 400 && r.b.field === 'extras', 'unknown extras refused');
  r = await call({ ...GOOD, purpose: 'x'.repeat(2001) }); ok(r.s === 400 && r.b.field === 'purpose', 'over-long text refused');
  r = await call({ ...GOOD, website: 'javascript:alert(1)' }); ok(r.s === 400 && r.b.field === 'website', 'a javascript: website refused');
  r = await call({ ...GOOD, website: '', phone: '', purpose: '', notes: '', extras: [] }); ok(r.s === 200, 'optional fields may be empty');
  r = await call('not json'); ok(r.s === 400, 'malformed body refused');
  r = await call('x'.repeat(30000)); ok(r.s === 413 || r.s === 400, 'an oversized body is refused');

  // limits: 5 an hour per IP in this test
  const ip = '203.0.113.9'; let last; for (let i = 0; i < 6; i++) last = await call(GOOD, ip);
  ok(last.s === 429 && last.b.error === 'rate_limited', 'one IP is limited');
  rateDown = true; r = await call(GOOD); rateDown = false; ok(r.s === 200, 'a limiter outage does not lose enquiries');

  // honest failure so the page can show the mailto fallback
  resendOk = false; r = await call(GOOD); resendOk = true; ok(r.s === 502 && r.b.error === 'send_failed', 'if the e-mail fails the caller is told (502), never a fake thanks');
  load({ RESEND_API_KEY: '' }); r = await call(GOOD); ok(r.s === 502 && r.b.error === 'send_failed', 'no e-mail key: 502, never a fake thanks');
  load({ VCARD_TO: 'other@ptlive.design' }); sent = []; await call(GOOD); ok(sent[0] && sent[0].body.to[0] === 'other@ptlive.design', 'the recipient can be changed with VCARD_TO, no code change');
  load({});

  r = await globalThis.__h(new Request('http://x/vcard-enquiry', { method: 'OPTIONS' })); ok(r.status === 204 && /POST/.test(r.headers.get('access-control-allow-methods')), 'CORS preflight answered');
  r = await call(null, null, 'GET'); ok(r.s === 405, 'only POST');
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED');
})();
