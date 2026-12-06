// Dry run for the Founding Member emails: renders all five to files so the owner can read them. Sends nothing, reads no database.
//   node tools/render_founding_emails.js [--out <folder>]     default folder: docs/marketing/founding-previews
// Writes email-1.html to email-5.html (open in a browser) and email-1.txt to email-5.txt (the plain-text part). The unsubscribe link in a preview is a
// stand-in; the real one is signed per person by the founding-sequence function. A held email (still carrying a [solicitor] marker) gets a banner saying so.
const fs = require('fs'), path = require('path'), vm = require('vm'), esbuild = require('esbuild');
const ROOT = path.join(__dirname, '..');
const a = process.argv.indexOf('--out');
const OUT = path.resolve(a > 0 ? process.argv[a + 1] : path.join(ROOT, 'docs/marketing/founding-previews'));
const r = esbuild.buildSync({ entryPoints: [path.join(ROOT, 'supabase/functions/founding-sequence/email.ts')], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent' });
const mod = { exports: {} };
vm.runInNewContext(r.outputFiles[0].text, { module: mod, exports: mod.exports, Intl, Math, JSON, Error });
const E = mod.exports;
fs.mkdirSync(OUT, { recursive: true });
const UNSUB = 'https://vault-it.co/sign-up/unsubscribe?u=EXAMPLE-ID&s=EXAMPLE-SIGNATURE';
const WHEN = ['day 0, on confirming', 'day 2', 'day 5', 'day 9', 'day 14'];
for (const n of E.STEPS) {
  const m = E.renderEmail({ step: n, unsubUrl: UNSUB, appUrl: 'https://app.vault-it.co/' });
  const held = E.isHeld(n);
  const banner = `<div style="background:#E8C56A;color:#080808;font:14px/1.4 Arial,sans-serif;padding:10px 16px;text-align:center">PREVIEW of email ${n}, sent ${WHEN[n - 1]}. Subject: ${m.subject.replace(/</g, '&lt;')}${held ? '. <strong>HELD, NOT SENDABLE: the [solicitor] markers must be cleared first.</strong>' : ''}</div>`;
  fs.writeFileSync(path.join(OUT, `email-${n}.html`), m.html.replace(/(<body[^>]*>)/, `$1${banner}`));
  fs.writeFileSync(path.join(OUT, `email-${n}.txt`), `Subject: ${m.subject}\nPreview: ${m.preheader}\nSent: ${WHEN[n - 1]}${held ? '\nHELD, NOT SENDABLE: the [solicitor] markers must be cleared first.' : ''}\n\n${m.text}\n`);
}
console.log('wrote 5 emails (html and txt) to ' + OUT);
