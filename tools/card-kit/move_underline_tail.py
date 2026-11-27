# Moves the strokes of the underline that run on past the letters out of the letters layer and into the underline layer, and extends the underline path (Chris card, round 35).
# Per-client: change the tail polyline T and the dot position. Inputs /tmp/sigpath/enc.json (from trace_helpers) and the two layer PNGs.
import json,math,numpy as np
from PIL import Image
enc=json.load(open('enc.json'))
def parse(s):
    out=[]
    for q in s.split(';'):
        a=q.split(',');out.append((float(a[0]),float(a[1]),1 if len(a)==2 else 0))
    return out
PL=parse(enc['L']);PU=parse(enc['U'])
T=[(1061,257),(1066,256.5),(1081,260),(1100,267),(1117,277),(1135,292),(1150,309),(1156,316)]
def segdist(p,a,b):
    ax,ay=a;bx,by=b;dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy
    t=0 if L==0 else max(0,min(1,((p[0]-ax)*dx+(p[1]-ay)*dy)/L))
    return math.hypot(p[0]-ax-t*dx,p[1]-ay-t*dy),(dx,dy)
def near(p):
    best=(1e9,None)
    for i in range(len(T)-1):
        d,v=segdist(p,T[i],T[i+1])
        if d<best[0]:best=(d,v)
    return best
rem=[]
for i in range(1,len(PL)):
    if not PL[i][2]:continue
    a,b=PL[i-1],PL[i]
    da,v=near(a);db,_=near(b)
    if da<4 and db<4:
        sx,sy=b[0]-a[0],b[1]-a[1]
        if math.hypot(sx,sy)==0:rem.append(i);continue
        ang=abs(math.degrees(math.atan2(sx*v[1]-sy*v[0],sx*v[0]+sy*v[1])))
        if ang<40:rem.append(i)
print('removed',len(rem),[ (PL[i][0],PL[i][1]) for i in rem][:60])
# dot points
dot=[i for i,p in enumerate(PL) if math.hypot(p[0]-1160,p[1]-331)<6]
print('dot idx',dot)
json.dump({'rem':rem,'dot':dot},open('rem.json','w'))
remset=set(rem)|set(dot)
PL2=[];gap=False
for i,p in enumerate(PL):
    if i in remset:gap=True;continue
    PL2.append((p[0],p[1],0 if (gap and PL2) else p[2]));gap=False
# collapse consecutive pen-up points: keep only last of a run
out=[]
for j,p in enumerate(PL2):
    if j+1<len(PL2) and not p[2] and not PL2[j+1][2] and j>0:continue
    out.append(p)
PL2=out
# new underline: original + tail resampled + hop to the dot
tail=[]
for i in range(1,len(T)-1):
    a,b=T[i],T[i+1];n=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])//3))
    for k in range(1,n+1):tail.append((a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,1))
PU2=list(PU)+[(round(x,1),round(y,1),1) for x,y,_ in tail]+[(1160,331,0),(1161,331,1)]
print(len(PL),'->',len(PL2),len(PU),'->',len(PU2))
# images
Lim=Image.open('/home/user/Vault-It/site/chrisbowser/logo-letters.png').convert('RGBA');Uim=Image.open('/home/user/Vault-It/site/chrisbowser/logo-underline.png').convert('RGBA')
La=np.array(Lim);Ua=np.array(Uim)
H,W=La.shape[:2]
pts=np.array([(p[0],p[1]) for p in PL2 if not (p[0]<1072 and p[0]>1055 and near((p[0],p[1]))[0]<5)])
PL2=[p for p in PL2 if not (p[0]<1072 and p[0]>1055 and near((p[0],p[1]))[0]<5)]
# distance of each pixel to nearest PL2 point (only pixels with alpha in corridor/dot)
ys,xs=np.nonzero(La[...,3]>0)
moved=0
Tn=np.array(T)
def corr(x,y):
    d,_=near((x,y));return d
for y,x in zip(ys,xs):
    if x<1040:continue
    dd=near((x,y))[0]
    isdot=math.hypot(x-1160,y-331)<9
    if dd<5 or isdot:
        dl=np.min(np.hypot(pts[:,0]-x,pts[:,1]-y))
        if isdot or dl>3.6:
            Ua[y,x]=np.maximum(Ua[y,x],La[y,x]);La[y,x]=0;moved+=1
print('moved px',moved)
Image.fromarray(La).save('letters_new.png');Image.fromarray(Ua).save('under_new.png')
def enc(P):return ';'.join(f"{p[0]:g},{p[1]:g}"+('' if p[2] else ',0') for p in P)
json.dump({'L':enc(PL2),'U':enc(PU2)},open('enc2.json','w'))
# preview
a=La[...,3];b=Ua[...,3];img=np.zeros((H,W,3),np.uint8);img[...,0]=np.maximum(a,b);img[...,1]=a;img[...,2]=a
Image.fromarray(img).crop((880,170,1200,406)).resize((960,708),Image.LANCZOS).save('/tmp/zoomLU2.png')
