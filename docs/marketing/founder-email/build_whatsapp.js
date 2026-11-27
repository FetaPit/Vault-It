// WhatsApp version of the founder footer (owner, 27 Nov 2026: "Make a whatsapp version").
// A chat-shaped animated card, 640 x 360 shown (drawn at 2x), 5.8 s, silent, loops: photo, name and role, the Vault-It lockup with the
// brand book's "Turn the dial", the tagline, "Published by PT Live Design" and the FCA line. All left aligned to one edge.
// Output: ../email-media/public/whatsapp-card.mp4 (send this one) and whatsapp-card.gif. Links go in the caption, a video cannot carry them
// (see whatsapp-caption.txt).
// Run (repo root):  node docs/marketing/founder-email/build_whatsapp.js      Needs Playwright's Chromium, ffmpeg, and network once for Google Fonts.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), MEDIA = path.resolve(__dirname, '../email-media/public');
const W = 640, H = 360, FPS = 20, MS = 5800, N = Math.round(MS / 1000 * FPS);
const b64 = (f, m) => `data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
const icon = fs.readFileSync(path.join(ROOT, 'brand/vault-it-logo-mark-full.svg'), 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace('<g class="ticks" style="', '<g class="ticks" id="ticks" style="');
if (!icon.includes('id="ticks"')) throw new Error('The full dial has no .ticks group to turn');
const photo = b64(path.join(MEDIA, 'founder.jpg'), 'image/jpeg'), mark = b64(path.join(ROOT, 'brand/ptlive/pt-live-design-mark.png'), 'image/png');
const html = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@800&family=Lexend:wght@400&family=DM+Sans:wght@400&family=Share+Tech+Mono&display=block" rel="stylesheet">
<style>html,body{margin:0;width:${W}px;height:${H}px;background:#080D14;overflow:hidden}
#c{position:relative;width:${W}px;height:${H}px;box-sizing:border-box;padding:32px 0 0 36px;color:#E8E8E8}
#bar{position:absolute;left:0;top:0;width:100%;height:4px;background:linear-gradient(90deg,#44C0B9,#006A80)}
.row{display:flex;align-items:center;gap:16px}.blk{opacity:0}
.av{width:68px;height:68px;border-radius:50%;border:2px solid #15302F;display:block}
.nm{font-family:Syne;font-weight:800;font-size:25px;line-height:1.15}.rl{font-family:'DM Sans';font-size:14px;color:#9AA0A6;margin-top:2px}
.lk{font-family:'Share Tech Mono';font-size:13px;letter-spacing:.04em;color:#44C0B9;margin-top:4px}
#l2{margin-top:26px}.vi{display:flex;align-items:center;gap:14px}.ic{width:62px;height:62px}.ic svg{width:100%;height:100%;display:block}
.wm{font-family:Syne;font-weight:800;font-size:46px;letter-spacing:-.02em;display:inline-flex;align-items:baseline}
.wm b{font-weight:inherit;color:#44C0B9}.wm .dot{display:inline-block;width:.3em;height:.17em;background:#44C0B9;border-radius:3px;margin:0 .07em;transform:translateY(-.06em)}
#l3{margin-top:16px;font-family:Syne;font-weight:800;font-size:20px;line-height:1.2;letter-spacing:-.01em}#l3 span{color:#44C0B9}
#l4{position:absolute;left:36px;bottom:16px}.cr{display:flex;align-items:center;gap:7px;font-family:Lexend;font-size:11px;color:#9AA0A6}.cr img{height:15px;display:block}
.lg{font-family:'DM Sans';font-size:10.5px;color:#9AA0A6;margin-top:7px}</style>
<div id="c"><div id="bar"></div>
<div id="l1" class="blk row"><img class="av" src="${photo}"><div><div class="nm">Pete Thickett</div><div class="rl">Founder, PT Live Design and Vault-It</div><div class="lk">ptlive.design &middot; vault-it.co</div></div></div>
<div id="l2" class="blk vi"><span class="ic">${icon}</span><span class="wm">Vault<i class="dot"></i><b>It</b></span></div>
<div id="l3" class="blk">Get out of the red<br><span>and into your home.</span></div>
<div id="l4" class="blk"><div class="cr"><img src="${mark}"><span>Published by PT Live Design</span></div><div class="lg">Not regulated by the FCA. Not financial advice.</div></div></div>
<script>
const bez=(x1,y1,x2,y2)=>{const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t,dX=t=>(3*ax*t+2*bx)*t+cx;
 return x=>{let t=x;for(let i=0;i<8;i++){const d=dX(t);if(Math.abs(d)<1e-6)break;t-=(X(t)-x)/d}let lo=0,hi=1;for(let i=0;i<30&&Math.abs(X(t)-x)>1e-6;i++){if(X(t)<x)lo=t;else hi=t;t=(lo+hi)/2}return Y(t)}};
const ease=bez(.2,.8,.2,1),clamp=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>clamp((t-a)/(b-a));
const IN=[['l1',0,500],['l2',450,950],['l3',1700,2300],['l4',2300,2800]];
window.setFrame=(t)=>{const out=1-seg(t,5400,5800);
 for(const [id,a,b] of IN){const p=ease(seg(t,a,b)),e=document.getElementById(id);e.style.opacity=p*out;e.style.transform='translateY('+(10*(1-p))+'px)'}
 const turn=(t0)=>60*ease(seg(t,t0,t0+900));document.getElementById('ticks').style.transition='none';document.getElementById('ticks').style.transform='rotate('+(turn(1000)+turn(3600))+'deg)'};
</script>`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-')), file = path.join(dir, 'card.html'); fs.writeFileSync(file, html);
  const br = await chromium.launch({ args: process.env.NO_SANDBOX ? ['--no-sandbox'] : [] }), pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await pg.goto('file://' + file); await pg.evaluate('document.fonts.ready.then(()=>true)');
  const ok = await pg.evaluate(`(async()=>{const f=["800 40px Syne","400 11px Lexend","400 14px 'DM Sans'","13px 'Share Tech Mono'"];await Promise.all(f.map(x=>document.fonts.load(x)));return f.map(x=>document.fonts.check(x))})()`);
  if (ok.includes(false)) throw new Error('A font did not load: ' + ok);
  for (let i = 0; i < N; i++) { await pg.evaluate(`setFrame(${i * 1000 / FPS})`); await pg.screenshot({ path: path.join(dir, `f${String(i).padStart(3, '0')}.png`) }); }
  await pg.evaluate('setFrame(4500)'); await pg.screenshot({ path: path.join(MEDIA, 'whatsapp-card.png') });   // the finished still
  await br.close();
  const mp4 = path.join(MEDIA, 'whatsapp-card.mp4'), gif = path.join(MEDIA, 'whatsapp-card.gif');
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png'), '-vf', 'scale=1280:720,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'main', '-crf', '20', '-movflags', '+faststart', '-an', mp4]);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png'), '-vf', 'scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', '-loop', '0', gif]);
  for (const f of [mp4, gif]) console.log(path.basename(f), Math.round(fs.statSync(f).size / 1024) + ' KB');
  fs.rmSync(dir, { recursive: true, force: true });
})().catch((e) => { console.error(e.message); process.exit(1); });
