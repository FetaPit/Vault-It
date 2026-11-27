# Signature tracing helpers (skeleton, graph, pen-order traversal, resampling) from the Chris Bowser card (27 Nov 2026). See docs/VIRTUAL_CARD_SOP.md step 5.
# Needs: python3 with numpy, pillow, scikit-image, scipy, networkx. The paths are Chris's; point D at the client's folder.
import numpy as np, json, math, sys
from PIL import Image
from skimage.morphology import skeletonize
from scipy import ndimage as ndi
D='/home/user/Vault-It/site/chrisbowser/'
L=np.array(Image.open(D+'logo-letters.png').convert('RGBA'))[:,:,3]>128
U=np.array(Image.open(D+'logo-underline.png').convert('RGBA'))[:,:,3]>128
N8=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
def skel_graph(mask):
    sk=skeletonize(mask);H,W=sk.shape
    pts=set(zip(*np.where(sk)))
    def nb(p):
        y,x=p;return [(y+dy,x+dx) for dy,dx in N8 if (y+dy,x+dx) in pts]
    deg={p:len(nb(p)) for p in pts}
    nodes={p for p in pts if deg[p]!=2}
    return pts,nb,deg,nodes
def chains(pts,nb,deg,nodes):
    # edges: list of pixel chains between nodes
    edges=[];seen=set()
    for n in nodes:
        for m in nb(n):
            if (n,m) in seen: continue
            chain=[n,m];prev,cur=n,m
            while cur not in nodes:
                nxt=[q for q in nb(cur) if q!=prev]
                if not nxt: break
                prev,cur=cur,nxt[0];chain.append(cur)
                if len(chain)>5000:break
            seen.add((n,m));seen.add((chain[-1],chain[-2]))
            edges.append(chain)
    # remove duplicates (a chain and its reverse)
    uniq={};
    for c in edges:
        k=frozenset([c[0],c[-1]]) , len(c)
        key=(min(c[0],c[-1]),max(c[0],c[-1]),len(c))
        uniq.setdefault(key,c)
    return list(uniq.values())

def prune(pts,nb,min_len=10,keep=()):
    pts=set(pts)
    def nbs(p):
        y,x=p;return [(y+dy,x+dx) for dy,dx in N8 if (y+dy,x+dx) in pts]
    changed=True
    while changed:
        changed=False
        deg={p:len(nbs(p)) for p in pts}
        for e in [p for p in pts if deg[p]==1 and p not in keep]:
            # walk from endpoint to first junction
            chain=[e];prev=None;cur=e
            while True:
                nx=[q for q in nbs(cur) if q!=prev and q not in chain]
                if len(nx)!=1: break
                prev,cur=cur,nx[0];chain.append(cur)
                if len(chain)>min_len: break
            if len(chain)<=min_len and len(nbs(cur))>=3:
                for q in chain[:-1]: pts.discard(q)
                changed=True
    return pts

def build_graph(pts):
    def nbs(p):
        y,x=p;return [(y+dy,x+dx) for dy,dx in N8 if (y+dy,x+dx) in pts]
    deg={p:len(nbs(p)) for p in pts}
    nodes={p for p in pts if deg[p]!=2}
    if not nodes: nodes={next(iter(pts))}
    edges=[];used=set()
    for n in nodes:
        for m in nbs(n):
            if (n,m) in used: continue
            chain=[n,m];prev,cur=n,m
            while cur not in nodes:
                nx=[q for q in nbs(cur) if q!=prev]
                if not nx: break
                prev,cur=cur,nx[0];chain.append(cur)
            used.add((n,m));used.add((chain[-1],chain[-2]))
            edges.append(chain)
    # drop duplicate edges (same endpoints and length)
    seen={};out=[]
    for c in edges:
        k=(min(c[0],c[-1]),max(c[0],c[-1]),len(c))
        if k in seen: continue
        seen[k]=1;out.append(c)
    return nodes,out

def angle(a,b): return math.atan2(b[0]-a[0],b[1]-a[1])
def turn(a1,a2):
    d=abs(a2-a1)%(2*math.pi);return min(d,2*math.pi-d)

def traverse(pts,start,end=None):
    nodes,edges=build_graph(pts)
    adj={}
    for i,c in enumerate(edges):
        adj.setdefault(c[0],[]).append((i,0));adj.setdefault(c[-1],[]).append((i,1))
    visited=set();path=[];pen=[]   # sequence of pixel points with pen flag (True=down)
    cur=start;dirv=None
    def edge_dir_at(i,side,k=6):
        c=edges[i];seq=c if side==0 else c[::-1]
        a=seq[0];b=seq[min(k,len(seq)-1)];return angle(a,b)
    total=len(edges)
    while len(visited)<total:
        cand=[(i,s) for (i,s) in adj.get(cur,[]) if i not in visited]
        if end is not None and len(cand)>1:
            c2=[(i,s) for (i,s) in cand if end not in (edges[i][0],edges[i][-1])]
            if c2: cand=c2
        if not cand:
            # pen up: jump to nearest node that still has an unvisited edge
            best=None
            rem=[i for i in range(total) if i not in visited]
            only_end=end is not None and all(end in (edges[i][0],edges[i][-1]) for i in rem)
            for n,lst in adj.items():
                if any(i not in visited and (only_end or end is None or end not in (edges[i][0],edges[i][-1])) for i,_ in lst):
                    d=(n[0]-cur[0])**2+(n[1]-cur[1])**2
                    if best is None or d<best[0]: best=(d,n)
            nxt=best[1]
            path.append(nxt);pen.append(False);cur=nxt;dirv=None;continue
        if dirv is None: pick=cand[0] if len(cand)==1 else min(cand,key=lambda c:len(edges[c[0]]) if False else 0)
        else: pick=min(cand,key=lambda c:turn(dirv,edge_dir_at(c[0],c[1])))
        i,s=pick;seq=edges[i] if s==0 else edges[i][::-1]
        for p in seq[1:] if path and path[-1]==seq[0] else seq:
            path.append(p);pen.append(True)
        visited.add(i);cur=seq[-1]
        k=min(6,len(seq)-1);dirv=angle(seq[-1-k],seq[-1])
    return path,pen

def resample(path,pen,step=3.0):
    out=[[path[0][1],path[0][0],1 if pen[0] else 0]];acc=0.0
    for a,b,pb in zip(path,path[1:],pen[1:]):
        dy,dx=b[0]-a[0],b[1]-a[1];d=math.hypot(dy,dx);acc+=d
        if acc>=step or not pb or not out[-1][2]==(1 if pb else 0):
            out.append([b[1],b[0],1 if pb else 0]);acc=0
    return out
