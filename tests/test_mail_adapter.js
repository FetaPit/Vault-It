// Mail adapter (supabase/functions/_shared/mail.ts): one place that sends e-mail, Resend by default, Lettermint when MAIL_PROVIDER=lettermint.
// HTTP is mocked; nothing is sent. Lettermint request shape is from its public docs (see docs/LETTERMINT.md for what is unconfirmed).
const fs = require('fs'), esbuild = require('esbuild');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const src = fs.readFileSync(require('./lib/inline_mail').MAIL, 'utf8');
const js = esbuild.transformSync(src, { loader: 'ts', format: 'cjs' }).code;
const load = (env) => { globalThis.Deno = { env: { get: k => env[k] } }; const m = { exports: {} }; new Function('module', 'exports', js)(m, m.exports); return m.exports; };
let calls = [], reply = () => new Response('{"ok":1}', { status: 200 });
globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init, body: init && init.body ? JSON.parse(init.body) : null }); return reply(); };
const MAIL = { from: 'Vault-It <hello@vault-it.co>', to: ['a@example.com'], subject: 'Hi', html: '<p>x</p>', text: 'x', replyTo: 'hello@vault-it.co', headers: { 'List-Unsubscribe': '<https://u>' } };

(async () => {
  // default = Resend, so nothing changes on deploy
  let m = load({ RESEND_API_KEY: 're_test' });
  ok(m.mailProvider() === 'resend' && m.mailConfigured() === true, 'default provider is Resend and is configured by RESEND_API_KEY');
  ok(load({}).mailConfigured() === false, 'no key, not configured');
  ok(load({ MAIL_PROVIDER: 'nonsense', RESEND_API_KEY: 'k' }).mailProvider() === 'resend', 'an unknown MAIL_PROVIDER falls back to Resend');
  ok(/onboarding@resend\.dev/.test(m.defaultFrom()), 'default sender under Resend is unchanged');
  m = load({ RESEND_API_KEY: 're_test' });   // Deno.env is global: reload so the key under test is the live one
  calls = []; let r = await m.sendMail(MAIL);
  const c = calls[0]; 
  ok(r.ok && calls.length === 1 && c.url === 'https://api.resend.com/emails' && c.init.headers.Authorization === 'Bearer re_test', 'Resend: POST api.resend.com/emails with a Bearer key');
  ok(c.body.from === MAIL.from && c.body.to[0] === 'a@example.com' && c.body.reply_to === 'hello@vault-it.co' && c.body.subject === 'Hi' && c.body.html && c.body.text && c.body.headers['List-Unsubscribe'], 'Resend: body carries from, to, reply_to, subject, html, text and headers');
  calls = []; await m.sendMail({ from: 'f', to: ['a@b.co'], subject: 's', html: 'h' });
  ok(!('reply_to' in calls[0].body) && !('text' in calls[0].body) && !('headers' in calls[0].body), 'Resend: absent optional fields are not sent');
  reply = () => new Response('{"message":"bad"}', { status: 422 }); r = await m.sendMail(MAIL);
  ok(r.ok === false && r.status === 422, 'Resend: a refusal comes back as ok:false with the status');
  reply = () => { throw new Error('network'); }; r = await m.sendMail(MAIL);
  ok(r.ok === false && r.status === 0, 'Resend: a network error comes back as ok:false, status 0 (never throws)');
  reply = () => new Response('{}', { status: 200 });

  // Lettermint
  m = load({ MAIL_PROVIDER: 'lettermint', LETTERMINT_API_TOKEN: 'lm_test' });
  ok(m.mailProvider() === 'lettermint' && m.mailConfigured() === true, 'MAIL_PROVIDER=lettermint selects Lettermint, configured by LETTERMINT_API_TOKEN');
  ok(load({ MAIL_PROVIDER: 'Lettermint ', LETTERMINT_API_TOKEN: 't' }).mailProvider() === 'lettermint', 'the switch ignores case and spaces');
  ok(load({ MAIL_PROVIDER: 'lettermint', RESEND_API_KEY: 're_test' }).mailConfigured() === false, 'Lettermint selected but only a Resend key present: not configured (fails loudly, no silent fallback)');
  ok(/vault-it\.co/.test(m.defaultFrom()) && !/resend\.dev/.test(m.defaultFrom()), 'default sender under Lettermint is on the verified vault-it.co domain, not resend.dev');
  m = load({ MAIL_PROVIDER: 'lettermint', LETTERMINT_API_TOKEN: 'lm_test' });
  calls = []; r = await m.sendMail(MAIL);
  const l = calls[0];
  ok(r.ok && calls.length === 1 && l.url === 'https://api.lettermint.co/v1/send', 'Lettermint: POST api.lettermint.co/v1/send');
  ok(l.init.headers['x-lettermint-token'] === 'lm_test' && !l.init.headers.Authorization, 'Lettermint: token goes in x-lettermint-token, not a Bearer header');
  ok(l.body.from === MAIL.from && l.body.to[0] === 'a@example.com' && l.body.subject === 'Hi' && l.body.html && l.body.text && l.body.headers['List-Unsubscribe'], 'Lettermint: body carries from, to, subject, html, text and headers');
  ok(JSON.stringify([].concat(l.body.reply_to)) === '["hello@vault-it.co"]', 'Lettermint: reply_to is sent');
  ok(!JSON.stringify(calls).includes('re_test'), 'Lettermint: no Resend key is ever sent');
  reply = () => new Response('{"message":"unauthorized"}', { status: 401 }); r = await m.sendMail(MAIL);
  ok(r.ok === false && r.status === 401, 'Lettermint: a refusal comes back as ok:false with the status');
  reply = () => new Response('{"message_id":"m1","status":"pending"}', { status: 202 }); r = await m.sendMail(MAIL);
  ok(r.ok === true && r.status === 202, 'Lettermint: 202 Accepted counts as sent');
  reply = () => { throw new Error('network'); }; r = await m.sendMail(MAIL);
  ok(r.ok === false && r.status === 0, 'Lettermint: a network error comes back as ok:false, status 0');

  // never log or return the recipient or the key
  const logged = []; const ce = console.error; console.error = (...a) => logged.push(a.join(' '));
  reply = () => new Response('{"message":"bad a@example.com"}', { status: 400 }); await m.sendMail(MAIL); console.error = ce;
  ok(!logged.join(' ').includes('a@example.com') && !logged.join(' ').includes('lm_test'), 'failures are logged without the recipient address or the key');

  // the six functions use the adapter and no longer call a provider directly
  const dir = require('path').join(require('./lib/vi').ROOT, 'supabase/functions') + '/'; const bad = [];
  for (const d of fs.readdirSync(dir)) { const p = dir + d + '/index.ts'; if (!fs.existsSync(p) || d === '_shared') continue; const t = fs.readFileSync(p, 'utf8'); if (/api\.resend\.com|api\.lettermint\.co/.test(t)) bad.push(d); }
  ok(bad.length === 0, 'no function calls a mail provider directly' + (bad.length ? ': ' + bad.join(', ') : ''));
  for (const d of ['send-auth-email', 'waitlist-join', 'waitlist-welcome', 'tester-feedback', 'feedback-digest']) ok(/_shared\/mail\.ts/.test(fs.readFileSync(dir + d + '/index.ts', 'utf8')), d + ' sends through the adapter');
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
