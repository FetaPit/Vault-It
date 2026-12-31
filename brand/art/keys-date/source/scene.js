/* Vault-It keyring in the house builder's look. Constants are copied from src/hb3d/house_gl.js and brand handover 6.x:
   brick 2.87 x 0.87 on a 1-unit course, Flemish bond, light (-0.45, 0.7, 0.55), shMin 0.5, near faces 0.88 and far faces 0.09,
   teal/gold night palette, ground glow and grid, dashed footprint, ping, wire of the finished thing, gold slice. */
window.renderKeyring = function (opt) {
  var T = THREE, W = opt.size, small = !!opt.small, built = opt.built == null ? 1 : opt.built;
  var TEAL = [68, 192, 185], GOLD = [232, 197, 106];
  var PAL = {
    teal: { fill: [0.267, 0.753, 0.725], mortar: [0.01, 0.10, 0.10], line: [0.62, 0.98, 0.95] },
    gold: { fill: [0.91, 0.745, 0.39], mortar: [0.16, 0.10, 0.01], line: [1.0, 0.91, 0.62] },
    tile: { fill: [0.20, 0.62, 0.74], mortar: [0.01, 0.09, 0.12], line: [0.62, 0.98, 0.95] },
    glass: { fill: [0.96, 0.78, 0.42], mortar: [0.25, 0.16, 0.02], line: [1.0, 0.92, 0.66] },
    door: { fill: [0.04, 0.24, 0.26], mortar: [0.0, 0.06, 0.07], line: [0.62, 0.98, 0.95] }
  };
  var bricks = [], edges = [], wires = [], seedN = 1;
  function rnd() { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; }
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  // a part's own frame: origin + rotation in the picture plane
  function frame(ox, oy, oz, ang) {
    var m = new T.Matrix4().makeRotationZ(ang); m.setPosition(ox, oy, oz); return m;
  }
  function brick(M, x, y, z, sx, sy, sz, pal, extra) {
    var m = new T.Matrix4().makeTranslation(x, y, z); m.premultiply(M);
    var c = V(0, 0, 0).applyMatrix4(m);
    bricks.push(Object.assign({ m: m, s: [sx, sy, sz], pal: pal, c: c, seed: rnd() }, extra || {}));
  }
  // a bar between two points (crisp edges, ring segments, chain)
  function bar(list, a, b, r, pal, alpha, extra) {
    var d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return;
    var q = new T.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize());
    var m = new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1));
    list.push(Object.assign({ m: m, s: [len + r, r * 2, r * 2], pal: pal, c: a.clone().add(b).multiplyScalar(0.5), seed: 0.5, alpha: alpha }, extra || {}));
  }

  // ── scan-line fill of a polygon set: the x intervals inside at height y (even-odd) ──
  function spans(polys, y) {
    var xs = [];
    polys.forEach(function (P) {
      for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length];
        if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
    });
    xs.sort(function (p, q) { return p - q; });
    var out = []; for (var i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
    return out;
  }
  // lay a shape in Flemish bond: stretcher (pitch 3), header (1.5), shifted 2.25 each course; bricks cut to the outline
  function lay(M, polys, pal, o) {
    o = o || {};
    var ys = []; polys[0].forEach(function (p) { ys.push(p[1]); });
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), ch = o.ch || 1, n = Math.round((y1 - y0) / ch), k = ch;
    var D = o.depth || 2.87, wy = (D - 0.13) / 2;
    for (var row = 0; row < n; row++) {
      var y = y0 + (row + 0.5) * ch, shift = (row % 2) * 2.25 * k;
      spans(polys, y).forEach(function (sp) {
        var x = -90 * k - shift, stretch = true;
        while (x < sp[1]) {
          var pitch = (stretch ? 3 : 1.5) * k, a = Math.max(x, sp[0]), b = Math.min(x + pitch - (o.joint || 0.13 * k), sp[1]);
          if (b - a >= 0.45 * k) {
            var w = b - a, cx = (a + b) / 2, h = ch - (o.joint || 0.13 * k);
            if (stretch && !o.solid) { brick(M, cx, y, D / 2 - wy / 2, w, h, wy, pal); brick(M, cx, y, -D / 2 + wy / 2, w, h, wy, pal); }
            else brick(M, cx, y, 0, w, h, D, pal);
          }
          x += pitch; stretch = !stretch;
        }
      });
    }
  }
  function outline(M, polys, pal, depth, r) {
    var z = depth / 2 + 0.02;
    polys.forEach(function (P) {
      for (var i = 0; i < P.length; i++) {
        var a = P[i], b = P[(i + 1) % P.length];
        var p = V(a[0], a[1], z).applyMatrix4(M), q = V(b[0], b[1], z).applyMatrix4(M);
        var p2 = V(a[0], a[1], -z).applyMatrix4(M), q2 = V(b[0], b[1], -z).applyMatrix4(M);
        wires.push([p, q, pal, 1]); wires.push([p2, q2, pal, 0.5]);
        var prev = P[(i + P.length - 1) % P.length];                     // a depth edge at each real corner
        var d0 = Math.atan2(a[1] - prev[1], a[0] - prev[0]), d1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
        var turn = Math.abs(Math.atan2(Math.sin(d1 - d0), Math.cos(d1 - d0)));
        if (turn > 0.6) wires.push([p, p2, pal, 0.8]);
      }
    });
  }
  function circle(cx, cy, r, n) { var P = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return P; }

  // ── the key, in the app icon's language: round bow with a round eye, straight shank, square teeth on one side ──
  // origin = the eye's centre; the key hangs down -y
  function keyShape(R, hw, len, teeth, eye) {
    var cy = -(R - eye - 3.2), P = [], n = 56;
    var join = Math.asin(hw / R);
    // bow: from the right-hand join, anticlockwise over the top, to the left-hand join
    for (var i = 0; i <= n; i++) { var a = -Math.PI / 2 + join + (Math.PI * 2 - 2 * join) * i / n; P.push([R * Math.cos(a), cy + R * Math.sin(a)]); }
    var top = cy - Math.round(R * Math.cos(join)), end = cy - R - len;
    P.push([-hw, cy - R - 0.2]);
    // shoulder collar
    P.push([-hw, cy - R - 1], [-hw - 1.6, cy - R - 1], [-hw - 1.6, cy - R - 4], [-hw, cy - R - 4]);
    P.push([-hw, end + hw], [-1, end], [1, end], [hw, end + hw * 0.6]);
    teeth.forEach(function (t) { var y = end + t[0]; P.push([hw, y], [hw + t[2], y], [hw + t[2], y + t[1]], [hw, y + t[1]]); });
    P.push([hw, cy - R - 4], [hw + 1.6, cy - R - 4], [hw + 1.6, cy - R - 1], [hw, cy - R - 1], [hw, cy - R - 0.2]);
    return { polys: [P, circle(0, 0, eye, 40)], cy: cy, end: end };
  }
  function key(M, spec, pal) {
    var s = keyShape(spec.R, spec.hw, spec.len, spec.teeth, spec.eye);
    var polys = s.polys.slice();
    // the milled keyway: a slot down the shank
    var slot = [[-0.9, s.end + 7], [0.3, s.end + 7], [0.3, s.cy - spec.R - 6], [-0.9, s.cy - spec.R - 6]];
    polys.push(slot);
    // the inner ring of the bow, as in the icon
    var inner = circle(0, s.cy, spec.R - 3.1, 56);
    lay(M, polys, pal);
    outline(M, polys, pal, 2.87);
    for (var i = 0; i < inner.length; i++) {
      var a = inner[i], b = inner[(i + 1) % inner.length];
      if (Math.hypot(a[0], a[1]) > spec.eye + 1.2 && Math.hypot(b[0], b[1]) > spec.eye + 1.2)
        wires.push([V(a[0], a[1], 1.5).applyMatrix4(M), V(b[0], b[1], 1.5).applyMatrix4(M), pal, 0.55]);
    }
  }

  // ── a small house for the tag: same bond, gable losing one unit a side each course ──
  function house(M) {
    var hw = 9.5, wall = 11, gable = 8;                                    // origin = apex lug
    var base = -(3 + gable + 1 + wall);
    var eave = base + wall;
    var body = [[-hw, base], [hw, base], [hw, eave]];
    for (var i = 0; i < gable; i++) { var w = hw - i - 0.5; body.push([w, eave + i], [w, eave + i + 1]); }
    for (i = gable - 1; i >= 0; i--) { var w2 = hw - i - 0.5; body.push([-w2, eave + i + 1], [-w2, eave + i]); }
    body.push([-hw, eave]);
    var door = [[-2, base], [2, base], [2, base + 7], [-2, base + 7]];
    var winL = [[-7, base + 4], [-4, base + 4], [-4, base + 8], [-7, base + 8]];
    var winR = [[4, base + 4], [7, base + 4], [7, base + 8], [4, base + 8]];
    var loft = [[-1.5, eave + 1], [1.5, eave + 1], [1.5, eave + 4], [-1.5, eave + 4]];
    lay(M, [body, door, winL, winR, loft], 'teal');
    outline(M, [door, winL, winR, loft], 'teal', 2.87);
    outline(M, [[[-hw, eave], [-hw, base], [hw, base], [hw, eave], [0, eave + gable + 1.2]]], 'teal', 2.87);
    // glazing (lit) and the gold door
    [winL, winR, loft].forEach(function (w) { var cx = (w[0][0] + w[1][0]) / 2, cy = (w[0][1] + w[2][1]) / 2;
      brick(M, cx, cy, 0.2, w[1][0] - w[0][0] - 0.2, w[2][1] - w[0][1] - 0.2, 1.2, 'glass', { alpha: 0.95 }); });
    brick(M, 0, base + 3.5, 0.3, 3.7, 6.8, 1.5, 'gold', { alpha: 0.92 });
    // roof slabs, eaves to ridge, both slopes, overlapping
    var apex = eave + gable + 0.6, run = hw + 1.6, L = Math.hypot(run, apex - eave + 0.6), N = 7;
    [-1, 1].forEach(function (side) {
      for (var j = 0; j < N; j++) {
        var t = (j + 0.5) / N, x = side * run * (1 - t), y = eave - 0.3 + (apex - eave + 0.3) * t + 0.45;
        var ang = -side * Math.atan2(apex - eave + 0.3, run);
        var m = frame(x, y, 0, ang); m.premultiply(M);
        brick(m, 0, 0, 0, L / N - 0.18, 0.7, 4.0, 'tile');
      }
    });
    // chimney
    lay(M, [[[4, eave + 4], [6.6, eave + 4], [6.6, eave + 10], [4, eave + 10]]], 'teal', { depth: 1.8, solid: true });
    outline(M, [[[4, eave + 6], [6.6, eave + 6], [6.6, eave + 10], [4, eave + 10]]], 'teal', 1.8);
    link(M, 0, -0.9, 0, 2.3, 2.3, false, 'gold', 16);
  }
  // a thin loop of small segments (chain link or eye)
  function link(M, x, y, z, half, wide, edgeOn, pal, n) {
    var pts = [], str = half - wide;
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      var u = c * wide, v = s * wide + (s >= 0 ? str : -str);
      pts.push(edgeOn ? V(x, y + v, z + u) : V(x + u, y + v, z));
    }
    pts[n] = pts[0];
    for (i = 0; i < n; i++) {
      var p = pts[i].clone().applyMatrix4(M), q = pts[i + 1].clone().applyMatrix4(M);
      var p1 = p.clone().lerp(q, 0.06), q1 = p.clone().lerp(q, 0.94);
      bar(bricks, p1, q1, 0.36, pal, 0.96, { seg: [p, q] });
    }
  }
  // the split ring: two thin courses of curved blocks, threaded in front of and behind each eye
  function ring(R, items) {
    var cp = [];
    items.forEach(function (it) { cp.push([it.th - 24, it.z + it.s * 2.5], [it.th + 24, it.z - it.s * 2.5]); });
    function zAt(th) {
      th = ((th - cp[0][0]) % 360 + 360) % 360 + cp[0][0];
      var pts = cp.concat([[cp[0][0] + 360, cp[0][1]]]);
      for (var i = 0; i + 1 < pts.length; i++) if (th >= pts[i][0] && th <= pts[i + 1][0]) {
        var k = 0.5 - 0.5 * Math.cos(Math.PI * (th - pts[i][0]) / (pts[i + 1][0] - pts[i][0])); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k; }
      return pts[0][1];
    }
    function p(th, r, dz) { var a = th * Math.PI / 180; return V(r * Math.sin(a), -r * Math.cos(a), zAt(th) + dz); }
    var n = 52;
    [[R - 0.45, -0.3], [R + 0.45, 0.3]].forEach(function (c, coil) {
      for (var i = 0; i < n; i++) {
        var a = (i + coil * 0.5) * 360 / n, b = a + 360 / n - 1.0;
        var m = a + (b - a) / 2;
        bar(bricks, p(a, c[0], c[1]), p(m, c[0], c[1]), 0.34, 'gold', 0.97, { seg: [p(a, c[0], c[1]), p(m, c[0], c[1])] });
        bar(bricks, p(m, c[0], c[1]), p(b, c[0], c[1]), 0.34, 'gold', 0.97, { seg: [p(m, c[0], c[1]), p(b, c[0], c[1])] });
      }
    });
  }

  // ── composition ──
  var groundY, foot;
  if (small) {                                                             // coarse blocks so it survives 48 px
    var a0 = 45 * Math.PI / 180;
    var M = frame(0, 0, 0, Math.PI - a0);                                  // as the icon: bow low left, teeth high right
    var head = circle(0, 0, 5, 48), eye = circle(0, 0, 1.9, 32);
    var shank = [[-1.25, -4.6], [1.25, -4.6], [1.25, -15.6], [0.4, -16.6], [-1.25, -15.0]];
    var bow = head, sh = [[-1.25, -4.75], [-1.25, -15.0], [-0.2, -16], [1.25, -16], [1.25, -14.6], [3.8, -14.6], [3.8, -12.4], [1.25, -12.4],
      [1.25, -11], [3.2, -11], [3.2, -8.8], [1.25, -8.8], [1.25, -4.75]];
    var join = Math.asin(1.25 / 5), key1 = [];
    for (var i = 0; i <= 40; i++) { var a = -Math.PI / 2 + join + (Math.PI * 2 - 2 * join) * i / 40; key1.push([5 * Math.cos(a), 5 * Math.sin(a)]); }
    key1 = key1.concat(sh);
    var turned = [key1, eye].map(function (P) { return P.map(function (q) { var v = V(q[0], q[1], 0).applyMatrix4(M); return [v.x, v.y]; }); });
    lay(new T.Matrix4(), turned, 'gold', { ch: 1.75, depth: 2.6, solid: true, joint: 0.07 });
    outline(M, [key1, eye], 'gold', 2.6);
  } else {
    ring(12.5, [{ th: -72, z: 0.3, s: -1 }, { th: 0, z: 0, s: 1 }, { th: 74, z: -3.6, s: -1 }]);
    var at = function (th) { var a = th * Math.PI / 180; return [12.5 * Math.sin(a), -12.5 * Math.cos(a)]; };
    var g = at(0);
    key(frame(g[0], g[1], 0, 0), { R: 13, eye: 4.2, hw: 3.4, len: 33, teeth: [[5, 6, 5.5], [14, 4, 3.2], [21, 5, 4.4]] }, 'gold');
    var t = at(74);
    key(frame(t[0], t[1], -3.6, 50 * Math.PI / 180), { R: 10.5, eye: 3.6, hw: 2.7, len: 26, teeth: [[4, 4, 3], [11, 5, 4.4], [19, 3, 2.6]] }, 'teal');
    // chain to the house tag
    var h = at(-72), ang = -47 * Math.PI / 180, C = frame(h[0], h[1], 0.3, ang);
    link(C, 0, -1.6, 0, 3.0, 1.9, false, 'gold', 18);
    link(C, 0, -5.8, 0, 3.0, 1.7, true, 'gold', 18);
    link(C, 0, -10.0, 0, 3.0, 1.9, false, 'gold', 18);
    var end = V(0, -11.6, 0).applyMatrix4(C);
    house(frame(end.x - 0.2, end.y - 0.6, end.z, -16 * Math.PI / 180));
  }

  // extents
  var lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9);
  bricks.forEach(function (b) { var r = 0.5 * Math.max(b.s[0], b.s[1]); lo.min(b.c.clone().subScalar(r)); hi.max(b.c.clone().addScalar(r)); });
  groundY = lo.y - (small ? 0 : 6);
  var cx = (lo.x + hi.x) / 2, cz = 0;
  foot = { x0: lo.x + 3, x1: hi.x - 3, z0: -11, z1: 9 };

  // building order: course by course from the ground, along each course (as the house lays)
  var real = bricks.slice().sort(function (a, b) { return Math.floor(a.c.y) - Math.floor(b.c.y) || a.c.x - b.c.x; });
  var laid = real.length, sliceY = 0, last = null;
  if (built < 1) {
    var cut = Math.floor(lo.y + (hi.y - lo.y) * built);
    laid = real.filter(function (b) { return b.c.y < cut; }).length;
    real.forEach(function (b, i) { b.off = i >= laid; });
    // the last brick: right-hand end of the top course on the hero key
    var top = real.slice(0, laid).filter(function (b) { return b.pal === 'gold' && !b.seg && b.c.y > cut - 1.6 && Math.abs(b.c.x) < 14; });
    last = top[top.length - 1] || real[laid - 1]; sliceY = cut;
  }

  // ── camera ──
  var yaw = small ? -0.34 : -0.42, pitch = small ? 0.24 : 0.23, cam = new T.PerspectiveCamera(small ? 20 : 30, 1, 1, 4000);
  var pts = [];
  bricks.forEach(function (b) { for (var i = 0; i < 8; i++) pts.push(V((i & 1 ? .5 : -.5) * b.s[0], (i & 2 ? .5 : -.5) * b.s[1], (i & 4 ? .5 : -.5) * b.s[2]).applyMatrix4(b.m)); });
  if (!small) [[foot.x0, foot.z0], [foot.x1, foot.z0], [foot.x1, foot.z1], [foot.x0, foot.z1]].forEach(function (q) { pts.push(V(q[0], groundY, q[1])); });
  var tgt = V(cx, (lo.y + hi.y) / 2, 0), dist = 200, margin = small ? 0.9 : 0.9;
  for (var it = 0; it < 14; it++) {
    cam.position.set(tgt.x + dist * Math.sin(yaw) * Math.cos(pitch), tgt.y + dist * Math.sin(pitch), tgt.z + dist * Math.cos(yaw) * Math.cos(pitch));
    cam.lookAt(tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    pts.forEach(function (p) { var q = p.clone().project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
    var half = dist * Math.tan(cam.fov * Math.PI / 360);
    var right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion);
    tgt.addScaledVector(right, (x0 + x1) / 2 * half).addScaledVector(up, (y0 + y1) / 2 * half);
    dist *= Math.max(x1 - x0, y1 - y0) / (2 * margin);
  }

  // ── GL ──
  var VS = 'attribute vec3 aCol; attribute vec3 aMortar; attribute vec2 aFS; attribute vec3 aInfo;' +
    'varying vec3 vN; varying vec2 vUV; varying vec2 vFS; varying vec3 vCol; varying vec3 vMortar; varying vec3 vInfo; varying float vPx; uniform float uFocal;' +
    'void main(){ vN = normal; vUV = uv; vFS = aFS; vCol = aCol; vMortar = aMortar; vInfo = aInfo;' +
    ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); vPx = gl_Position.w / uFocal; }';
  var FS = 'precision highp float; varying vec3 vN; varying vec2 vUV; varying vec2 vFS; varying vec3 vCol; varying vec3 vMortar; varying vec3 vInfo; varying float vPx;' +
    'uniform float uBack; uniform float uFront; uniform float uBackA; uniform float uEdgeW;' +
    'void main(){ vec3 L = normalize(vec3(-0.45,0.7,0.55)); float lt = max(0.0, dot(normalize(vN), L)); float sh = 0.5 + 0.5 * lt;' +
    ' float seed = vInfo.x, last = vInfo.y;' +
    ' vec3 col = vCol * (0.9 + 0.2 * seed) * (sh * 0.9);' +
    ' vec2 dd = min(vUV, 1.0 - vUV) * vFS; float ed = min(dd.x, dd.y);' +
    ' float bw = max(uEdgeW, vPx * 2.4); float bev = smoothstep(0.0, bw, ed);' +
    ' col = mix(col, vMortar * (0.6 + 0.4 * sh), (1.0 - bev) * 0.62);' +
    ' float rim = (1.0 - smoothstep(bw, bw * 2.0, ed)) * bev;' +                 // a fine lit arris inside the joint
    ' col += vCol * rim * 0.16;' +
    ' float a = uBack > 0.5 ? uBackA : uFront * (vInfo.z);' +
    ' if (last > 0.5) { col = vec3(1.0,0.94,0.64) * 1.05; a = 1.0; }' +
    ' gl_FragColor = vec4(col * a, a); }';
  var LFS = 'precision highp float; varying vec3 vCol; varying vec3 vInfo; void main(){ float a = vInfo.z; gl_FragColor = vec4(vCol * a, a); }';

  function geometry(list, lineCol) {
    var base = new T.BoxGeometry(1, 1, 1).toNonIndexed(), P = base.attributes.position, N = base.attributes.normal, U = base.attributes.uv, n = P.count;
    var pos = [], nrm = [], uv = [], col = [], mor = [], fs = [], info = [], v = new T.Vector3(), nm = new T.Matrix3();
    list.forEach(function (b) {
      nm.getNormalMatrix(b.m);
      var c = PAL[b.pal], cc = lineCol ? c.line : c.fill, isLast = b === last ? 1 : 0, grow = isLast ? 1.16 : 1;
      var a = b.alpha == null ? 1 : b.alpha;
      for (var i = 0; i < n; i++) {
        v.set(P.getX(i) * b.s[0] * grow, P.getY(i) * b.s[1] * grow, P.getZ(i) * b.s[2] * grow).applyMatrix4(b.m); pos.push(v.x, v.y, v.z);
        var nx = N.getX(i), ny = N.getY(i);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z);
        uv.push(U.getX(i), U.getY(i)); col.push(cc[0], cc[1], cc[2]); mor.push(c.mortar[0], c.mortar[1], c.mortar[2]);
        if (Math.abs(nx) > .5) fs.push(b.s[2], b.s[1]); else if (Math.abs(ny) > .5) fs.push(b.s[0], b.s[2]); else fs.push(b.s[0], b.s[1]);
        info.push(b.seed, isLast, a);
      }
    });
    var g = new T.BufferGeometry();
    [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2], ['aCol', col, 3], ['aMortar', mor, 3], ['aFS', fs, 2], ['aInfo', info, 3]].forEach(function (q) { g.setAttribute(q[0], new T.Float32BufferAttribute(q[1], q[2])); });
    return g;
  }
  var gl = new T.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(W, W); gl.setClearColor(0x000000, 0);
  var U = { uFocal: { value: W / 2 / Math.tan(cam.fov * Math.PI / 360) }, uBack: { value: 0 }, uFront: { value: small ? 0.92 : 0.74 }, uBackA: { value: 0.2 }, uEdgeW: { value: small ? 0.16 : 0.09 } };
  function mat(fs, o) { return new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: VS, fragmentShader: fs, transparent: true, blending: T.CustomBlending,
    blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true }, o)); }
  var shown = bricks.filter(function (b) { return !b.off; });
  var eye = cam.position;
  shown.sort(function (a, b) { return b.c.distanceToSquared(eye) - a.c.distanceToSquared(eye); });   // back to front
  var bg = geometry(shown, false);
  function copy() { var c = document.createElement('canvas'); c.width = c.height = W; c.getContext('2d').drawImage(gl.domElement, 0, 0); return c; }

  var scene = new T.Scene();
  var far = new T.Mesh(bg, mat(FS, { side: T.BackSide, depthTest: false, depthWrite: false }));
  far.onBeforeRender = function () { U.uBack.value = 1; far.material.uniformsNeedUpdate = true; };
  var near = new T.Mesh(bg, mat(FS, { side: T.FrontSide }));
  near.onBeforeRender = function () { U.uBack.value = 0; near.material.uniformsNeedUpdate = true; };
  far.renderOrder = 0; near.renderOrder = 1; far.frustumCulled = near.frustumCulled = false; scene.add(far, near);

  // crisp edges: the built part bright, depth tested against the bricks; the unbuilt part a dim wire (the finished key)
  var bright = [], dim = [];
  wires.forEach(function (w) {
    var a = w[0], b = w[1], n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.8));
    for (var i = 0; i < n; i++) {
      var p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n);
      var under = built >= 1 || (p.y + q.y) / 2 <= sliceY;
      if (under) bar(bright, p, q, (small ? 0.2 : 0.095) * (w[3] < 0.6 ? 0.8 : 1), w[2], w[3]);
      else bar(dim, p, q, 0.075, w[2] === 'gold' ? 'gold' : 'teal', 0.56 * Math.max(0.6, w[3]));
    }
  });
  bricks.forEach(function (b) { if (b.off && b.seg) bar(dim, b.seg[0], b.seg[1], 0.07, b.pal === 'gold' ? 'gold' : 'teal', 0.55); });
  var lines = null;
  if (bright.length) { lines = new T.Mesh(geometry(bright, true), mat(LFS, { depthWrite: false })); lines.renderOrder = 2; lines.frustumCulled = false; scene.add(lines); }
  gl.render(scene, cam);
  var body = copy();
  // the edges alone, for their glow
  far.visible = near.visible = false;
  gl.render(scene, cam);
  var glow = copy();

  // ── compose: underlay, wire, bricks, glow, overlay (the engine's three layers) ──
  var out = document.createElement('canvas'); out.width = out.height = W;
  var x = out.getContext('2d'), k = W / 1200;
  var pt = function (px, py, pz) { var q = V(px, py, pz).project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * W]; };
  var rgba = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; };
  var path = function (P) { x.beginPath(); P.forEach(function (q, i) { var s = pt(q[0], q[1], q[2]); if (i) x.lineTo(s[0], s[1]); else x.moveTo(s[0], s[1]); }); x.closePath(); };
  var line = function (a, b) { var p = pt(a[0], a[1], a[2]), q = pt(b[0], b[1], b[2]); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); };
  var rect = function (g, y) { return [[foot.x0 - g, y, foot.z0 - g], [foot.x1 + g, y, foot.z0 - g], [foot.x1 + g, y, foot.z1 + g], [foot.x0 - g, y, foot.z1 + g]]; };
  if (!small) {
    // ground glow
    var c0 = pt(cx, groundY, 0), e0 = pt(cx + 44, groundY, 0), rad = Math.hypot(e0[0] - c0[0], e0[1] - c0[1]);
    x.save(); x.translate(c0[0], c0[1]); x.scale(1, 0.3);
    var gr = x.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, rgba(TEAL, 0.22)); gr.addColorStop(0.6, rgba(TEAL, 0.07)); gr.addColorStop(1, rgba(TEAL, 0));
    x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rad, 0, 7); x.fill(); x.restore();
    // grid, fading from the centre both ways
    var sp = 9, E = 5 * sp; x.lineWidth = 1.2 * k;
    for (var i = -5; i <= 5; i++) {
      for (var j = -5; j < 5; j++) {
        var f = function (u, v) { return Math.max(0, 0.34 * (1 - Math.hypot(u, v) / 6.4)); };
        x.strokeStyle = rgba(TEAL, 1.25 * f(i, j + 0.5)); line([cx + i * sp, groundY, j * sp], [cx + i * sp, groundY, (j + 1) * sp]);
        x.strokeStyle = rgba(TEAL, 1.25 * f(j + 0.5, i)); line([cx + j * sp, groundY, i * sp], [cx + (j + 1) * sp, groundY, i * sp]);
      }
    }
    // footprint: faint gold fill, dashed gold boundary, one ping ring
    path(rect(0, groundY)); x.fillStyle = rgba(GOLD, 0.055); x.fill();
    path(rect(0, groundY)); x.setLineDash([12 * k, 9 * k]); x.lineWidth = 2 * k; x.strokeStyle = rgba(GOLD, 0.82); x.stroke(); x.setLineDash([]);
    path(rect(3.6, groundY)); x.lineWidth = 2 * k; x.strokeStyle = rgba(GOLD, 0.17); x.stroke();
    // where the hero key will touch down
    var tip = pt(0, groundY, 0); x.fillStyle = rgba(GOLD, 0.9); x.beginPath(); x.arc(tip[0], tip[1], 3.2 * k, 0, 7); x.fill();
    x.setLineDash([3 * k, 7 * k]); x.lineWidth = 1.2 * k; x.strokeStyle = rgba(GOLD, 0.4);
    if (built >= 1) line([0, groundY, 0], [0, lo.y - 0.4, 0]);
    x.setLineDash([]);
    x.save(); x.globalCompositeOperation = 'destination-in';
    var fade = x.createRadialGradient(W / 2, pt(cx, groundY, 0)[1], W * 0.34, W / 2, pt(cx, groundY, 0)[1], W * 0.5);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fade; x.fillRect(0, 0, W, W); x.restore();
    var fb = x.createLinearGradient(0, W * 0.93, 0, W * 0.995); fb.addColorStop(0, 'rgba(0,0,0,0)'); fb.addColorStop(1, 'rgba(0,0,0,1)');
    x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = fb; x.fillRect(0, W * 0.93, W, W * 0.07); x.restore();
  }
  if (dim.length) { U.uFront.value = 1; var s2 = new T.Scene(); var dm = new T.Mesh(geometry(dim, true), mat(LFS, { depthWrite: false })); dm.frustumCulled = false; s2.add(dm); gl.render(s2, cam); x.drawImage(gl.domElement, 0, 0); }
  x.drawImage(body, 0, 0);
  x.save(); x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(' + (small ? W / 90 : 7 * k) + 'px)'; x.globalAlpha = small ? 0.3 : 0.34; x.drawImage(glow, 0, 0);
  x.filter = 'blur(' + (small ? W / 40 : 20 * k) + 'px)'; x.globalAlpha = small ? 0.12 : 0.14; x.drawImage(glow, 0, 0);
  x.restore();
  if (built < 1) {
    // the gold slice on the course being laid, and the ring on the last brick
    x.save(); x.shadowColor = rgba(GOLD, 0.8); x.shadowBlur = 14 * k;
    path([[foot.x0 - 2, sliceY, -8], [foot.x1 + 2, sliceY, -8], [foot.x1 + 2, sliceY, 8], [foot.x0 - 2, sliceY, 8]]);
    x.fillStyle = rgba(GOLD, 0.11); x.fill(); x.strokeStyle = rgba(GOLD, 0.95); x.lineWidth = 2.2 * k; x.stroke(); x.restore();
    var q = pt(last.c.x, last.c.y, last.c.z + last.s[2] / 2), r = 19 * k;
    x.strokeStyle = rgba(GOLD, 1); x.lineWidth = 2.4 * k; x.beginPath(); x.arc(q[0], q[1], r, 0, 7); x.stroke();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { x.beginPath(); x.moveTo(q[0] + d[0] * (r - 5 * k), q[1] + d[1] * (r - 5 * k)); x.lineTo(q[0] + d[0] * (r + 10 * k), q[1] + d[1] * (r + 10 * k)); x.stroke(); });
  }
  gl.dispose();
  return { png: out.toDataURL('image/png'), bricks: bricks.filter(function (b) { return b.s[1] > 0.5; }).length, total: bricks.length, laid: laid };
};
