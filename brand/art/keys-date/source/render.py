"""Vault-It keyring, photographed: Cycles stills with real geometry. Units are mm (1 BU = 10 mm).
usage: venv/bin/python render.py <night|day> <hero|single> <size> <samples> <out.png>"""
import bpy, bmesh, math, sys, os
from math import sin, cos, pi, radians, asin, atan2, hypot
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFilter

MODE, WHAT, SIZE, SAMPLES, OUT = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), os.path.abspath(sys.argv[5])
HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.1
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
NIGHT = MODE == 'night'

def link(o):
    scene.collection.objects.link(o); return o

# ------------------------------------------------------------------ 2D shapes
def bez(p0, p1, p2, p3, n=14):
    return [tuple((1-t)**3*p0[k] + 3*(1-t)**2*t*p1[k] + 3*(1-t)*t*t*p2[k] + t**3*p3[k] for k in (0, 1))
            for t in (i/n for i in range(1, n+1))]
def arc(cx, cy, r, a0, a1, n=24):
    return [(cx + r*cos(radians(a0+(a1-a0)*i/n)), cy + r*sin(radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def rrect(cx, cy, w, h, r, n=8):
    x0, x1, y0, y1 = cx-w/2, cx+w/2, cy-h/2, cy+h/2
    return (arc(x1-r, y0+r, r, -90, 0, n) + arc(x1-r, y1-r, r, 0, 90, n) + arc(x0+r, y1-r, r, 90, 180, n) + arc(x0+r, y0+r, r, 180, 270, n))
def dedupe(P):
    out = []
    for p in P:
        if not out or hypot(p[0]-out[-1][0], p[1]-out[-1][1]) > .06: out.append(p)
    if hypot(out[0][0]-out[-1][0], out[0][1]-out[-1][1]) <= .06: out.pop()
    return out

def extrude(name, contours, thick, bevel, mat, res=4):
    """Filled outline (with holes) as a plate with rounded edges, centred on z=0. Points are local (x, y) mm."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = (thick/2 - bevel) * S; cu.bevel_depth = bevel * S; cu.bevel_resolution = res; cu.offset = -bevel * S
    for P in contours:
        P = dedupe(P)
        sp = cu.splines.new('POLY'); sp.points.add(len(P)-1)
        for i, (x, y) in enumerate(P): sp.points[i].co = (x*S, y*S, 0, 1)
        sp.use_cyclic_u = True
    tmp = link(bpy.data.objects.new(name + '_c', cu))
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002*S)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.materials.clear(); me.materials.append(mat)
    smooth(me, 38)
    o = link(bpy.data.objects.new(name, me))
    return o

def smooth(me, angle):
    bm = bmesh.new(); bm.from_mesh(me)
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3.2) < radians(angle)
    bm.to_mesh(me); bm.free()

def mesh(name, verts, faces, mat, angle=40):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x*S, y*S, z*S) for x, y, z in verts], [], faces)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004*S)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.004*S)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.materials.append(mat); smooth(me, angle)
    return link(bpy.data.objects.new(name, me))

def sweep(name, path, section, mat, closed=False):
    """path: list of (point, side, up) frames; section: list of (s, u)."""
    V, F = [], []
    n, m = len(path), len(section)
    for p, side, up in path:
        for s, u in section: V.append(tuple(p + side*s + up*u))
    for i in range(n if closed else n-1):
        j = (i+1) % n
        for k in range(m):
            l = (k+1) % m
            F.append((i*m+k, i*m+l, j*m+l, j*m+k))
    if not closed:
        F.append(tuple(range(m))); F.append(tuple(range((n-1)*m, n*m))[::-1])
    return mesh(name, V, F, mat, 50)

def round_section(w, h, n=20, p=1.0):
    out = []
    for i in range(n):
        a = 2*pi*i/n; c, s = cos(a), sin(a)
        out.append((w/2*math.copysign(abs(c)**p, c), h/2*math.copysign(abs(s)**p, s)))
    return out

# ------------------------------------------------------------------ surface detail maps
def stamp_map(name, bbox, draw_fn, ppm=40):
    x0, y0, x1, y1 = bbox
    W, H = int((x1-x0)*ppm), int((y1-y0)*ppm)
    im = Image.new('L', (W, H), 255)
    d = ImageDraw.Draw(im)
    P = lambda x, y: ((x-x0)*ppm, (y1-y)*ppm)
    draw_fn(d, P, ppm)
    im = im.filter(ImageFilter.GaussianBlur(ppm*.07))
    path = os.path.join(HERE, f'{name}.png'); im.save(path)
    img = bpy.data.images.load(path); img.colorspace_settings.name = 'Non-Color'
    return img, bbox

def metal(name, color, rough, grain=.0, grain_axis='y', stamp=None, tarnish=.12, crown=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    bsdf = N['Principled BSDF']
    bsdf.inputs['Metallic'].default_value = 1
    tc = N.new('ShaderNodeTexCoord')
    def noise(scale, detail, stretch=(1, 1, 1)):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        L.new(mp.outputs['Vector'], n.inputs['Vector']); return n.outputs['Fac']
    def rng(src, lo, hi, a=.3, b=.7):
        r = N.new('ShaderNodeMapRange')
        r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = b
        r.inputs['To Min'].default_value = lo; r.inputs['To Max'].default_value = hi
        L.new(src, r.inputs['Value']); return r.outputs['Result']
    def math_(op, a, b):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    stretch = (1, .035, 1) if grain_axis == 'y' else (.035, 1, 1)
    brush = noise(95, 2, stretch)                       # fine brushed grain
    patch = noise(1.7, 4)                               # handling marks, uneven polish
    rgh = math_('ADD', rng(patch, rough*.82, rough*1.25), rng(brush, -grain*.9, grain*.9))
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*color, 1)
    mix.inputs['B'].default_value = (color[0]*.55, color[1]*.48, color[2]*.38, 1)
    fac = rng(noise(3.5, 8), 0, tarnish, .48, .72)
    height = math_('MULTIPLY', brush, grain*.16)
    height = math_('ADD', height, math_('MULTIPLY', patch, .012))
    bump = N.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = .1; bump.inputs['Strength'].default_value = .5
    if stamp:
        img, (x0, y0, x1, y1) = stamp
        mp = N.new('ShaderNodeMapping'); mp.vector_type = 'POINT'
        mp.inputs['Scale'].default_value = (1/((x1-x0)*S), 1/((y1-y0)*S), 1)
        mp.inputs['Location'].default_value = (-x0/(x1-x0), -y0/(y1-y0), 0)
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        tx = N.new('ShaderNodeTexImage'); tx.image = img; tx.extension = 'EXTEND'; tx.interpolation = 'Cubic'
        L.new(mp.outputs['Vector'], tx.inputs['Vector'])
        h = tx.outputs['Color']
        cut = math_('SUBTRACT', 1.0, h)
        height = math_('ADD', height, math_('MULTIPLY', h, 1.5))
        fac = math_('ADD', fac, math_('MULTIPLY', cut, 2.4 if WHAT == 'single' else .75))
        rgh = math_('ADD', rgh, math_('MULTIPLY', cut, .2))
    if crown:
        cy_, ax_, by_, amp = crown
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
        qx = math_('DIVIDE', sep.outputs['X'], ax_*S); qy = math_('DIVIDE', math_('SUBTRACT', sep.outputs['Y'], cy_*S), by_*S)
        q = math_('ADD', math_('MULTIPLY', qx, qx), math_('MULTIPLY', qy, qy))
        height = math_('SUBTRACT', height, math_('MULTIPLY', q, amp))
    L.new(height, bump.inputs['Height'])
    L.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    L.new(fac, mix.inputs['Factor'])
    L.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    L.new(rgh, bsdf.inputs['Roughness'])
    return m

def enamel(name, color, rough=.1):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = .6
    b.inputs['Coat Roughness'].default_value = .05
    b.inputs['IOR'].default_value = 1.5
    return m

BRASS = (.79, .525, .165)
NICKEL = (.64, .625, .595)
STEEL = (.56, .56, .555)

# ------------------------------------------------------------------ keys
def V_mark(d, P, ppm, cx, cy, k, turn=0, fill=40):
    pts = [(-60, 47), (-31, 47), (0, -2), (31, 47), (60, 47), (0, -47)]      # the logo mark, y up
    c, s_ = cos(turn), sin(turn)
    d.polygon([P(cx + (x*c - y*s_)*k, cy + (x*s_ + y*c)*k) for x, y in pts], fill=fill)

def brass_bow_stamp(d, P, ppm):
    w = max(1, int(.34*ppm))
    for r, v in ((7.6, 70), (6.9, 255)):
        d.ellipse([P(-r, -12.6+r), P(r, -12.6-r)], outline=v if v < 255 else 200, width=w)
    V_mark(d, P, ppm, 0, -12.6, .098 if WHAT == 'single' else .082, radians(-40) if WHAT == 'single' else 0, 0 if WHAT == 'single' else 40)

def nickel_bow_stamp(d, P, ppm):
    bh, g = 2.55, .62
    for row, spans in enumerate((((-7.6, -2.9), (-2.3, 4.6)), ((-7.6, -5.4), (-4.8, 1.8), (2.4, 7.6)), ((-7.6, -.9), (-.3, 7.6)), ((-4.8, 1.8), (2.4, 4.8)))):
        y = -8.0 - row*(bh+g)
        for x0, x1 in spans:
            d.rounded_rectangle([P(x0, y), P(x1, y-bh)], radius=.22*ppm, fill=85)

def blade(name, mat, top, cuts_edge, grooves, t=2.3, start=19.5, end=54):
    """Heightfield key blade: milled wards on both faces and a cut bitting on one edge. top(v) -> (umin, umax)."""
    U0, U1 = -4.6, 4.6
    breaks = sorted(set([U0, U1] + [u for g in grooves for u in (g[0], g[0]+.45, g[1]-.45, g[1])]))
    vs = sorted(set([start + (end-start)*i/150 for i in range(151)] + [p[0] for p in cuts_edge]))
    def zt(u, face):
        for a, b, depth, fc in grooves:
            if fc == face and a < u < b: return t/2 - depth*min(1, (u-a)/.45, (b-u)/.45)
        return t/2
    def interp(v):
        C = cuts_edge
        if v <= C[0][0]: return C[0][1]
        for (a, ua), (b, ub) in zip(C, C[1:]):
            if v <= b: return ua + (ub-ua)*(v-a)/(b-a or 1)
        return C[-1][1]
    V, F, rows = [], [], []
    n = len(breaks)
    for v in vs:
        lo, hi = top(v)[0], interp(v)
        e = .28
        us = [min(max(u, lo+e), hi-e) for u in breaks]
        sec = [(lo, 0)] + [(u, zt(u, 1) - (0 if i not in (0, n-1) else 0)) for i, u in enumerate(us)] + [(hi, 0)] + \
              [(u, -zt(u, -1)) for u in reversed(us)]
        rows.append(len(V))
        V += [(u, -v, z) for u, z in sec]
    m = len(V)//len(vs)
    for i in range(len(vs)-1):
        for k in range(m):
            l = (k+1) % m
            F.append((rows[i]+k, rows[i]+l, rows[i+1]+l, rows[i+1]+k))
    F.append(tuple(range(rows[0], rows[0]+m))); F.append(tuple(range(rows[-1], rows[-1]+m))[::-1])
    return mesh(name, V, F, mat, 30)

def make_key(kind):
    brass = kind == 'brass'
    col = BRASS if brass else NICKEL
    st = stamp_map(f'stamp_{kind}', (-14, -27, 14, 7), brass_bow_stamp if brass else nickel_bow_stamp)
    face = metal(f'{kind}_bow', col, .21 if brass else .19, grain=.05, stamp=st, tarnish=.14 if brass else .05, crown=(-9, 15, 18, 3.2))
    plain = metal(f'{kind}_blade', col, .2 if brass else .18, grain=.09, tarnish=.14 if brass else .05)
    hole = arc(0, 0, 4.1, 0, 360, 56)[:-1]
    if brass:      # classic round-shouldered cylinder-lock bow
        half = [(0, 6.4)] + bez((0, 6.4), (4.6, 6.4), (7.2, 4.2), (8.8, 1.6)) + bez((8.8, 1.6), (12.6, -3.4), (13.2, -8), (13.0, -12.6)) \
             + bez((13.0, -12.6), (12.7, -18.6), (9.4, -20.6), (6.2, -21.4)) + bez((6.2, -21.4), (5.2, -21.8), (5.4, -22.4), (5.4, -23.4))
        outline = half + [(-x, y) for x, y in half[::-1]]
    else:          # squared, chamfer-cornered bow
        half = [(0, 6.2), (5.8, 6.2)] + bez((5.8, 6.2), (7.6, 6.2), (8.6, 5.4), (9.8, 4.0), 6) + [(11.6, 1.6)] \
             + bez((11.6, 1.6), (12.4, .5), (12.4, -.4), (12.4, -2), 6) + [(12.4, -17)] \
             + bez((12.4, -17), (12.4, -19.4), (10.6, -21), (8, -21), 8) + bez((8, -21), (6, -21), (5.4, -22), (5.4, -23.4), 6)
        outline = half + [(-x, y) for x, y in half[::-1]]
    parts = [extrude(f'{kind}_bowm', [outline, hole], 2.7, .72, face)]
    # pressed rim round the eye
    path = []
    for i in range(72):
        a = 2*pi*i/72; side = Vector((cos(a), sin(a), 0))
        path.append((Vector((side.x*5.3, side.y*5.3, 1.3)), side, Vector((0, 0, 1))))
    parts.append(sweep(f'{kind}_eye', path, round_section(1.15, .75, 14), plain, closed=True))
    # shoulder stop
    parts.append(extrude(f'{kind}_stop', [rrect(0, -24.2, 12.2, 3.0, .7)], 2.9, .55, plain))
    top = lambda v: (-4.3, 4.3) if v < 49.5 else (-4.3 + max(0, v-49.5)*.8, 4.3)
    if brass:
        cuts = [(19.5, 4.3), (28.2, 4.3), (29.7, 2.0), (30.8, 2.0), (32.3, 3.7), (33.0, 3.7), (34.9, .9), (36.0, .9),
                (38.0, 3.0), (38.4, 3.0), (39.6, 1.8), (40.7, 1.8), (42.8, 4.0), (43.4, 4.0), (45.0, 1.5), (46.1, 1.5), (48.2, 3.9), (49.4, 4.1), (54, -.4)]
        grooves = [(-3.0, -.9, .62, 1), (.3, 1.3, .42, 1), (-2.0, .6, .6, -1)]
    else:
        cuts = [(19.5, 4.3), (28.4, 4.3), (29.2, 3.0), (30.4, 3.0), (32.2, .8), (33.3, .8), (35.4, 3.5), (36.2, 3.5), (37.2, 2.3),
                (38.3, 2.3), (40.4, 4.0), (41.2, 4.0), (43.0, 1.4), (44.1, 1.4), (46.0, 3.4), (47.2, 2.6), (48.6, 3.8), (54, -.4)]
        grooves = [(-2.7, -1.2, .5, 1), (-.2, 1.9, .65, 1), (-1.4, 1.0, .6, -1)]
    parts.append(blade(f'{kind}_bl', plain, top, cuts, grooves))
    return parts

def pose(parts, hole_xy, z_hole, alpha, z_tip=1.2, reach=54):
    """alpha: degrees from screen-down, positive to the right. The far end rests lower than the eye."""
    phi = asin(max(-1, min(1, (z_hole - z_tip)/reach)))
    e = bpy.data.objects.new('grp', None); link(e)
    e.location = (hole_xy[0]*S, hole_xy[1]*S, z_hole*S)
    e.rotation_euler = (phi, 0, radians(alpha))
    for p in parts: p.parent = e
    return e

# ------------------------------------------------------------------ ring
R = 15.0
def ring_xy(th, r=R): return (r*sin(radians(th)), -r*cos(radians(th)))

def ring_height(keys):
    """keys: list of (theta, z, sign). sign=+1: ring crosses over on the left of the eye, under on the right."""
    cp = []
    for th, z, s in keys:
        cp += [(th-17, z + s*2.65), (th+17, z - s*2.65)]
    def h(th):
        th = (th - cp[0][0]) % 360 + cp[0][0]
        pts = cp + [(cp[0][0]+360, cp[0][1])]
        for (a, za), (b, zb) in zip(pts, pts[1:]):
            if a <= th <= b:
                k = .5 - .5*cos(pi*(th-a)/(b-a))
                return za + (zb-za)*k
        return pts[0][1]
    return h

def split_ring(h, mat, end=148):
    path = []
    total = 720 - 4
    N = 760
    def p(t):
        th = end + t
        k = max(0, min(1, (t - 335)/50)); k = k*k*(3-2*k)          # crossover from lower coil to upper
        r = R - .22 + .44*k
        x, y = ring_xy(th, r)
        return Vector((x, y, h(th) - .66 + 1.32*k))
    for i in range(N+1):
        t = total*i/N
        tan = (p(t+.6) - p(t-.6)).normalized()
        side = Vector((0, 0, 1)).cross(tan).normalized()
        up = tan.cross(side).normalized()
        path.append((p(t), side, up))
    return sweep('ring', path, round_section(2.6, 1.35, 24, .72), mat)

# ------------------------------------------------------------------ chain
def oval(name, centre, axis, L, W, wire, mat, upright):
    a = Vector((axis[0], axis[1], 0)).normalized()
    b = Vector((0, 0, 1)) if upright else Vector((-a.y, a.x, 0))
    nrm = a.cross(b).normalized()
    c = Vector(centre)
    straight = L - W
    pts = [(straight + W*cos(t), W*sin(t)) for t in (radians(-90 + 180*i/24) for i in range(25))]
    pts += [(-straight + W*cos(t), W*sin(t)) for t in (radians(90 + 180*i/24) for i in range(25))]
    if straight <= .01: pts = [(W*cos(2*pi*i/48), W*sin(2*pi*i/48)) for i in range(48)]
    path = []
    n = len(pts)
    for i, (u, v) in enumerate(pts):
        pu, pv = pts[(i+1) % n]; qu, qv = pts[i-1]
        tan = (a*(pu-qu) + b*(pv-qv)).normalized()
        side = nrm.cross(tan).normalized()
        path.append((c + a*u + b*v, side, nrm))
    return sweep(name, path, round_section(wire, wire, 18), mat, closed=True)

# ------------------------------------------------------------------ house fob
def house_fob(brass, brass_plain):
    """Local: eyelet at origin, house hangs toward -y."""
    dark = enamel('enamel', (.0022, .0125, .0130), .09)
    brick = enamel('brick', (.0040, .0230, .0240), .16)
    teal = enamel('teal', (.018, .27, .25), .16)
    outline = ([(0, -3.4), (6.4, -8.4), (6.4, -6.0), (10.6, -6.0), (10.6, -11.9), (16.4, -16.6), (15.6, -18.2), (12.7, -18.0)]
               + arc(9.9, -33.2, 2.8, 0, -90, 10) + arc(-9.9, -33.2, 2.8, -90, -180, 10)
               + [(-12.7, -18.0), (-15.6, -18.2), (-16.4, -16.6)])
    P = [Vector((x, y, 0)) for x, y in dedupe(outline)]        # clockwise
    n = len(P); path = []
    for i in range(n):
        d0 = (P[i] - P[i-1]).normalized(); d1 = (P[(i+1) % n] - P[i]).normalized()
        n0 = Vector((d0.y, -d0.x, 0)); n1 = Vector((d1.y, -d1.x, 0))      # into the house
        m = (n0 + n1).normalized(); k = min(1/max(.3, m.dot(n0)), 1.9)
        path.append((P[i] + m*(.7*k), m*k, Vector((0, 0, 1))))
    parts = [sweep('rim', path, round_section(1.5, 5.3, 32, .55), brass, closed=True)]
    field = ([(0, -4.6), (8.0, -10.7), (14.6, -16.6), (12.0, -17.2)] + arc(9.3, -32.9, 2.7, 0, -90, 10)
             + arc(-9.3, -32.9, 2.7, -90, -180, 10) + [(-12.0, -17.2), (-14.6, -16.6), (-8.0, -10.7)])
    back = extrude('field', [field], 4.4, .9, dark, 6); back.location.z = -.05*S; parts.append(back)
    parts.append(extrude('chimney', [[(6.9, -10.0), (6.9, -6.5), (10.1, -6.5), (10.1, -13.2), (8.2, -11.7)]], 5.0, .45, brass, 5))
    bh, bw, g = 1.75, 4.1, .38
    for row in range(7):
        y = -33.6 + row*(bh+g)
        x = -10.2 - (0 if row % 2 == 0 else (bw+g)/2)
        col = 0
        while x < 10.2:
            a, b = max(x, -10.2), min(x+bw, 10.2)
            x += bw+g; col += 1
            if b - a < 1.0: continue
            o = extrude(f'b{row}_{col}', [rrect((a+b)/2, y+bh/2, b-a, bh, .22, 3)], .9, .3, brick, 3)
            o.location.z = 2.12*S
            parts.append(o)
    line = [(-10.6, -18.3), (0, -10.3), (10.6, -18.3), (10.6, -17.45), (0, -9.45), (-10.6, -17.45)]
    o = extrude('tealline', [line], 1.0, .18, teal); o.location.z = 1.95*S; parts.append(o)
    parts.append(oval('eyelet', (0, 0, 0), (0, 1), 3.5, 3.5, 1.7, brass_plain, False))
    return parts

# ------------------------------------------------------------------ scene
def studio():
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
    nt = w.node_tree; N = nt.nodes; L = nt.links
    bg = N['Background']
    tc = N.new('ShaderNodeTexCoord')
    def lobe(dirn, lo, hi, color, strength):
        dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
        dot.inputs[1].default_value = Vector(dirn).normalized()
        L.new(tc.outputs['Generated'], dot.inputs[0])
        r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
        r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi
        L.new(dot.outputs['Value'], r.inputs['Value'])
        m = N.new('ShaderNodeVectorMath'); m.operation = 'SCALE'
        m.inputs[0].default_value = [c*strength for c in color]
        L.new(r.outputs['Result'], m.inputs['Scale'])
        return m.outputs['Vector']
    base = (.028, .027, .026) if NIGHT else (.17, .163, .155)
    acc = None
    lobes = [
        ((-.55, .5, .65), .72, .97, (1, .93, .80), 1.7 if NIGHT else 2.0),    # broad softbox, upper left
        ((.95, .12, .28), .80, .93, (.92, .95, 1.0), 3.4 if NIGHT else 2.6),   # strip, right
        ((-.9, -.35, .25), .86, .97, (1, .86, .62), 1.8 if NIGHT else 1.2),     # warm kicker, lower left
        ((.15, .95, .30), .80, .95, (1, .96, .9), 1.6 if NIGHT else 1.2),      # back strip
        ((.1, -.25, .96), .80, 1.0, (1, .97, .92), .30 if NIGHT else .55),     # soft fill from the camera side
    ]
    for d, lo, hi, c, s in lobes:
        v = lobe(d, lo, hi, c, s)
        if acc is None:
            add = N.new('ShaderNodeVectorMath'); add.inputs[0].default_value = base; L.new(v, add.inputs[1])
        else:
            add = N.new('ShaderNodeVectorMath'); L.new(acc, add.inputs[0]); L.new(v, add.inputs[1])
        acc = add.outputs['Vector']
    L.new(acc, bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    def area(loc, size, power, color):
        l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = color
        o = link(bpy.data.objects.new('a', l)); o.location = loc
        o.rotation_euler = Vector((-loc[0], -loc[1], -loc[2])).to_track_quat('-Z', 'Y').to_euler()
        o.visible_camera = False
        return o
    area((-9, 7, 13), 7, 1100 if NIGHT else 1500, (1, .93, .82))
    area((12, -3, 6), 2.5, 260 if NIGHT else 220, (.88, .93, 1.0))

def build():
    brass_face = metal('fob_brass', BRASS, .2, grain=.06)
    steel = metal('steel', STEEL, .17, grain=.035, tarnish=.08)
    brass_plain = metal('brass_plain', BRASS, .19, grain=.05)
    if WHAT == 'single':
        # one key on a small ring: built to survive 48 px
        k = make_key('brass')
        pose(k, (0, 0), 2.0, 0, z_tip=1.2)
        return
    keys = [('chain', -66, 3.9, -1), ('gold', -5, 6.6, 1), ('silver', 56, 4.0, -1)]
    h = ring_height([(t, z, s) for _, t, z, s in keys])
    split_ring(h, steel)
    pose(make_key('nickel'), ring_xy(56), 4.0, 37)
    pose(make_key('brass'), ring_xy(-5), 6.6, -4)
    # chain: flat, upright, flat, upright, into the fob's eyelet
    hx, hy = ring_xy(-66)
    a = radians(-37)
    d = (sin(a), -cos(a))
    at = lambda v, z: (hx + d[0]*v, hy + d[1]*v, z)
    for i, (v, z, up) in enumerate(((2.4, 3.9, False), (10.3, 4.0, True), (18.2, 3.8, False), (26.1, 3.9, True))):
        oval(f'link{i}', at(v, z), d, 5.1, 3.25, 1.85, steel, up)
    fob = house_fob(brass_face, brass_plain)
    e = bpy.data.objects.new('fob', None); link(e)
    e.location = Vector(at(32.6, 2.9))*S
    e.rotation_euler = (0, 0, a)
    for o in fob:
        o.parent = e

studio()
build()
bpy.context.view_layer.update()

# shadow catcher
floor = mesh('floor', [(-600, -600, -.15), (600, -600, -.15), (600, 600, -.15), (-600, 600, -.15)], [(0, 1, 2, 3)], enamel('floor', (.5, .5, .5), 1))
floor.is_shadow_catcher = True

# camera: a long lens, tipped a little so the edges show, framed to the geometry
tilt = radians(17)
cam = bpy.data.cameras.new('cam'); cam.lens = 110; cam.sensor_width = 36
co = link(bpy.data.objects.new('cam', cam)); scene.camera = co
roll = radians(-40) if WHAT == 'single' else 0
rot = (Matrix.Rotation(tilt, 3, 'X') @ Matrix.Rotation(roll, 3, 'Z'))
pts = []
for o in scene.collection.objects:
    if o.type == 'MESH' and o.name != 'floor':
        for v in o.data.vertices: pts.append(o.matrix_world @ v.co)
inv = rot.inverted()
local = [inv @ p for p in pts]
half = 18/110
margin = .87 if WHAT == 'hero' else .84
# solve for the camera position in camera space
def fit(axis):
    hi = max(p[axis] + half*margin*p.z for p in local)
    lo = min(p[axis] - half*margin*p.z for p in local)
    return (hi+lo)/2, (hi-lo)/(2*half*margin)
cx, zx = fit(0); cy, zy = fit(1)
cz = max(zx, zy)
co.location = rot @ Vector((cx, cy, cz))
co.rotation_euler = rot.to_euler()
cam.dof.use_dof = WHAT == 'hero'
focus = Vector((0, -1.6 if WHAT == 'hero' else -1.4, .45))
cam.dof.focus_distance = (co.location - focus).dot(rot @ Vector((0, 0, 1)))
cam.dof.aperture_fstop = .16 if WHAT == 'hero' else .5

r = scene.render
r.engine = 'CYCLES'; r.resolution_x = r.resolution_y = SIZE; r.film_transparent = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
c = scene.cycles
c.device = 'CPU'; c.samples = SAMPLES; c.use_adaptive_sampling = True; c.adaptive_threshold = .012
c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 8
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .25 if NIGHT else .3
r.filepath = OUT
bpy.ops.render.render(write_still=True)
im = Image.open(OUT).convert('RGBA')
A = im.getchannel('A').point(lambda a: 0 if a <= 9 else min(255, round((a-9)*255/246)))
from PIL import ImageChops
W = im.width; f = int(W*.05)
ramp = bytes(min(255, round(255*min(x, W-1-x)/f)) for x in range(W))
gx = Image.frombytes('L', (W, 1), ramp).resize((W, W), Image.NEAREST)
A = ImageChops.multiply(A, ImageChops.multiply(gx, gx.transpose(Image.ROTATE_90)))
im.putalpha(A); im.save(OUT, optimize=True)
print('painted bbox', im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(), 'of', im.size)
