// Three options for the founder e-mail signature in the LinkedIn banner look (owner, 27 Nov 2026): Vault-It and PT Live Design side by side,
// one vertical divider, no horizontal rules, a small "Published by PT Live Design" under Vault-It. The options differ in where the name and photo sit:
//   A  photo and name on a row above the two companies
//   B  three columns like the banner: photo and name | Vault-It | PT Live Design
//   C  name top left, photo top right, the two companies below
// Uses the pictures build.js draws (run that first). Writes ../email-media/public/signature-option-a.png, -b, -c and signature-options.png (stacked).
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright'); const sharp = require('sharp');
const MEDIA = path.resolve(__dirname, '../email-media/public');
const F_B = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif", RULE = '#2D8882';
const im = (f, w, h, alt, extra = '') => `<img src="${f}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;width:${w}px;height:${h}px;${extra}">`;
const photo = (s) => `<img src="founder.jpg" width="${s}" height="${s}" alt="Pete Thickett" style="display:block;border:1px solid #1F4A47;border-radius:50%;width:${s}px;height:${s}px">`;
const name = im('name-pete.png', 134, 32, 'Pete Thickett');
const tag = (t) => `<div style="font-family:${F_B};font-size:12px;line-height:18px;color:#E8E8E8;white-space:nowrap">${t}</div>`;
const credit = `<div style="margin-top:10px;font-family:${F_B};font-size:10px;line-height:12px;color:#9AA0A6;white-space:nowrap"><img src="pt-mark.png" width="18" height="10" alt="" style="border:0;width:18px;height:10px;vertical-align:-1px;margin-right:6px">Published by PT Live Design</div>`;
const vault = `<div style="line-height:0">${im('label-founder-of.png', 57, 14, 'Founder of')}</div><a href="https://vault-it.co" style="display:block;margin:10px 0 6px;line-height:0">${im('wordmark-vault-it.png', 147, 32, 'Vault-It')}</a>${tag('<span style="color:#E8C56A">Unlock</span> your financial <span style="color:#44C0B9">freedom</span>.')}${credit}`;
const pt = `<div style="line-height:0">${im('label-creative-director.png', 141, 14, 'Founder and Creative Director')}</div><a href="https://ptlive.design" style="display:block;margin:10px 0 6px;line-height:0">${im('title-pt-live-design.png', 169, 32, 'PT Live Design')}</a>${tag('Brand, interactive and 3D design.')}`;
const pair = (gap = 24) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0"><tr><td valign="top" style="padding:0 ${gap}px 0 0">${vault}</td><td valign="top" style="padding:0 0 0 ${gap}px;border-left:1px solid ${RULE}">${pt}</td></tr></table>`;
const card = (w, inner) => `<table id="sig" role="presentation" width="${w}" cellpadding="0" cellspacing="0" style="background:#080D14;border:1px solid #1F4A47;border-radius:14px;max-width:${w}px;width:100%"><tr><td style="padding:24px">${inner}</td></tr></table>`;
const OPTIONS = {
  a: card(560, `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px"><tr><td valign="middle" style="padding:0 16px 0 0">${photo(56)}</td><td valign="middle" style="line-height:0">${name}</td></tr></table>${pair()}`),
  b: card(640, `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0"><tr><td valign="top" style="padding:0 28px 0 0">${photo(64)}<div style="margin-top:12px;line-height:0">${name}</div></td><td valign="top">${pair(20)}</td></tr></table>`),
  c: card(560, `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px"><tr><td valign="middle" style="line-height:0">${name}</td><td valign="middle" align="right" style="width:56px">${photo(56)}</td></tr></table>${pair()}`),
};
(async () => {
  const br = await chromium.launch({ args: process.env.NO_SANDBOX ? ['--no-sandbox'] : [] }), outs = [];
  for (const [k, html] of Object.entries(OPTIONS)) {
    const f = path.join(MEDIA, `_opt-${k}.html`); fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:20px;background:#080808">${html}</body>`);
    const pg = await br.newPage({ viewport: { width: 720, height: 400 }, deviceScaleFactor: 2 }); await pg.goto('file://' + f);
    const out = path.join(MEDIA, `signature-option-${k}.png`); await pg.locator('#sig').screenshot({ path: out }); outs.push(out); await pg.close(); fs.rmSync(f);
  }
  await br.close();
  const imgs = await Promise.all(outs.map((f) => sharp(f).toBuffer({ resolveWithObject: true })));
  const width = Math.max(...imgs.map((i) => i.info.width)), height = imgs.reduce((a, i) => a + i.info.height + 40, -40);
  let y = 0; const comp = imgs.map((i) => { const c = { input: i.data, left: 0, top: y }; y += i.info.height + 40; return c; });
  await sharp({ create: { width, height, channels: 4, background: '#000' } }).composite(comp).png().toFile(path.join(MEDIA, 'signature-options.png'));
  console.log('signature options written');
})().catch((e) => { console.error(e.message); process.exit(1); });
