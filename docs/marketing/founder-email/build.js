// E-mail kit for Pete Thickett: founder of PT Live Design and Vault-It. Draft only: nothing here sends anything.
// Three footers (animated GIF, 560 x 48 shown, drawn at 2x; everything left aligned to the same 22 px edge as the photo and the legal line, owner 27 Nov) and the signature that goes with each:
//   founder           both brands, for ptlived@gmail.com and pete@ptlive.design       -> founder-signature.html
//   vault-it-founder  Vault-It, "From the founder", for pete@vault-it.co              -> vault-it-founder-signature.html
//   vault-it          Vault-It, "The Vault-It team", for hello@vault-it.co            -> hello-signature.html
// plus founder-email.html, the full founder template (and -preview.html with local images).
// Images go to ../email-media/public/ and are served at https://media.vault-it.co (deploy: see ../email-media/README.md).
// Motion is the brand book's own "Turn the dial" (brand/vault-it-brand-book.html, turnDial): on the full dial
// (brand/vault-it-logo-mark-full.svg) the tick ring turns 60 degrees in 900 ms on cubic-bezier(.2,.8,.2,1); the V, bolts and brick stay still.
// 60 ticks with a long one every 30 degrees, so the turned ring matches the start and the loop is seamless.
// Frame one is the finished still (Outlook on Windows shows only frame one); plays 3 times, then rests.
// PT Live Design: the owner's own logo, brand/ptlive/pt-live-design-logo.png, used as supplied with no words beside it (or --ptl-logo another file).
// Run (Git Bash, repo root):  node docs/marketing/founder-email/build.js [--ptl-logo path/to/logo.png] [--shots]
// Needs Chromium (Playwright's copy, or set CHROME=path) and network once for the Google Fonts files.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '../../..'), OUT = __dirname, MEDIA = path.resolve(__dirname, '../email-media/public');
const MEDIA_URL = 'https://media.vault-it.co/';
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const CHROME = process.env.CHROME || path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe');
const W = 560, FW = 360, H = 44, SCALE = 2;   // W: the card; FW: the footer image, left aligned at its natural size so it shrinks less on a phone
const TURN_MS = 900, FRAME_MS = 40, N = Math.round(TURN_MS / FRAME_MS);   // frames 0..N; frame N is the rest state again
const HOLD_MS = 2400;

// ---------- footer graphics ----------
const icon = fs.readFileSync(path.join(ROOT, 'brand/vault-it-logo-mark-full.svg'), 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '')
  .replace('<g class="ticks" style="', '<g class="ticks" id="ticks" style="');
if (!icon.includes('id="ticks"')) throw new Error('The full dial has no .ticks group to turn');
// PT Live Design colours (owner's slide, 4 Nov): black and white with deep teal #006A80, bold wide capitals.
const TEAL_DEEP = '#007F7B';   // brand --teal-deep (Pedro, 27 Nov: PT Live's own #006A80 is no longer used)
const CHAKRA = 'file://' + path.join(ROOT, 'brand/fonts/chakra-petch/chakra-petch-700.woff2');
const FACE = `@font-face{font-family:'Chakra Petch';font-weight:700;src:url(${CHAKRA}) format('woff2')}@font-face{font-family:'Chakra Petch';font-weight:300;src:url(${CHAKRA.replace('-700', '-300')}) format('woff2')}`;
const IMGS = {};   // picture file -> width in CSS px (set when they are drawn)
const PT_BLUE = '#45B1D6';
const NAMEIMG = {};   // name -> {file, w}: the name drawn as a small 2x PNG in Chakra Petch (mail clients do not load web fonts)
// Only the P and T (brand/ptlive/pt-live-design-mark.png: the owner's logo with its construction grid taken out).
const logoPath = arg('--ptl-logo') || path.join(ROOT, 'brand/ptlive/pt-live-design-mark.png');
const logoExt = path.extname(logoPath).slice(1).toLowerCase(), logoMime = logoExt === 'svg' ? 'image/svg+xml' : 'image/' + (logoExt === 'jpg' ? 'jpeg' : logoExt);
// Owner, 4 Nov: Vault-It leads; the PT mark small in the bottom right with "Published by PT Live Design" at 6 pt (8 px).
const b64img = (f, m) => `data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
const tagline = `<div class="tg"><div>Get out of the <span style="color:#FF4D63">red</span></div><div>and into your <span style="color:#F5DC4A">home.</span></div></div>`;
const ALT = 'Vault-It. Get out of the red and into your home.';
const FOOTERS = {   // 'founder' has no image any more: its signature is live text and small pictures (Pedro, 27 Nov)
  'vault-it-founder': { kind: 'single', w: 360, h: 44, right: tagline, alt: ALT }, 'vault-it': { kind: 'single', w: 360, h: 44, right: tagline, alt: ALT } };
const FRAME_JS = `<script>
// cubic-bezier(.2,.8,.2,1), the brand book's transition on the tick ring
const bez = (x1, y1, x2, y2) => { const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => { let t = x; for (let i = 0; i < 8; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; } let lo = 0, hi = 1;
    for (let i = 0; i < 30 && Math.abs(X(t) - x) > 1e-6; i++) { if (X(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } return Y(t); }; };
const ease = bez(.2, .8, .2, 1);
window.setFrame = (t) => { document.getElementById('ticks').style.transition = 'none'; document.getElementById('ticks').style.transform = 'rotate(' + (60 * ease(t)) + 'deg)'; };
</script>`;

const frameHtml = (f) => frameSingle(f);

const frameSingle = (f) => `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@800&display=block" rel="stylesheet">
<style>${FACE}
html,body{margin:0;width:${f.w}px;height:${f.h}px;background:#080D14;overflow:hidden}
#s{width:${f.w}px;height:${f.h}px;display:flex;align-items:center;justify-content:flex-start;gap:14px;padding-left:22px;box-sizing:border-box}
.vi{display:flex;align-items:center;gap:8px}.ic{width:30px;height:30px}.ic svg{width:100%;height:100%;display:block}
.wm{font-family:'Syne';font-weight:800;font-size:21px;letter-spacing:-.02em;color:#E8E8E8;display:inline-flex;align-items:baseline;white-space:nowrap}
.wm b{font-weight:inherit;color:#44C0B9}.wm .dot{display:inline-block;width:.3em;height:.17em;background:#44C0B9;border-radius:2px;margin:0 .07em;transform:translateY(-.06em)}
.div{width:1px;height:26px;background:#15302F}
.tg{font-family:'Chakra Petch';font-weight:700;font-size:12px;line-height:1.2;white-space:nowrap;color:#E8E8E8}</style>
<div id="s"><div class="vi"><span class="ic">${icon}</span><span class="wm">Vault<i class="dot"></i><b>It</b></span></div><div class="div"></div>${f.right}</div>
${FRAME_JS}`;

// ---------- e-mail pieces (same shell and inline styles as docs/marketing/build_emails.js) ----------
const F_D = "'Chakra Petch','Helvetica Neue',Arial,sans-serif", F_B = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif", F_M = "'Share Tech Mono',Menlo,Consolas,'Courier New',monospace";
const EYEBROW = `margin:0 0 8px;font-family:${F_M};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#44C0B9`;
const H1 = `margin:0 0 14px;font-family:${F_D};font-size:22px;font-weight:700;line-height:1.25;color:#E8E8E8`;
const P = 'margin:0 0 16px;font-size:15px;line-height:1.6;color:#9AA0A6';
const SMALL = 'margin:0 0 6px;font-size:12px;line-height:1.6;color:#9AA0A6';
const BTN = `display:inline-block;background:#E8C56A;color:#1A1400;text-decoration:none;font-family:${F_D};font-weight:700;font-size:13px;letter-spacing:.14em;text-transform:uppercase;padding:15px 24px;border-radius:12px`;
const A = 'color:#44C0B9;text-decoration:none';
const nw = (t) => `<span style="white-space:nowrap">${t}</span>`;
const link = (h, t) => `<a href="${h}" style="${A}">${t}</a>`;
const links = (items) => `<p style="margin:0;font-family:${F_M};font-size:12px;letter-spacing:.04em;line-height:1.7">` +
  items.map(([h, t], i) => nw(link(h, t) + (i < items.length - 1 ? '<span style="color:#2D8882"> &middot;</span>' : ''))).join(' ') + '</p>';
// Who signs: name line, role line, links. photo: true shows the founder photo.
const PEOPLE = {
  'founder': { photo: true, name: 'Pete Thickett', role: '',
    links: [['https://ptlive.design', 'ptlive.design'], ['https://vault-it.co', 'vault-it.co']] },
  'vault-it-founder': { photo: true, name: 'Pete Thickett', role: `Founder, ${nw('Vault-It')}`,
    links: [['https://vault-it.co', 'vault-it.co'], ['mailto:pete@vault-it.co', 'pete@vault-it.co']] },
  'vault-it': { photo: false, name: 'The Vault-It team', role: 'Questions, feedback and help with the app',
    links: [['https://app.vault-it.co', 'app.vault-it.co'], ['mailto:hello@vault-it.co', 'hello@vault-it.co']] },
};
function signature(who, img) {
  const p = PEOPLE[who];
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0"><tr>
${p.photo ? `<td valign="middle" style="padding:0 12px 0 0"><img src="${img('founder.jpg')}" width="48" height="48" alt="Pete Thickett" style="display:block;border:0;width:48px;height:48px;border-radius:50%;border:2px solid #15302F"></td>` : ''}
<td valign="middle" style="font-family:${F_B}">
<p style="margin:0 0 1px;line-height:0"><img src="${img(NAMEIMG[p.name].file)}" width="${NAMEIMG[p.name].w}" height="24" alt="${p.name}" style="display:block;border:0;height:24px;width:${NAMEIMG[p.name].w}px;font:700 17px/24px Arial,Helvetica,sans-serif;color:#E8E8E8"></p>
${p.role ? `<p style="margin:0 0 3px;font-size:12px;line-height:1.35;color:#9AA0A6">${p.role}</p>` : ''}
${links(p.links)}
</td></tr></table>`;
}
const footer = (who, img) => `<a href="https://vault-it.co" style="text-decoration:none;display:block"><img src="${img(who + '-footer-v2.gif')}" width="${FOOTERS[who].w}" alt="${FOOTERS[who].alt}" style="display:block;border:0;outline:none;width:${FOOTERS[who].w}px;max-width:100%;height:auto;background:#080D14;color:#9AA0A6;font-family:${F_B};font-size:13px"></a>`;
const legal = `<p style="${SMALL}">Vault-It is run by PT Live Design, A57, 11 St Mary&#39;s Street, Lincoln LN5 7EQ.</p>
<p style="${SMALL}">Not regulated by the FCA. Not financial advice.</p>`;
// Signatures: one compact strip, no taller than the footer graphic above it (owner, 4 Nov).
const legalStrip = (img) => `<p style="margin:0 0 2px;font-size:10.5px;line-height:1.45;color:#E8E8E8">${nw('Not regulated by the FCA.')} ${nw('Not financial advice.')}</p><p style="margin:0;font-size:10.5px;line-height:1.45;color:#9AA0A6"><img src="${img('pt-mark.png')}" height="12" alt="" style="border:0;height:12px;width:auto;vertical-align:-2px;margin-right:5px">Vault-It is run by PT Live Design, A57, 11 St Mary&#39;s Street, Lincoln LN5 7EQ.</p>`;
function email(img) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><style>@font-face{font-family:'Chakra Petch';font-weight:700;src:url(${MEDIA_URL}chakra-petch-700.woff2) format('woff2')}</style><title>{{Subject line}}</title></head>
<body style="margin:0;padding:0;background:#080808;color:#E8E8E8;font-family:${F_B}">
<!-- Founder template. Replace every {{...}}. For a one-to-one e-mail delete the unsubscribe line; for a list send keep it and give it your provider's unsubscribe link. -->
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#080808">{{Preview text, about 90 characters}}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#080808;padding:36px 16px"><tr><td align="center">
<table role="presentation" width="${W}" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #15302F;border-radius:18px;max-width:${W}px;width:100%;overflow:hidden">
<tr><td style="height:3px;line-height:3px;font-size:0;background:#44C0B9;background-image:linear-gradient(90deg,#44C0B9,${TEAL_DEEP})">&nbsp;</td></tr>
<tr><td style="padding:30px 32px 6px">
<p style="${EYEBROW}">From the founder</p>
<h1 style="${H1}">{{Headline}}</h1>
<p style="${P}">Hi {{first name}},</p>
<p style="${P}">{{Your message. One idea and one ask works best.}}</p>
<p style="${P}">{{Second paragraph, if you need it.}}</p>
<!-- Optional button: delete this row if the e-mail has no call to action -->
<p style="margin:8px 0 24px"><a href="{{https://app.vault-it.co}}" style="${BTN}">{{Open Vault-It}}</a></p>
<p style="${P};margin-bottom:18px">Thanks,</p>
${founderBlock(img)}
</td></tr>
<tr><td style="padding:18px 32px 26px;border-top:1px solid #15302F">
<p style="${SMALL}"><span style="color:#E8E8E8">Get out of the red and into your home.</span></p>
${legal}
<p style="${SMALL}">{{Unsubscribe line for list sends: You are getting this because you joined the Vault-It beta. <a href="{{unsubscribe_url}}" style="${A}">Unsubscribe</a>.}}</p>
</td></tr></table></td></tr></table></body></html>`;
}
const SIG_FILES = { 'founder': 'founder-signature.html', 'vault-it-founder': 'vault-it-founder-signature.html', 'vault-it': 'hello-signature.html' };
const SIG_FOR = { 'founder': 'ptlived@gmail.com and pete@ptlive.design', 'vault-it-founder': 'pete@vault-it.co', 'vault-it': 'hello@vault-it.co' };

// ---------- founder signature in the layout of the owner's LinkedIn banner (Pedro's grid, 27 Nov) ----------
// One text column (x116 in a 560 card): photo | name picture, then two blocks side by side (PT Live Design | Vault-It) split by one divider.
// Inline styles and inline-block only (Gmail strips <style> and media queries): on a narrow phone the Vault-It block simply wraps under PT Live Design.
const LABEL = `font-family:${F_M};font-size:10.5px;letter-spacing:.04em;line-height:12px;text-transform:uppercase;color:#44C0B9;white-space:nowrap`;
const TAG = `font-family:${F_B};font-size:11.5px;line-height:16px;color:#E8E8E8;white-space:nowrap`;
const pic = (img, f, w, h, alt, extra = '') => `<img src="${img(f)}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;width:${w}px;height:${h}px;${extra}">`;
function founderBlock(img) {
  // One scale: 8 px steps; name 22, titles 24/26, tagline 12/18, labels 10.5, credit 10.5. Pictures are 32 high. One rule colour (#1F4A47).
  const I = IMGS, GAP = 8, RULE = '#1F4A47';
  const unlock = `<span style="color:#E8C56A">Unlock</span> your financial <span style="color:#44C0B9">freedom</span>.`;
  const block = (label, file, alt, href, tag, extra) => `<div style="display:inline-block;vertical-align:top;box-sizing:border-box;min-width:232px;width:50%;border-top:1px solid ${RULE};padding-top:${GAP * 2}px;margin-top:${GAP * 2}px;${extra}"><div style="line-height:0">${pic(img, label.file, I[label.file], 14, label.alt)}</div><a href="${href}" style="display:block;margin:${GAP + 2}px 0 ${GAP - 2}px;text-decoration:none;line-height:0">${pic(img, file, I[file], 32, alt)}</a><div style="${TAG};font-size:12px;line-height:18px">${tag}</div></div>`;
  const credit = `<div style="border-top:1px solid ${RULE};margin-top:${GAP * 2}px;padding-top:12px;font-family:${F_B};font-size:10.5px;line-height:12px;color:#9AA0A6;white-space:nowrap"><img src="${img('pt-mark.png')}" width="22" height="12" alt="" style="border:0;width:22px;height:12px;vertical-align:-2px;margin-right:6px">Published by PT Live Design</div>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0"><tr>
<td valign="middle" style="padding:0 16px 0 0"><img src="${img('founder.jpg')}" width="56" height="56" alt="Pete Thickett" style="display:block;border:1px solid ${RULE};border-radius:50%;width:56px;height:56px"></td>
<td valign="middle" style="line-height:0">${pic(img, 'name-pete.png', I['name-pete.png'], 32, 'Pete Thickett', 'color:#E8E8E8;font:300 22px/32px Arial,Helvetica,sans-serif')}</td></tr></table>
<div style="font-size:0">${block({ file: 'label-founder-of.png', alt: 'Founder of' }, 'wordmark-vault-it.png', 'Vault-It', 'https://vault-it.co', unlock, `padding-right:${GAP * 3}px`)}${block({ file: 'label-creative-director.png', alt: 'Founder and Creative Director' }, 'title-pt-live-design.png', 'PT Live Design', 'https://ptlive.design', 'Brand, interactive and 3D design.', '')}</div>
${credit}`;
}
function founderCardHtml(img) {
  return `<table id="sig" role="presentation" width="${W}" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #1F4A47;border-radius:14px;max-width:${W}px;width:100%;overflow:hidden;-webkit-text-size-adjust:100%">
<tr><td style="padding:24px 24px 18px">${founderBlock(img)}</td></tr>
</table>`;
}

function signatureOnly(who, img) {
  if (who === 'founder') return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Signature for ${SIG_FOR[who]}</title></head>
<body style="margin:0;padding:16px;background:#080808;font-family:${F_B}">
<!-- Signature for ${SIG_FOR[who]}. Open in a browser, select the whole card, copy, paste into the mail client's signature box. -->
${founderCardHtml(img)}</body></html>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Signature for ${SIG_FOR[who]}</title></head>
<body style="margin:0;padding:16px;background:#080808;font-family:${F_B}">
<!-- Signature for ${SIG_FOR[who]}. Open in a browser, select the whole card, copy, paste into the mail client's signature box. -->
<table id="sig" role="presentation" width="${W}" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #15302F;border-radius:14px;max-width:${W}px;width:100%;overflow:hidden">
<tr><td style="padding:14px 22px 10px">${signature(who, img)}</td></tr>
<tr><td style="padding:0">${footer(who, img)}</td></tr>
<tr><td style="padding:6px 22px 7px;border-top:1px solid #15302F">${legalStrip(img)}</td></tr>
</table></body></html>`;
}

// ---------- Chromium over the DevTools protocol (no Playwright module needed) ----------
async function browser() {
  const port = 9400 + Math.floor(Math.random() * 400), ud = fs.mkdtempSync(path.join(os.tmpdir(), 'founder-email-'));
  const ch = cp.spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + ud, '--no-first-run', '--hide-scrollbars', ...(process.env.NO_SANDBOX ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 60 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x => x.type === 'page'); } catch {} if (!page) await new Promise(r => setTimeout(r, 250)); }
  if (!page) throw new Error('Chromium did not start: ' + CHROME);
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); const p = d.id && pend.get(d.id); if (p) { pend.delete(d.id); d.error ? p.j(new Error(d.error.message)) : p.r(d.result); } };
  const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  const open = async (file, w, h) => {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: SCALE, mobile: w < 600 });
    await send('Page.navigate', { url: 'file:///' + file.replace(/\\/g, '/') });
    for (let i = 0; i < 80; i++) { if (await evaluate("document.readyState==='complete'")) break; await new Promise(r => setTimeout(r, 100)); }
    await evaluate('document.fonts.ready.then(()=>true)');
  };
  const shot = async (w, h) => Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: true })).data, 'base64');
  return { send, evaluate, open, shot, close: () => { ws.close(); ch.kill(); try { fs.rmSync(ud, { recursive: true, force: true }); } catch {} } };
}

(async () => {
  const b = await browser(), shots = process.argv.includes('--shots'), sd = path.join(ROOT, 'shots/founder-email');
  if (shots) fs.mkdirSync(sd, { recursive: true });
  fs.mkdirSync(MEDIA, { recursive: true });
  try {
    for (const [who, f] of Object.entries(FOOTERS)) {
      const tmp = path.join(os.tmpdir(), `footer-${who}.html`); fs.writeFileSync(tmp, frameHtml(f));
      await b.open(tmp, f.w, f.h);
      const fonts = await b.evaluate(`(async()=>{const f=["800 34px Syne","700 12px 'Chakra Petch'"];await Promise.all(f.map(x=>document.fonts.load(x)));return f.map(x=>document.fonts.check(x))})()`);
      if (fonts.includes(false)) throw new Error('A font did not load (Syne, Chakra Petch): ' + fonts);
      const frames = [];
      for (let i = 0; i <= N; i++) { await b.evaluate(`setFrame(${i / N})`); frames.push(await b.shot(f.w, f.h)); }
      fs.writeFileSync(path.join(MEDIA, `${who}-footer-v2.png`), frames[0]);
      if (shots) fs.writeFileSync(path.join(sd, `${who}-footer-mid.png`), frames[Math.round(N * .55)]);
      const delay = frames.map((_, i) => i === 0 ? HOLD_MS : i === N ? 100 : FRAME_MS);   // ms; frame 0 is the long still
      const out = path.join(MEDIA, `${who}-footer-v2.gif`);
      await sharp(frames, { join: { animated: true } }).gif({ delay, loop: 3, colours: 128, effort: 8, dither: 0, interFrameMaxError: 2 }).toFile(out);
      console.log(`${who}-footer-v2.gif`, Math.round(fs.statSync(out).size / 1024) + ' KB');
    }
    // small transparent 2x pictures: the names, the PT Live Design title, the Vault-It wordmark (mail clients do not load web fonts)
    await b.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const PICS = [['name-pete.png', "300 22px/32px 'Chakra Petch'", 'Pete Thickett'], ['name-vault-it-team.png', "700 18px/32px 'Chakra Petch'", 'The Vault-It team'],
      ['title-pt-live-design.png', "700 24px/32px 'Chakra Petch'", `PT Live <b style="font-weight:inherit;color:${PT_BLUE}">Design</b>`],
      ['label-founder-of.png', "300 8px/14px 'Chakra Petch'", 'FOUNDER OF', 14], ['label-creative-director.png', "300 8px/14px 'Chakra Petch'", 'FOUNDER &amp; CREATIVE DIRECTOR', 14],
      ['wordmark-vault-it.png', "800 26px/32px 'Syne'", `Vault<i style="display:inline-block;width:.3em;height:.17em;background:#44C0B9;border-radius:2px;margin:0 .07em;transform:translateY(-.06em)"></i><b style="font-weight:inherit;color:#44C0B9">It</b>`]];
    for (const [file, font, inner, ch = 32] of PICS) {
      const tmp = path.join(os.tmpdir(), file + '.html');
      fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Syne:wght@800&display=block" rel="stylesheet"><style>${FACE}html,body{margin:0;background:transparent}#n{display:inline-block;font:${font};color:${file.startsWith('label') ? '#44C0B9' : '#E8E8E8'};letter-spacing:${file.startsWith('label') ? '.1em' : 'normal'};white-space:nowrap;padding:0 2px 0 0}</style><div id="n">${inner}</div>`);
      await b.open(tmp, 400, 40); await b.evaluate("Promise.all([document.fonts.load(\"700 18px 'Chakra Petch'\"),document.fonts.load(\"300 21px 'Chakra Petch'\"),document.fonts.load(\"300 8px 'Chakra Petch'\"),document.fonts.load(\"800 26px Syne\")]).then(()=>true)");
      const w = Math.ceil(await b.evaluate("document.getElementById('n').getBoundingClientRect().width"));
      fs.writeFileSync(path.join(MEDIA, file), await b.shot(w, ch)); IMGS[file] = w;
    }
    await b.send('Emulation.setDefaultBackgroundColorOverride', {});
    NAMEIMG['Pete Thickett'] = { file: 'name-pete.png', w: IMGS['name-pete.png'] }; NAMEIMG['The Vault-It team'] = { file: 'name-vault-it-team.png', w: IMGS['name-vault-it-team.png'] };
    await sharp(path.join(MEDIA, 'founder.jpg')).extract({ left: 26, top: 0, width: 188, height: 240 }).resize(160, 204).jpeg({ quality: 88 }).toFile(path.join(MEDIA, 'founder-portrait.jpg'));
    await sharp(path.join(ROOT, 'brand/ptlive/pt-live-design-mark.png')).resize({ height: 44 }).png().toFile(path.join(MEDIA, 'pt-mark.png'));
    const hosted = (f) => MEDIA_URL + f, local = (f) => '../email-media/public/' + f;
    fs.writeFileSync(path.join(OUT, 'founder-email.html'), email(hosted));
    fs.writeFileSync(path.join(OUT, 'founder-email-preview.html'), email(local));
    for (const [who, file] of Object.entries(SIG_FILES)) {
      fs.writeFileSync(path.join(OUT, file), signatureOnly(who, hosted));
      fs.mkdirSync(path.join(MEDIA, 'sig'), { recursive: true });                  // also at media.vault-it.co/sig/, to copy from in any browser
      fs.writeFileSync(path.join(MEDIA, 'sig', file), signatureOnly(who, hosted));
      if (shots) {
        const tmp = path.join(OUT, '_preview.html'); fs.writeFileSync(tmp, signatureOnly(who, local));
        for (const w of [390, 1100]) {
          await b.open(tmp, w, 400); const h = await b.evaluate('document.documentElement.scrollHeight');
          await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
          fs.writeFileSync(path.join(sd, `${file.replace('.html', '')}-${w}.png`), await b.shot(w, h));
        }
        fs.rmSync(tmp);
      }
    }
    console.log('founder-email.html, founder-email-preview.html,', Object.values(SIG_FILES).join(', '));
    if (shots) console.log('shots in shots/founder-email/');
  } finally { b.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
