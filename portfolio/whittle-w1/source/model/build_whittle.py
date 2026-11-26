#!/usr/bin/env python3
"""Whittle W.1, simplified educational model. Generates GLB files.

IMPORTANT: this model is generated procedurally in code. It is NOT hand-modelled.
It is a reference and a base to rebuild or refine in Blender or 3DS Max. If it appears
in a portfolio it must be labelled as code-generated.

Public facts used (Smithsonian NASM, W.1X): single-stage double-entry centrifugal
compressor, 10 reverse-flow combustion chambers, single-stage axial turbine, overall
161 x 122 x 112 cm. Outer layout follows the NASM CC0 photographs in ../ref/.
Internals and gas routing are schematic and simplified.

Units while building: 1 unit = 100 mm. Exported in metres. Axis along +X, intake at -X.
Usage: python3 build_whittle.py [output_dir]
Writes whittle_w1.glb (high detail) and whittle_w1_lite.glb (for the web viewer).
"""
import json
import math
import os
import struct
import sys

import numpy as np

TAU = 2 * math.pi


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


class Mesh:
    def __init__(self):
        self.P, self.N, self.U, self.I, self.n = [], [], [], [], 0

    def add(self, P, N, U, I):
        P = np.asarray(P, float).reshape(-1, 3)
        N = np.asarray(N, float).reshape(-1, 3)
        U = np.asarray(U, float).reshape(-1, 2)
        I = np.asarray(I, np.int64).reshape(-1, 3)
        if len(P) == 0 or len(I) == 0:
            return
        self.P.append(P); self.N.append(N); self.U.append(U); self.I.append(I + self.n)
        self.n += len(P)

    def add_mesh(self, m):
        if m.n:
            self.add(*m.arrays())

    def arrays(self):
        return (np.concatenate(self.P), np.concatenate(self.N), np.concatenate(self.U), np.concatenate(self.I))

    def tris(self):
        return sum(len(i) for i in self.I)


def fix_winding(P, N, I):
    """Flip triangles whose geometric normal opposes the vertex normals."""
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
    g = np.cross(b - a, c - a)
    vn = N[I[:, 0]] + N[I[:, 1]] + N[I[:, 2]]
    flip = np.einsum("ij,ij->i", g, vn) < 0
    I = I.copy()
    I[flip] = I[flip][:, [0, 2, 1]]
    area = np.linalg.norm(g, axis=1)
    return I[area > 1e-9]


def lathe(profile, seg, smooth_deg=55, closed=False):
    """Surface of revolution about X. profile = [(x, r), ...]. Closed loops are oriented outward."""
    P = np.asarray(profile, float)
    if closed and not np.allclose(P[0], P[-1]):
        P = np.vstack([P, P[0]])
    if closed:
        x, r = P[:, 0], P[:, 1]
        if 0.5 * np.sum(x[:-1] * r[1:] - x[1:] * r[:-1]) > 0:
            P = P[::-1]
    segs = [j for j in range(len(P) - 1) if np.linalg.norm(P[j + 1] - P[j]) > 1e-9]
    nrm = {}
    for j in segs:
        t = P[j + 1] - P[j]
        nrm[j] = unit([-t[1], t[0]])
    cosmax = math.cos(math.radians(smooth_deg))
    th = np.linspace(0, TAU, seg + 1)
    m = Mesh()
    for idx, j in enumerate(segs):
        prev = nrm.get(segs[idx - 1]) if idx > 0 and segs[idx - 1] == j - 1 else (nrm[segs[-1]] if closed and idx == 0 and segs[-1] == len(P) - 2 else None)
        nxt = nrm.get(segs[idx + 1]) if idx + 1 < len(segs) and segs[idx + 1] == j + 1 else (nrm[segs[0]] if closed and idx == len(segs) - 1 and segs[0] == 0 else None)
        nA = unit(prev + nrm[j]) if prev is not None and np.dot(prev, nrm[j]) > cosmax else nrm[j]
        nB = unit(nxt + nrm[j]) if nxt is not None and np.dot(nxt, nrm[j]) > cosmax else nrm[j]
        verts, norms, uvs = [], [], []
        for E, nn, vv in ((P[j], nA, 0.0), (P[j + 1], nB, 1.0)):
            verts.append(np.stack([np.full_like(th, E[0]), E[1] * np.cos(th), E[1] * np.sin(th)], 1))
            norms.append(np.stack([np.full_like(th, nn[0]), nn[1] * np.cos(th), nn[1] * np.sin(th)], 1))
            uvs.append(np.stack([th / TAU, np.full_like(th, vv)], 1))
        k = np.arange(seg)
        a, b = k, k + 1
        c, d = (seg + 1) + k + 1, (seg + 1) + k
        I = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
        Pm, Nm, Um = np.concatenate(verts), np.concatenate(norms), np.concatenate(uvs)
        m.add(Pm, Nm, Um, fix_winding(Pm, Nm, I))
    return m


def shell(center, t, seg, smooth_deg=55):
    """Thin wall of revolution around a centre-line [(x, r)...], thickness t."""
    C = np.asarray(center, float)
    tang = np.gradient(C, axis=0)
    n = unit(np.stack([-tang[:, 1], tang[:, 0]], 1))
    outer = C + n * t / 2
    inner = C - n * t / 2
    loop = np.vstack([outer, inner[::-1], outer[:1]])
    return lathe(loop, seg, smooth_deg, closed=True)


def _orient_rings(R):
    return R


def loft(rings, smooth=True, cap=True):
    """Loft closed rings (S, K, 3) into a mesh. Smooth normals or flat faces."""
    R = np.asarray(rings, float)
    S, K, _ = R.shape
    m = Mesh()
    cen = R.mean(axis=1)
    if smooth:
        P = R.reshape(-1, 3)
        N = np.zeros_like(P)
        tri = []
        for s in range(S - 1):
            for k in range(K):
                a, b = s * K + k, s * K + (k + 1) % K
                c, d = (s + 1) * K + (k + 1) % K, (s + 1) * K + k
                tri += [(a, b, c), (a, c, d)]
        I = np.array(tri)
        g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
        for q in range(3):
            np.add.at(N, I[:, q], g)
        ref = (R - cen[:, None, :]).reshape(-1, 3)
        if np.sum(np.einsum("ij,ij->i", N, ref)) < 0:
            N = -N
        N = unit(N)
        U = np.stack([np.tile(np.arange(K) / K, S), np.repeat(np.arange(S) / max(1, S - 1), K)], 1)
        m.add(P, N, U, fix_winding(P, N, I))
    else:
        for s in range(S - 1):
            for k in range(K):
                q = np.array([R[s, k], R[s, (k + 1) % K], R[s + 1, (k + 1) % K], R[s + 1, k]])
                nn = unit(np.cross(q[1] - q[0], q[2] - q[0]))
                mid = q.mean(0) - (cen[s] + cen[s + 1]) / 2
                if np.dot(nn, mid) < 0:
                    nn = -nn
                m.add(q, np.tile(nn, (4, 1)), [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 1, 2], [0, 2, 3]])
                m.I[-1] = fix_winding(m.P[-1], m.N[-1], m.I[-1] - (m.n - 4))[:, :] + (m.n - 4)
    if cap:
        for s, other in ((0, 1), (S - 1, S - 2)):
            ring = R[s]
            c = ring.mean(0)
            nn = unit(cen[s] - cen[other])
            Pc = np.vstack([c[None], ring])
            tri = [(0, 1 + k, 1 + (k + 1) % K) for k in range(K)]
            Nc = np.tile(nn, (len(Pc), 1))
            I = np.array(tri)
            m.add(Pc, Nc, np.zeros((len(Pc), 2)), fix_winding(Pc, Nc, I))
    return m


def e_r(a):
    return np.array([0, math.cos(a), math.sin(a)])


def e_t(a):
    return np.array([0, -math.sin(a), math.cos(a)])


EX = np.array([1.0, 0, 0])


def airfoil_ring(npts):
    u = np.linspace(0, 1, npts)
    w = (4 * u * (1 - u)) ** 0.7
    up = np.stack([u, w / 2], 1)
    lo = np.stack([u[-2:0:-1], -w[-2:0:-1] / 2], 1)
    return np.vstack([up, lo])


def blade(a, rs, xc, chord, thick, twist, npts=7):
    """Twisted airfoil blade at azimuth a. rs: radii; other args are functions of r."""
    base = airfoil_ring(npts)
    rings = []
    for r in rs:
        c, t, psi = chord(r), thick(r), twist(r)
        d = math.cos(psi) * EX + math.sin(psi) * e_t(a)
        nn = -math.sin(psi) * EX + math.cos(psi) * e_t(a)
        pts = [r * e_r(a) + xc(r) * EX + (u - 0.5) * c * d + w * t * nn for u, w in base]
        rings.append(pts)
    return loft(np.array(rings), smooth=True)


def plate_vane(a, rs, xlo, xhi, thick, phi):
    """Flat vane (impeller or diffuser) spanning x from xlo(r) to xhi(r), swept in azimuth by phi(r)."""
    rings = []
    for r in rs:
        az = a + phi(r)
        er, et = e_r(az), e_t(az)
        t = thick / 2
        x0, x1 = xlo(r), xhi(r)
        rings.append([r * er + x0 * EX - t * et, r * er + x1 * EX - t * et, r * er + x1 * EX + t * et, r * er + x0 * EX + t * et])
    return loft(np.array(rings), smooth=False)


def fillet_path(points, radius, n=8):
    pts = [np.asarray(p, float) for p in points]
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        A, P, B = pts[i - 1], pts[i], pts[i + 1]
        da, db = unit(A - P), unit(B - P)
        ang = math.acos(max(-1, min(1, float(np.dot(da, db)))))
        d = min(radius / max(math.tan(ang / 2), 1e-6), np.linalg.norm(A - P) * 0.45, np.linalg.norm(B - P) * 0.45)
        T1, T2 = P + da * d, P + db * d
        for s in np.linspace(0, 1, n):
            out.append((1 - s) ** 2 * T1 + 2 * s * (1 - s) * P + s ** 2 * T2)
    out.append(pts[-1])
    dense = [out[0]]
    for p in out[1:]:
        if np.linalg.norm(p - dense[-1]) > 1e-6:
            dense.append(p)
    return np.array(dense)


def sweep(path, radius, seg, cap=True):
    path = np.asarray(path, float)
    T = unit(np.gradient(path, axis=0))
    helper = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([0, 1.0, 0])
    Nv = unit(np.cross(T[0], helper))
    rings = []
    for i in range(len(path)):
        if i > 0:
            Nv = unit(Nv - np.dot(Nv, T[i]) * T[i])
        B = np.cross(T[i], Nv)
        ph = np.linspace(0, TAU, seg, endpoint=False)
        rings.append([path[i] + radius * (math.cos(p) * Nv + math.sin(p) * B) for p in ph])
    return loft(np.array(rings), smooth=True, cap=cap)


def place(mesh, rot_x=0.0, shift=(0, 0, 0)):
    P, N, U, I = mesh.arrays()
    c, s = math.cos(rot_x), math.sin(rot_x)
    Rm = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    out = Mesh()
    out.add(P @ Rm.T + np.asarray(shift), N @ Rm.T, U, I)
    return out


def disc_loop(xc, rs, ds, bore):
    """Symmetric disc about x = xc. rs radii (increasing), ds half-thickness at each radius."""
    right = [(xc + d, r) for r, d in zip(rs, ds)]
    left = [(xc - d, r) for r, d in zip(rs[::-1], ds[::-1])]
    return [(xc - ds[0], bore)] + right[:1] + right + left + [(xc - ds[0], bore)]


# ------------------------------------------------------------------ parts
# Layout follows the Smithsonian NASM CC0 photographs of the W.1X (source/ref/):
# a wide flat compressor casing at the front with accessories on its face, ten large
# combustion chambers in a ring behind it with domed rear ends and a burner in each dome,
# swept elbows from the casing rim into the chamber fronts, and the jet pipe leaving
# through the middle of the ring. Internals (impeller, turbine, ducts) are schematic.
CAN_R = 4.3   # radius of the ring of chamber centre-lines
FLOW = [  # x, r, azimuth spread, hot, azimuth offset
    [-7.6, 3.2, 1, 0, 0], [-6.2, 1.6, 1, 0, 0], [-4.93, 1.0, 1, 0, 0], [-4.93, 2.6, 1, 0, 0],
    [-4.93, 4.6, .6, 0, -.45], [-4.1, 4.75, .2, 0, -.45], [-3.3, 4.75, 0, 0, -.45], [-2.4, 4.5, 0, 0, -.1],
    [-1.6, 4.3, 0, 0, 0], [-0.6, 5.25, 0, 0, 0], [6.8, 5.25, 0, 0, 0], [7.5, 4.3, 0, 1, 0], [6.5, 4.3, 0, 1, 0],
    [-0.8, 4.2, 0, 1, 0], [-1.2, 3.5, 0, 1, 0], [-3.3, 3.35, 0, 1, 0], [-3.3, 2.1, 0, 1, 0], [-2.5, 2.1, 0, 1, 0],
    [-1.8, 2.1, 0, 1, 0], [0.0, 1.9, 0, 1, 0], [6.6, 1.5, 0, 1, 0], [9.5, 1.3, 0, 1, 0]]


def pol(x, r, az):
    return (x, r * math.cos(az), r * math.sin(az))


def build_parts(Q):
    def sg(n):
        return max(8, int(round(n * Q)))

    def nq(n, lo):
        return max(lo, int(n * Q ** 0.5))

    parts = []
    up = (0, CAN_R, 0)

    # 01 front cover and accessories
    m = Mesh()
    m.add_mesh(lathe([(-7.3, 0.0), (-7.3, 1.0), (-7.0, 1.35), (-5.9, 1.35), (-5.9, 0.0)], sg(28)))
    m.add_mesh(place(lathe([(-8.0, 0.0), (-8.0, 0.5), (-7.8, 0.58), (-6.2, 0.58), (-6.2, 0.0)], sg(16)), shift=(0, -1.25, 0.95)))
    m.add_mesh(place(lathe([(-7.7, 0.0), (-7.7, 0.42), (-6.2, 0.42), (-6.2, 0.0)], sg(14)), shift=(0, 1.3, -0.7)))
    m.add_mesh(place(lathe([(-7.55, 0.0), (-7.55, 0.3), (-6.2, 0.3), (-6.2, 0.0)], sg(12)), shift=(0, 0.2, 1.55)))
    parts.append(dict(name="Front cover and accessories", fn="Covers the front bearing and carries the starter and fuel pump drives.", group="struct",
                      shell=False, mesh=m, dx=-6.4, rl=0.0, anchor=(-7.2, 1.45, 0.0)))

    # 02 compressor casing and diffuser
    m = Mesh()
    m.add_mesh(shell([(-5.75, 2.0), (-5.75, 4.9), (-5.6, 5.25), (-4.25, 5.25), (-4.1, 4.9), (-4.1, 2.0)], 0.18, sg(64)))
    m.add_mesh(lathe([(-5.95, 1.95), (-5.95, 2.2), (-5.7, 2.2), (-5.7, 1.95)], sg(48), closed=True))
    nr = nq(20, 10)
    for k in range(nr):
        a = (k + .5) / nr * TAU
        m.add_mesh(plate_vane(a, np.linspace(2.2, 5.0, 3), lambda r: -6.02, lambda r: -5.82, 0.1, lambda r: 0.0))
        m.add_mesh(plate_vane(a, np.linspace(2.2, 5.0, 3), lambda r: -4.03, lambda r: -3.86, 0.1, lambda r: 0.0))
    nv = nq(20, 10)
    for k in range(nv):
        a = k / nv * TAU
        m.add_mesh(plate_vane(a, np.linspace(2.95, 4.7, 4), lambda r: -5.4, lambda r: -4.45, 0.07, lambda r: -0.5 * (r - 2.95) / 1.75))
    parts.append(dict(name="Compressor casing", fn="Holds the impeller. Its diffuser slows the air so the pressure rises.", group="cold", shell=True, mesh=m,
                      dx=-3.6, rl=0.0, anchor=(-4.9, 5.35, 0.0)))

    # 03 double-entry impeller
    xc = -4.925
    rs = [0.45, 0.7, 1.0, 1.5, 2.0, 2.6]
    ds = [0.6, 0.45, 0.32, 0.2, 0.14, 0.1]
    m = Mesh()
    m.add_mesh(lathe(disc_loop(xc, rs, ds, 0.45), sg(64), closed=True))
    d_of = lambda r: float(np.interp(r, rs, ds))
    nv = nq(20, 10)
    for k in range(nv):
        a = k / nv * TAU
        h = lambda r: 0.45 * (1 - 0.55 * (r - 0.9) / 1.65)
        phi = lambda r: -0.4 * ((r - 0.9) / 1.65) ** 1.5
        rr = np.linspace(0.9, 2.55, 6)
        m.add_mesh(plate_vane(a, rr, lambda r: xc - d_of(r) - h(r), lambda r: xc - d_of(r) + 0.01, 0.06, phi))
        m.add_mesh(plate_vane(a, rr, lambda r: xc + d_of(r) - 0.01, lambda r: xc + d_of(r) + h(r), 0.06, phi))
    parts.append(dict(name="Double-entry impeller", fn="Spins air outward from both faces to raise its speed and pressure.", group="rotor", shell=False, mesh=m,
                      dx=-1.6, rl=0.0, anchor=(-4.9, 2.65, 0.0)))

    # 04 delivery elbows (10)
    path = fillet_path([pol(-4.1, 4.75, -0.45), pol(-3.4, 4.75, -0.45), pol(-2.5, 4.4, -0.08), pol(-1.5, CAN_R, 0.0)], 0.6, 8)
    m = Mesh()
    m.add_mesh(sweep(path, 0.55, sg(16)))
    parts.append(dict(name="Delivery elbows (10)", fn="Carry compressed air from the casing rim into the combustion chambers.", group="cold", shell=False, mesh=m,
                      dx=-1.7, rl=2.5, anchor=(-3.0, 5.2, 0.0), instances=10))

    # 05 combustion chambers (10)
    m = Mesh()
    outer = [(-2.0, 0.55), (-1.6, 0.95), (-1.0, 1.2), (6.6, 1.2), (7.2, 1.05), (7.7, 0.7), (7.95, 0.32), (8.0, 0.14)]
    m.add_mesh(shell(outer, 0.08, sg(28)))
    for x in (2.2, 6.6):
        m.add_mesh(lathe([(x - 0.07, 1.18), (x - 0.07, 1.34), (x + 0.07, 1.34), (x + 0.07, 1.18)], sg(28), closed=True))
    m = place(m, shift=up)
    parts.append(dict(name="Combustion chambers (10)", fn="Air runs back along the outside, turns at the domed end and burns with fuel on the way forward. That is the reverse flow.",
                      group="hot", shell=True, mesh=m, dx=0.0, rl=2.5, anchor=(3.0, CAN_R + 1.3, 0.0), instances=10))

    # 06 flame tubes and burners (10)
    m = Mesh()
    m.add_mesh(shell([(-1.2, 0.5), (-0.8, 0.75), (6.2, 0.75), (6.9, 0.5)], 0.05, sg(20)))
    m.add_mesh(lathe([(6.9, 0.0), (6.9, 0.14), (8.02, 0.14), (8.02, 0.3), (8.25, 0.3), (8.25, 0.12), (8.55, 0.12), (8.55, 0.0)], sg(14)))
    m = place(m, shift=up)
    parts.append(dict(name="Flame tubes and burners (10)", fn="The burner in each dome sprays fuel into the flame tube, where it burns.", group="hot", shell=False, mesh=m,
                      dx=7.0, rl=2.5, anchor=(8.3, CAN_R + 0.35, 0.0), instances=10))

    # 07 turbine inlet ducts (10)
    path = fillet_path([(-1.0, 3.6, 0), (-3.3, 3.35, 0), (-3.3, 2.1, 0), (-2.75, 2.1, 0)], 0.5, 8)
    m = Mesh()
    m.add_mesh(sweep(path, 0.42, sg(12)))
    parts.append(dict(name="Turbine inlet ducts (10)", fn="Turn the hot gas inward and back toward the turbine.", group="hot", shell=False, mesh=m,
                      dx=-0.2, rl=1.5, anchor=(-2.2, 3.9, 0.0), instances=10))

    # 08 turbine nozzle ring
    m = Mesh()
    m.add_mesh(shell([(-2.75, 2.65), (-2.25, 2.65)], 0.1, sg(44)))
    m.add_mesh(shell([(-2.75, 1.55), (-2.25, 1.5)], 0.1, sg(44)))
    nv = nq(30, 14)
    for k in range(nv):
        a = k / nv * TAU
        m.add_mesh(blade(a, np.linspace(1.6, 2.6, 3), lambda r: -2.5, lambda r: 0.45, lambda r: 0.09, lambda r: 0.55, 7))
    parts.append(dict(name="Turbine nozzle ring", fn="Directs the hot gas onto the turbine blades.", group="hot", shell=True, mesh=m,
                      dx=1.6, rl=0.0, anchor=(-2.5, 2.75, 0.0)))

    # 09 turbine wheel
    xc = -1.8
    rs = [0.45, 0.7, 1.0, 1.4, 1.75]
    ds = [0.4, 0.3, 0.2, 0.13, 0.1]
    m = Mesh()
    m.add_mesh(lathe(disc_loop(xc, rs, ds, 0.45), sg(56), closed=True))
    nb = nq(52, 20)
    for k in range(nb):
        a = k / nb * TAU
        m.add_mesh(blade(a, np.linspace(1.72, 2.58, 4), lambda r: xc, lambda r: 0.4 - 0.08 * (r - 1.72) / 0.86, lambda r: 0.07,
                         lambda r: 0.45 + 0.5 * (r - 1.72) / 0.86, 6))
    parts.append(dict(name="Turbine wheel", fn="Takes energy from the gas to turn the shaft and the impeller.", group="rotor", shell=False, mesh=m,
                      dx=3.6, rl=0.0, anchor=(-1.8, 2.6, 0.0)))

    # 10 main shaft
    m = Mesh()
    m.add_mesh(lathe([(-6.5, 0.0), (-6.5, 0.35), (-5.6, 0.35), (-5.6, 0.45), (-1.45, 0.45), (-1.45, 0.0)], sg(28)))
    parts.append(dict(name="Main shaft", fn="Joins the turbine to the impeller.", group="shaft", shell=False, mesh=m,
                      dx=0.0, rl=0.0, anchor=(-3.5, 0.45, 0.0), stretch=(-1.6, 3.6)))

    # 11 bearing housing
    m = Mesh()
    m.add_mesh(lathe([(-4.0, 0.5), (-4.0, 1.1), (-3.7, 1.4), (-3.2, 1.4), (-2.95, 1.1), (-2.95, 0.5)], sg(32), closed=True))
    m.add_mesh(lathe([(-3.52, 1.38), (-3.52, 1.6), (-3.38, 1.6), (-3.38, 1.38)], sg(32), closed=True))
    parts.append(dict(name="Bearing housing", fn="Supports the shaft between the compressor and the turbine.", group="struct", shell=False, mesh=m,
                      dx=0.0, rl=0.0, anchor=(-3.45, 1.6, 0.0)))

    # 12 jet pipe and exhaust cone
    m = Mesh()
    m.add_mesh(shell([(-1.35, 2.7), (-0.8, 2.62), (1.0, 2.38), (4.0, 2.12), (6.6, 1.95)], 0.1, sg(52)))
    m.add_mesh(lathe([(-1.4, 2.62), (-1.4, 2.92), (-1.26, 2.92), (-1.26, 2.62)], sg(52), closed=True))
    m.add_mesh(lathe([(6.5, 1.88), (6.5, 2.08), (6.64, 2.08), (6.64, 1.88)], sg(52), closed=True))
    m.add_mesh(lathe([(-1.3, 0.0), (-1.3, 1.6), (-0.6, 1.56), (2.5, 1.0), (5.2, 0.35), (5.9, 0.0)], sg(36)))
    for k in range(3):
        a = k / 3 * TAU + TAU / 12
        m.add_mesh(plate_vane(a, np.linspace(1.2, 2.3, 3), lambda r: 1.2, lambda r: 1.9, 0.1, lambda r: 0.0))
    parts.append(dict(name="Jet pipe and exhaust cone", fn="Lets the gas out fast through the middle of the engine, which makes thrust.", group="hot", shell=True, mesh=m,
                      dx=8.0, rl=0.0, anchor=(4.5, 2.2, 0.0)))
    return parts


MATERIALS = {
    "cold": ("Aluminium alloy", [0.62, 0.70, 0.72, 1.0], 0.90, 0.35),
    "hot": ("Heat-resistant alloy", [0.30, 0.26, 0.24, 1.0], 0.85, 0.50),
    "rotor": ("Rotor steel", [0.55, 0.57, 0.60, 1.0], 0.95, 0.30),
    "shaft": ("Polished steel", [0.70, 0.70, 0.72, 1.0], 0.95, 0.20),
    "struct": ("Cast iron", [0.35, 0.37, 0.40, 1.0], 0.80, 0.55),
}
GROUPS = ["cold", "hot", "rotor", "shaft", "struct"]
S = 0.1  # units to metres


def pad(b, fill=b"\x00"):
    return b + fill * ((4 - len(b) % 4) % 4)


def write_glb(path, parts, tag):
    binary = bytearray()
    views, accs, meshes, nodes, mats = [], [], [], [], []
    for g in GROUPS:
        nm, col, met, rough = MATERIALS[g]
        mats.append({"name": nm, "pbrMetallicRoughness": {"baseColorFactor": col, "metallicFactor": met, "roughnessFactor": rough}, "doubleSided": True})

    def add_view(arr, target):
        nonlocal binary
        data = np.ascontiguousarray(arr).tobytes()
        off = len(binary)
        binary += pad(data)
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(data), "target": target})
        return len(views) - 1

    tri_total = 0
    for pi, p in enumerate(parts):
        P, N, U, I = p["mesh"].arrays()
        P = (P * S).astype(np.float32)
        N = N.astype(np.float32)
        U = U.astype(np.float32)
        use16 = len(P) < 65535
        I = I.astype(np.uint16 if use16 else np.uint32).reshape(-1)
        pa = len(accs); accs.append({"bufferView": add_view(P, 34962), "componentType": 5126, "count": len(P), "type": "VEC3",
                                     "min": P.min(0).tolist(), "max": P.max(0).tolist()})
        na = len(accs); accs.append({"bufferView": add_view(N, 34962), "componentType": 5126, "count": len(N), "type": "VEC3"})
        ua = len(accs); accs.append({"bufferView": add_view(U, 34962), "componentType": 5126, "count": len(U), "type": "VEC2"})
        ia = len(accs); accs.append({"bufferView": add_view(I, 34963), "componentType": 5123 if use16 else 5125, "count": int(len(I)), "type": "SCALAR"})
        meshes.append({"name": "%02d_%s" % (pi + 1, p["name"].split(" (")[0].lower().replace(" ", "_")),
                       "primitives": [{"attributes": {"POSITION": pa, "NORMAL": na, "TEXCOORD_0": ua}, "indices": ia, "material": GROUPS.index(p["group"])}]})
        extras = {"id": pi + 1, "name": p["name"], "fn": p["fn"], "group": p["group"], "shell": p["shell"],
                  "explode": {"dx": p["dx"] * S, "rl": p["rl"] * S}, "anchor": [p["anchor"][0] * S, p["anchor"][1] * S, p["anchor"][2]],
                  "radial": bool(p.get("instances"))}
        if "axisR" in p:
            extras["axisR"] = p["axisR"] * S
        if "stretch" in p:
            extras["stretch"] = [p["stretch"][0] * S, p["stretch"][1] * S]
        name = meshes[-1]["name"]
        n_inst = p.get("instances")
        tri_total += (len(I) // 3) * (n_inst or 1)
        if n_inst:
            kids = []
            for k in range(n_inst):
                a = k / n_inst * TAU
                nodes.append({"name": "%s_%02d" % (name, k), "mesh": pi, "rotation": [math.sin(a / 2), 0, 0, math.cos(a / 2)]})
                kids.append(len(nodes) - 1)
            nodes.append({"name": name, "children": kids, "extras": extras})
        else:
            nodes.append({"name": name, "mesh": pi, "extras": extras})
        p["_root"] = len(nodes) - 1
    gltf = {
        "asset": {"version": "2.0", "generator": "build_whittle.py",
                  "extras": {"note": "Generated procedurally in code. Not hand-modelled. Simplified educational model of the Whittle W.1, built from public specs. Independent spec project, not affiliated with RTX, Raytheon UK, the Royal Navy, the RAF or any museum.",
                             "units": "m", "axis": "+X from front cover to jet pipe", "lod": tag, "triangles": tri_total,
                             "reference": "Proportions and layout follow Smithsonian NASM photographs of the Whittle W.1X (A19500082000), CC0.",
                             "flowPath": FLOW}},
        "scene": 0, "scenes": [{"name": "Whittle W.1", "nodes": [p["_root"] for p in parts]}],
        "nodes": nodes, "meshes": meshes, "materials": mats, "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(binary)}],
    }
    js = pad(json.dumps(gltf, separators=(",", ":")).encode(), b" ")
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binary))
    out += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(binary), 0x004E4942) + bytes(binary)
    with open(path, "wb") as f:
        f.write(out)
    return tri_total, len(out)


def main():
    outdir = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    os.makedirs(outdir, exist_ok=True)
    for name, Q in (("whittle_w1.glb", 1.0), ("whittle_w1_lite.glb", 0.45)):
        parts = build_parts(Q)
        tris, size = write_glb(os.path.join(outdir, name), parts, "high" if Q == 1.0 else "lite")
        print("%-22s %7d triangles (with instances), %6.1f KB" % (name, tris, size / 1024))
        for p in parts:
            print("   %-28s %6d tris x %s" % (p["name"], p["mesh"].tris(), p.get("instances", 1)))


if __name__ == "__main__":
    main()
