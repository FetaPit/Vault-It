import segno, io, re, base64
URL="https://vault-it.co/trial"
q=segno.make(URL,error='h',micro=False,boost_error=False)
M=[list(r) for r in q.matrix]; n=len(M)
TEAL='#44C0B9'; GOLD='#E8C56A'
def inner(x,y): return any(ox+2<=x<=ox+4 and oy+2<=y<=oy+4 for ox,oy in ((0,0),(n-7,0),(0,n-7)))
def eye(x,y): return (x<7 and y<7) or (x>=n-7 and y<7) or (x<7 and y>=n-7)
c0=(n-11)//2   # clear 11x11 centre for the logo disc
rects=[]
for y in range(n):
    for x in range(n):
        if not M[y][x]: continue
        if c0<=x<c0+11 and c0<=y<c0+11: continue
        col=TEAL if inner(x,y) or not eye(x,y) else GOLD
        rects.append(f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="{col}"/>')
mark=open('card/mark.svg').read().replace('class="ticks" style="','style="')

def _hx(h): return [int(h[i:i+2],16) for i in (1,3,5)]
def _flat(m):
    tag=m.group(0); o=float(re.search(r'opacity="([^"]*)"',tag).group(1))
    col=re.search(r'(?:fill|stroke)="(#[0-9A-Fa-f]{6})"',tag).group(1)
    under='#44C0B9' if (col.upper() in ('#00181A','#9BEAE3')) else '#04141A'
    c=''.join('%02X'%round(a*o+b*(1-o)) for a,b in zip(_hx(col),_hx(under)))
    tag=tag.replace(col,'#'+c,1)
    return re.sub(r'\s*opacity="[^"]*"','',tag)
mark=re.sub(r'<[a-z]+ [^>]*opacity="[^"]*"[^>]*>',_flat,mark)
d=11*0.94; ox=n/2-d/2; oy=n/2-d/2
inner_mark=mark.replace('<svg ',f'<svg x="{ox:.3f}" y="{oy:.3f}" width="{d:.3f}" height="{d:.3f}" ',1)
qr=f'<svg viewBox="0 0 {n} {n}" style="width:100%;height:100%;display:block" shape-rendering="geometricPrecision" xmlns="http://www.w3.org/2000/svg">'+''.join(rects)+inner_mark+'</svg>'
def font(f,fam,w): return "@font-face{font-family:'%s';font-weight:%s;src:url(data:font/ttf;base64,%s)}"%(fam,w,base64.b64encode(open('card/fonts/'+f,'rb').read()).decode())
fonts=font('f1.ttf','DM Sans',400)+font('f3.ttf','DM Sans',700)+font('f4.ttf','Share Tech Mono',400)+font('f5.ttf','Syne',800)+font('chakra700.ttf','Chakra Petch',700)
house=base64.b64encode(open('bg-front.png','rb').read()).decode()
bgb=base64.b64encode(open('bg-back.png','rb').read()).decode()
bricks=''.join('<i></i>' for _ in range(7))
html=f"""<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>Vault·It trial card</title>
<style>{fonts}
@page{{size:91.6mm 60mm;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:91.6mm;background:#080808}}
:root{{--bg:#080808;--text:#E8E8E8;--muted:#9AA0A6;--teal:#44C0B9;--teal-deep:#007F7B;--gold:#E8C56A;--red:#E05C5C}}
.pg{{width:91.6mm;height:60mm;position:relative;overflow:hidden;page-break-after:always;background:#080808;color:var(--text);font-family:'DM Sans',sans-serif}}
.pg:last-child{{page-break-after:auto}}
.scan{{display:none}}
.safe{{position:absolute;left:6mm;right:6mm;top:6mm;bottom:6mm}}
.wm{{font-family:'Syne';font-weight:800;letter-spacing:-.02em;white-space:nowrap;display:inline-flex;align-items:baseline;color:var(--text)}}
.wm b{{font-weight:800;color:var(--teal)}}
.wm .dot{{display:inline-block;width:.3em;height:.17em;background:var(--teal);border-radius:.3mm;margin:0 .07em;transform:translateY(-.06em)}}
.mono{{font-family:'Share Tech Mono',monospace}}
.hd{{font-family:'Chakra Petch',sans-serif;font-weight:700}}
.bricks{{position:absolute;left:0;right:0;bottom:0;display:flex;gap:.6mm}}
.bricks i{{flex:1;height:1.7mm;background:var(--teal-deep);border-radius:.4mm;opacity:.9}}
.bricks i:nth-child(6){{background:var(--gold)}}
.bricks i:nth-child(7){{opacity:.25;background:var(--teal)}}
/* FRONT */
.house{{position:absolute;left:0;top:0;width:100%;height:100%}}
.f .mk{{position:absolute;left:0;top:0;width:12mm;height:12mm}}
.f .wm{{position:absolute;left:14.2mm;top:1.5mm;font-size:16.8pt;line-height:1}}
.f .tag{{position:absolute;left:14.2mm;top:8.3mm;font-size:4.9pt;letter-spacing:.075em;text-transform:uppercase;color:var(--muted);white-space:nowrap}}
.f h1{{position:absolute;left:0;top:17mm;width:43mm;font-size:11pt;line-height:1.2;letter-spacing:.005em}}
.f h1 .t{{color:var(--teal)}} .f h1 .r{{color:var(--red)}} .f h1 .g{{color:var(--gold)}}
.f .sub{{position:absolute;left:0;top:28.4mm;font-size:6.2pt;color:var(--muted)}}
.f .url{{position:absolute;left:0;bottom:4.6mm;font-size:6.4pt;color:var(--teal);letter-spacing:.06em}}
.f .badge{{position:absolute;left:0;bottom:9.2mm;border:.25mm solid var(--gold);color:var(--gold);border-radius:99mm;padding:.8mm 2.4mm;font-size:6pt;letter-spacing:.1em;text-transform:uppercase}}
/* BACK */
.b .qr{{position:absolute;right:0;top:1mm;width:29mm;height:29mm}}
.b .scan2{{position:absolute;right:0;top:31.2mm;width:29mm;text-align:center;font-size:5.4pt;letter-spacing:.12em;text-transform:uppercase;color:var(--teal)}}
.b .l{{position:absolute;left:0;top:0;width:46mm}}
.b .k{{font-size:5.3pt;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:1.2mm}}
.b h2{{font-size:14pt;line-height:1.1;letter-spacing:.005em}}
.b h2 em{{font-style:normal;color:var(--teal)}}
.b .nc{{font-size:6.3pt;color:var(--text);margin-top:2mm;line-height:1.3}}
.b ol{{list-style:none;margin-top:2mm;font-size:6pt;line-height:1.35;color:var(--muted)}}
.b ol li b{{font-family:'Share Tech Mono';font-weight:400;color:var(--teal);margin-right:1.2mm}}
.b .plans{{position:absolute;left:0;right:0;bottom:5.2mm;display:flex;gap:2mm}}
.b .plan{{flex:1;border:.22mm solid #15302F;background:#0A1A1C;border-radius:1.6mm;padding:1.1mm 2mm;display:flex;justify-content:space-between;align-items:baseline}}
.b .plan span{{font-size:6pt;font-weight:700}}
.b .plan em{{font-style:normal;font-family:'Share Tech Mono';font-size:7pt;color:var(--gold)}}
.b .plan small{{font-size:5pt;color:var(--muted);margin-left:.5mm}}
.b .fca{{position:absolute;left:0;bottom:1.4mm;font-size:4.6pt;color:#6f777c;letter-spacing:.02em}}
</style>
<body>
<section class="pg f"><div class="scan"></div>
 <img class="house" alt="" src="data:image/png;base64,{house}">
 <div class="safe">
 <div class="mk">{mark}</div>
 <div class="wm">Vault<span class="dot"></span><b>It</b></div>
 <div class="tag mono">Finance you can see and build</div>
 <h1 class="hd"><span class="t">Get out</span> of the <span class="r">red</span> and <span class="t">into</span> your <span class="g">home.</span></h1>
 <div class="sub">Every pound saved builds your future.</div>
 <div class="badge mono">30 days free</div>
 <div class="url mono">vault-it.co/trial</div>
</div></section>
<section class="pg b"><img class="house" alt="" src="data:image/png;base64,{bgb}"><div class="safe">
 <div class="l">
  <div class="k mono">Trial pass</div>
  <h2 class="hd">Redeem your<br><em>30 days free.</em></h2>
  <div class="nc">No card details. Not now, not to start.</div>
  <ol><li><b>01</b>Scan the code</li><li><b>02</b>Sign up with your email</li><li><b>03</b>Start building</li></ol>
 </div>
 <div class="qr">{qr}</div>
 <div class="scan2 mono">Scan to redeem</div>
 <div class="plans">
  <div class="plan"><span>Vault</span><em>£3.99<small>/mo</small></em></div>
  <div class="plan"><span>Pioneer Pro</span><em>£5.99<small>/mo</small></em></div>
 </div>
 <div class="fca">After 30 days, keep going as a discounted member. Not regulated by the FCA. Not financial advice.</div>
</div></section>
</body></html>"""
open('card/card.html','w').write(html)
