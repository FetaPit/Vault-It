// Three layout options for where the owner's name and photo go on the WhatsApp card (owner, 27 Nov 2026). Stills only; the video follows once one is chosen.
//   A  name left, photo right, on one top row
//   B  tall portrait on the left, everything else in one column beside it
//   C  the two companies first, the name and photo as a sign-off at the bottom
// Run: node docs/marketing/founder-email/build_whatsapp_options.js   -> ../email-media/public/whatsapp-option-a.png, -b.png, -c.png, -options.png (the three side by side)
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright'); const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '../../..'), MEDIA = path.resolve(__dirname, '../email-media/public');
const b64 = (f, m) => `data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
const icon = fs.readFileSync(path.join(ROOT, 'brand/vault-it-logo-mark-full.svg'), 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
const c3 = b64(path.join(ROOT, 'brand/fonts/chakra-petch/chakra-petch-300.woff2'), 'font/woff2'), c7 = b64(path.join(ROOT, 'brand/fonts/chakra-petch/chakra-petch-700.woff2'), 'font/woff2');
const photo = b64(path.join(MEDIA, 'founder.jpg'), 'image/jpeg'), mark = b64(path.join(ROOT, 'brand/ptlive/pt-live-design-mark.png'), 'image/png');
const GRAD = 'linear-gradient(180deg,rgba(0,0,0,.94) 0%,rgba(0,0,0,.7) 30%,rgba(0,0,0,.28) 60%,rgba(0,0,0,0) 85%)';
const base = (W, H, extra, body) => `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Syne:wght@800&family=DM+Sans:wght@400&display=block" rel="stylesheet">
<style>@font-face{font-family:'Chakra Petch';font-weight:700;src:url(${c7}) format('woff2')}@font-face{font-family:'Chakra Petch';font-weight:300;src:url(${c3}) format('woff2')}
html,body{margin:0;width:${W}px;height:${H}px;background:#080D14;overflow:hidden}#c{position:relative;width:${W}px;height:${H}px;color:#E8E8E8}
#g{position:absolute;inset:0;background-image:linear-gradient(#15302F66 1px,transparent 1px),linear-gradient(90deg,#15302F66 1px,transparent 1px);background-size:32px 32px;-webkit-mask-image:linear-gradient(90deg,#000 55%,transparent 100%)}
#bar{position:absolute;left:0;top:0;width:100%;height:4px;background:linear-gradient(90deg,#44C0B9,#007F7B)}
.a{position:absolute}.nm{font-family:'Chakra Petch';font-weight:300;line-height:1;white-space:nowrap}
.lb{font-family:'Chakra Petch';font-weight:300;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:#44C0B9;line-height:22px;white-space:nowrap}
.tt{font-family:'Chakra Petch';font-weight:700;font-size:36px;line-height:40px;margin:10px 0 6px;white-space:nowrap}.tt b{font-weight:inherit;color:#45B1D6}
.wm{font-family:Syne;font-weight:800;font-size:42px;letter-spacing:-.02em;display:inline-flex;align-items:baseline;line-height:40px;margin:10px 0 6px;white-space:nowrap}
.wm b{font-weight:inherit;color:#44C0B9}.wm .dot{display:inline-block;width:.3em;height:.17em;background:#44C0B9;border-radius:3px;margin:0 .07em;transform:translateY(-.06em)}
.sb{font-family:'DM Sans';font-size:20px;line-height:28px;color:#E8E8E8;white-space:nowrap}.cr{margin-top:8px;font-family:'DM Sans';font-size:16px;line-height:20px;color:#9AA0A6;white-space:nowrap}
.hr{position:absolute;height:1px;background:#1F4A47}.ph{position:absolute;overflow:hidden;border:2px solid #1F4A47;box-sizing:border-box}.ph img{width:100%;height:100%;object-fit:cover;display:block}.ph::after{content:'';position:absolute;inset:0;background:${GRAD}}
.dial svg{width:100%;height:100%;display:block}${extra}</style><div id="c"><div id="g"></div><div id="bar"></div>${body}</div>`;
const vault = (x, tx, y, size) => `<span class="a dial" style="left:${x}px;top:${y + 16}px;width:${size}px;height:${size}px">${icon}</span><div class="a" style="left:${tx}px;top:${y}px"><div class="lb">Founder of</div><div class="wm">Vault<i class="dot"></i><b>It</b></div><div class="sb"><span style="color:#E8C56A">Unlock</span> your financial <span style="color:#44C0B9">freedom</span>.</div><div class="cr">Published by PT Live Design</div></div>`;
const ptb = (x, tx, y, size) => `<img class="a" src="${mark}" style="left:${x}px;top:${y + 30}px;width:${size}px"><div class="a" style="left:${tx}px;top:${y}px"><div class="lb">Founder &amp; Creative Director</div><div class="tt">PT Live <b>Design</b></div><div class="sb">Brand, interactive and 3D design.</div></div>`;
const OPTIONS = {
  a: { W: 640, H: 474, body: `<div class="a nm" style="left:40px;top:62px;font-size:38px">Pete Thickett</div><div class="ph" style="left:512px;top:28px;width:88px;height:88px;border-radius:50%"><img src="${photo}"></div>
<div class="hr" style="left:40px;top:132px;width:560px"></div>${vault(40, 152, 156, 88)}<div class="hr" style="left:40px;top:312px;width:560px"></div>${ptb(40, 152, 336, 88)}` },
  b: { W: 640, H: 428, body: `<div class="ph" style="left:40px;top:28px;width:128px;height:252px;border-radius:20px"><img src="${photo}"></div>
<div class="a nm" style="left:200px;top:46px;font-size:34px">Pete Thickett</div><div class="hr" style="left:200px;top:108px;width:400px"></div>${vault(200, 276, 124, 60)}<div class="hr" style="left:200px;top:274px;width:400px"></div>${ptb(200, 276, 290, 60)}` },
  c: { W: 640, H: 446, body: `${vault(40, 152, 28, 88)}<div class="hr" style="left:40px;top:184px;width:560px"></div>${ptb(40, 152, 208, 88)}<div class="hr" style="left:40px;top:340px;width:560px"></div>
<div class="ph" style="left:40px;top:358px;width:56px;height:56px;border-radius:50%"><img src="${photo}"></div><div class="a nm" style="left:152px;top:372px;font-size:28px">Pete Thickett</div>` },
};
(async () => {
  const br = await chromium.launch({ args: process.env.NO_SANDBOX ? ['--no-sandbox'] : [] }), shots = [];
  for (const [k, o] of Object.entries(OPTIONS)) {
    const pg = await br.newPage({ viewport: { width: o.W, height: o.H }, deviceScaleFactor: 2 }), f = path.join(os.tmpdir(), `wa-opt-${k}.html`);
    fs.writeFileSync(f, base(o.W, o.H, '', o.body)); await pg.goto('file://' + f);
    await pg.evaluate("Promise.all([document.fonts.load('300 30px Chakra Petch'),document.fonts.load('700 30px Chakra Petch'),document.fonts.load('800 40px Syne'),document.fonts.load('400 20px DM Sans')]).then(()=>true)");
    const out = path.join(MEDIA, `whatsapp-option-${k}.png`); await pg.screenshot({ path: out }); shots.push(out); await pg.close();
  }
  await br.close();
  // the three side by side on one sheet, 30 px apart
  const imgs = await Promise.all(shots.map((f) => sharp(f).resize({ height: 860 }).toBuffer({ resolveWithObject: true })));
  const width = imgs.reduce((a, i) => a + i.info.width + 30, -30);
  let x = 0; const comp = imgs.map((i) => { const c = { input: i.data, left: x, top: 0 }; x += i.info.width + 30; return c; });
  await sharp({ create: { width, height: 860, channels: 4, background: '#000' } }).composite(comp).png().toFile(path.join(MEDIA, 'whatsapp-options.png'));
  console.log('options written');
})().catch((e) => { console.error(e.message); process.exit(1); });
