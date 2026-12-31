#!/usr/bin/env node
// Encrypt a private HTML deck into a password page: PBKDF2-SHA256 + AES-256-GCM (node built-ins only).
// The deck is encrypted once with a random key. Each reader has a slot that holds that key, their name and the date, encrypted under
// their own password. Names and passwords come from DECK_LABEL_1, DECK_PASSWORD_1, DECK_LABEL_2 ... only; never printed or written.
// Run:  bash tools/encrypt_deck.sh <plain.html>    (asks for each reader, then runs this)
// Steps for the owner: docs/DECK_PRIVATE.md
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const ITERATIONS = 600000, MIN_PASSWORD = 12, MAX_LABEL = 80, SLOT_BYTES = 256;

function seal(key, data) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);   // tag at the end, as WebCrypto expects it
  return { iv: iv.toString('base64'), ct: ct.toString('base64') };
}

function encrypt(plain, readers, date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) {
  const deckKey = crypto.randomBytes(32);
  const slots = readers.map(({ label, password }) => {
    const salt = crypto.randomBytes(16);
    const key = crypto.pbkdf2Sync(Buffer.from(password.normalize('NFC'), 'utf8'), salt, ITERATIONS, 32, 'sha256');
    const who = Buffer.from(JSON.stringify({ k: deckKey.toString('base64'), l: label, d: date }), 'utf8');
    return { salt: salt.toString('base64'), ...seal(key, Buffer.concat([who, Buffer.alloc(SLOT_BYTES - who.length, ' ')])) };   // padded: a slot never shows how long a name is
  });
  slots.sort(() => crypto.randomInt(3) - 1);   // the order says nothing about who was entered first
  return { v: 2, iter: ITERATIONS, ...seal(deckKey, plain), slots };
}

// ===== CONFIDENTIALITY NOTICE: the wording the reader must accept before the first slide. Draft, to be checked by a solicitor:
// ===== drop the approved text in here, then encrypt the deck again (docs/DECK_PRIVATE.md).
const NOTICE = {
  title: 'Confidential',
  body: [
    'This presentation is shared with you under the non-disclosure agreement between you and Vault-It Ltd. Please do not copy, forward, screenshot or share it, or its password, with anyone else.',
    'It is for discussion only. It is not an offer or an invitation to invest, and nothing in it is financial advice. Vault-It is not regulated by the FCA. Figures are estimates and plans, not promises.',
  ],
  button: 'I understand and agree',
};
// ===== end of notice wording

// The notice goes inside the deck before it is encrypted. It opens every time (nothing is stored), hides the deck until accepted
// and holds back the deck's keyboard shortcuts.
const gate = () => `
<style>
html.vi-gate body>:not(#vi-notice),html.vi-gate body>:not(#vi-notice) *{visibility:hidden!important}
#vi-notice{position:fixed;inset:0;z-index:2147483647;overflow:auto;display:flex;padding:20px 16px;box-sizing:border-box;background:#04090f;color:#E8E8E8;font:17px/1.5 'DM Sans',Arial,sans-serif;text-align:left}
#vi-notice div{box-sizing:border-box;margin:auto;width:100%;max-width:520px;padding:28px 24px;background:#0A1018;border:1px solid #15302F;border-radius:16px}
#vi-notice h2{margin:0 0 14px;padding:0;font:700 26px/1.2 'Chakra Petch','DM Sans',Arial,sans-serif;letter-spacing:0;text-transform:none;color:inherit}
#vi-notice p{margin:0 0 14px;padding:0;font:inherit;color:inherit}
#vi-notice button{width:100%;min-height:48px;margin-top:6px;border:0;border-radius:10px;background:#44C0B9;color:#00181A;font:700 17px 'Chakra Petch','DM Sans',Arial,sans-serif;cursor:pointer}
#vi-notice button:focus-visible{outline:2px solid #44C0B9;outline-offset:3px}
@media (prefers-color-scheme:light){#vi-notice{background:#F4F1EA;color:#101820}#vi-notice div{background:#fff;border-color:#CFD8D6}#vi-notice button{background:#0B6F6A;color:#fff}#vi-notice button:focus-visible{outline-color:#0B6F6A}}
</style>
<div id="vi-notice" role="dialog" aria-modal="true" aria-labelledby="vi-notice-title" aria-describedby="vi-notice-text"><div>
<h2 id="vi-notice-title">${NOTICE.title}</h2>
<section id="vi-notice-text" style="all:unset;display:block">${NOTICE.body.map((x) => '<p>' + x + '</p>').join('')}</section>
<button type="button">${NOTICE.button}</button>
</div></div>
<script>
(function () {
  var root = document.documentElement, box = document.getElementById('vi-notice'), ok = box.querySelector('button');
  var hold = function (e) { e.stopImmediatePropagation(); if (e.repeat) e.preventDefault(); };
  var keys = ['keydown', 'keyup', 'keypress'];
  root.classList.add('vi-gate');
  keys.forEach(function (k) { window.addEventListener(k, hold, true); });
  ok.addEventListener('click', function () {
    box.remove(); root.classList.remove('vi-gate');
    keys.forEach(function (k) { window.removeEventListener(k, hold, true); });
    window.dispatchEvent(new Event('resize'));
  });
  ok.focus();
})();
</script>
`;
const BODY = /<body(\s[^>]*)?>/i;
const withNotice = (plain) => String(plain).replace(BODY, (tag) => tag + gate());

const page = (data) => `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<title>Vault-It · Private deck</title>
<style>
@font-face{font-family:'Syne';font-weight:400 800;font-display:swap;src:url(/fonts/syne-var.woff2) format('woff2')}
@font-face{font-family:'DM Sans';font-weight:100 900;font-display:swap;src:url(/fonts/dm-sans-var.woff2) format('woff2')}
@font-face{font-family:'Share Tech Mono';font-display:swap;src:url(/fonts/share-tech-mono-400.woff2) format('woff2')}
@font-face{font-family:'Chakra Petch';font-weight:700;font-display:swap;src:url(/fonts/chakra-petch-700.woff2) format('woff2')}
:root{color-scheme:dark light;--bg:#04090f;--card:#0A1018;--line:#15302F;--text:#E8E8E8;--dim:#9bb0bd;--teal:#44C0B9;--onteal:#00181A;--err:#FF9B8F}
@media (prefers-color-scheme:light){:root{--bg:#F4F1EA;--card:#FFFFFF;--line:#CFD8D6;--text:#101820;--dim:#4A5A63;--teal:#0B6F6A;--onteal:#FFFFFF;--err:#9E1B14}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:var(--bg);color:var(--text);font:17px/1.5 'DM Sans',Arial,sans-serif}
main{width:100%;max-width:420px;padding:32px 24px;background:var(--card);border:1px solid var(--line);border-radius:16px}
.mark{font:800 26px 'Syne',Arial,sans-serif;margin:0 0 4px}.mark b{font-weight:inherit;color:var(--teal)}.mark .dot{display:inline-block;width:.3em;height:.17em;background:var(--teal);border-radius:2px;margin:0 .07em;transform:translateY(-.06em)}
.kicker{font:14px 'Share Tech Mono',monospace;letter-spacing:1px;color:var(--dim);margin:0 0 20px}
h1{font:700 24px/1.2 'Chakra Petch','DM Sans',Arial,sans-serif;margin:0 0 16px}
.nda{margin:0 0 20px;color:var(--dim)}
label{display:block;margin:0 0 6px}
input,button{width:100%;min-height:48px;border-radius:10px;font:inherit}
input{padding:0 14px;background:var(--bg);color:var(--text);border:1px solid var(--line)}
button{margin-top:12px;border:0;background:var(--teal);color:var(--onteal);font:700 17px 'Chakra Petch','DM Sans',Arial,sans-serif;cursor:pointer}
button:disabled{opacity:.6;cursor:progress}
input:focus-visible,button:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
#msg{min-height:1.5em;margin:12px 0 0;color:var(--err)}
.foot{font:13px 'Share Tech Mono',monospace;color:var(--dim);margin:16px 0 0}
</style></head><body>
<main>
<p class="mark" role="img" aria-label="Vault-It">Vault<i class="dot"></i><b>It</b></p>
<p class="kicker">PRIVATE INVESTOR DECK</p>
<h1>Enter the password to open the deck</h1>
<p class="nda">Confidential. Shared under a non-disclosure agreement. Please do not forward or copy.</p>
<form id="f"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required><button id="go" type="submit">Open the deck</button></form>
<p id="msg" role="alert"></p>
<p class="foot">Not regulated by the FCA. Not financial advice.</p>
<noscript><p>This page needs JavaScript to open the deck.</p></noscript>
</main>
<script id="deck-data" type="application/json">${JSON.stringify(data)}</script>
<script>
(function () {
  'use strict';
  var form = document.getElementById('f'), pw = document.getElementById('pw'), go = document.getElementById('go'), msg = document.getElementById('msg');
  var bytes = function (b) { return Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); }); };
  // Added by this page, not the deck, once the notice is accepted: a small corner line and a very faint tile over every slide. Fixed, so
  // it is there while scrolling, in presenter mode and on each printed page.
  var watermark = function (text) {
    var safe = text.replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
    var host = document.createElement('vi-mark');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;display:block!important;z-index:2147483646!important;pointer-events:none!important;user-select:none!important;-webkit-user-select:none!important';
    host.attachShadow({ mode: 'open' }).innerHTML = '<style>'
      + 'svg{position:absolute;inset:0;width:100%;height:100%;opacity:.06;fill:#fff;font:12px "Share Tech Mono",monospace}'
      + '.line{position:absolute;left:6px;bottom:2px;opacity:.16;color:#fff;font:10px/1.2 "Share Tech Mono",monospace;white-space:nowrap;user-select:none;-webkit-user-select:none}'
      + '@media print{svg{fill:#777}.line{color:#777}}'
      + '</style><svg><defs><pattern id="t" width="340" height="150" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><text x="0" y="20">' + safe + '</text><text x="170" y="95">' + safe + '</text></pattern></defs><rect width="100%" height="100%" fill="url(#t)"/></svg><div class="line">' + safe + '</div>';
    document.documentElement.appendChild(host);
  };
  if (!(window.crypto && crypto.subtle)) { msg.textContent = 'This browser cannot open the deck. Try an up to date browser over https.'; go.disabled = true; return; }
  form.addEventListener('submit', async function (e) {
    e.preventDefault(); msg.textContent = ''; go.disabled = true; go.textContent = 'Opening';
    try {
      var d = JSON.parse(document.getElementById('deck-data').textContent);
      var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.value.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
      var who = null;
      for (var i = 0; !who && i < d.slots.length; i++) {
        var s = d.slots[i];
        var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(s.salt), iterations: d.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        try { who = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(s.iv) }, key, bytes(s.ct)))); } catch (no) { /* not this slot */ }
      }
      if (!who) throw new Error('no slot');
      var deckKey = await crypto.subtle.importKey('raw', bytes(who.k), 'AES-GCM', false, ['decrypt']);
      var plain = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(d.iv) }, deckKey, bytes(d.ct)));
      pw.value = '';
      document.open(); document.write(plain); document.close();
      var mark = function () { watermark('Confidential · ' + who.l + ' · ' + who.d); }, accept = document.querySelector('#vi-notice button');
      if (accept) accept.addEventListener('click', mark, { once: true }); else mark();
    } catch (err) {
      go.disabled = false; go.textContent = 'Open the deck';
      msg.textContent = 'That password did not open the deck. Check it and try again.'; pw.select();
    }
  });
})();
</script></body></html>
`;

function fail(m) { console.error('encrypt_deck: ' + m); process.exit(1); }

function readReaders(env) {
  const found = [];
  for (let n = 1; env['DECK_PASSWORD_' + n] !== undefined || env['DECK_LABEL_' + n] !== undefined; n++) {
    const password = env['DECK_PASSWORD_' + n] || '', label = (env['DECK_LABEL_' + n] || '').trim();
    if (!label) fail('reader ' + n + ' has no name');
    if (Buffer.byteLength(label) > MAX_LABEL) fail('reader ' + n + ': keep the name under ' + MAX_LABEL + ' characters');
    if (password.length < MIN_PASSWORD) fail('reader ' + n + ': the password needs at least ' + MIN_PASSWORD + ' characters');
    if (password.trim().split(/[\s-]+/).length < 4 && password.length < 16) console.error('encrypt_deck: warning, reader ' + n + ' has a weak password (use 4 words or 16 characters)');
    if (found.some((r) => r.password.normalize('NFC') === password.normalize('NFC'))) fail('reader ' + n + ' has the same password as another reader');
    found.push({ label, password });
  }
  if (!found.length) fail('no readers: run bash tools/encrypt_deck.sh <plain.html>');
  return found;
}

function main(argv) {
  const args = argv.slice(); let out = path.join(ROOT, 'site', 'investor', 'index.html');
  const i = args.indexOf('--out'); if (i >= 0) { if (!args[i + 1]) fail('--out needs a path'); out = path.resolve(args[i + 1]); args.splice(i, 2); }
  if (args.length !== 1) fail('usage: bash tools/encrypt_deck.sh <plain.html> [--out <page.html>]');
  const src = path.resolve(args[0]);
  if (!fs.existsSync(src)) fail('no such file: ' + src);
  // a plaintext deck inside the repo could be committed to a public repository: refuse unless git ignores it
  const rel = path.relative(ROOT, src);
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
    try { cp.execFileSync('git', ['check-ignore', '-q', rel], { cwd: ROOT, stdio: 'ignore' }); }
    catch (e) { fail('keep the plaintext deck outside the repository (it is public): ' + rel); }
  }
  const found = readReaders(process.env);
  const plain = fs.readFileSync(src);
  if (!/^\s*<!doctype html/i.test(plain.subarray(0, 200).toString('utf8'))) fail('the deck must be a whole HTML page starting <!doctype html>');
  if (!BODY.test(plain.toString('utf8'))) fail('the deck needs a <body> tag, where the confidentiality notice goes');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page(encrypt(Buffer.from(withNotice(plain.toString('utf8')), 'utf8'), found)));
  console.log('encrypt_deck: wrote ' + path.relative(process.cwd(), out) + ' (' + Math.round(fs.statSync(out).size / 1024) + ' KB) for ' + found.length + ' reader(s). Commit that page only.');
}

module.exports = { encrypt, page, withNotice, NOTICE, ITERATIONS, MIN_PASSWORD };
if (require.main === module) main(process.argv.slice(2));
