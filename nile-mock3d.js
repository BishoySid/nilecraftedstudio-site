/*!
 * Nile Crafted Studio - the 3D pieces in the order forms (January 1, 2027). Shapes follow the studio's own photos.
 * Loaded by nile-quote.js and nile-apparel.js only when an order form needs it, so the home page stays fast.
 * Every piece is drawn here from simple shapes; there are no model files. The customer's words, logo and colors are
 * painted onto it in the browser. Nothing they type or upload leaves their device.
 *
 *   var m = NileMock3D.create();          // m.el is the box to put on the page
 *   m.show('mug', { line1, line2, font, ink, icon, logo, color, place, style, ghost })
 *   m.turn('back'), m.picture(callback), m.rest()
 *
 * Needs three-r128.min.js (already on the site for the music box). NileMock3D.can() is false where 3D can't run;
 * the forms then show their flat drawings.
 */
(function () {
  'use strict';
  var T, parts = {};
  var PI = Math.PI, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function can() {
    try {
      var c = navigator.connection;
      if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return false;
      var g = document.createElement('canvas').getContext('webgl');
      if (!g) return false;
      var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
      return !!window.Promise;
    } catch (e) { return false; }
  }
  var three;
  function need3() {
    if (!three) three = new Promise(function (ok, no) {
      if (window.THREE) return ok();
      var s = document.createElement('script');
      s.src = 'three-r128.min.js?v=20261102b'; // same address as the music box, so it is only downloaded once
      s.onload = ok; s.onerror = function () { three = null; no(); };
      document.head.appendChild(s);
    }).then(function () { T = window.THREE; });
    return three;
  }

  // ---------- small helpers ----------
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function mat(o) { var c = o.color; o.color = lin(c || '#ffffff'); return new T.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, side: T.DoubleSide }, o)); }
  function mesh(g, m) { return new T.Mesh(g, m); }
  function group() { var g = new T.Group(); for (var i = 0; i < arguments.length; i++) if (arguments[i]) g.add(arguments[i]); return g; }
  function at(o, x, y, z) { o.position.set(x, y, z); return o; }
  function v3(x, y, z) { return new T.Vector3(x, y, z); }
  function lathe(pts, m, seg) { // points given as [radius, height]; rounded by a curve through them unless a point repeats
    return mesh(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 64), m);
  }
  function tube(pts, r, m, closed, n) { return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, !!closed), n || 64, r, 10, !!closed), m); }
  function paint(w, h, draw, repeat) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  var seedN = 7; function rnd() { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; }
  // a grid of points from a function of (u, v), each 0 to 1: used for anything the words are printed on
  function surface(f, nx, ny) {
    var p = [], uv = [], ix = [], i, j;
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { var q = f(i / nx, j / ny); p.push(q[0], q[1], q[2]); uv.push(i / nx, j / ny); }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  function weave() {
    return parts.weave || (parts.weave = paint(128, 128, function (g, w) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
      for (var y = 0; y < w; y += 4) for (var x = 0; x < w; x += 4) { var k = 105 + ((x / 4 + y / 4) % 2 ? 45 : 0) + rnd() * 30 | 0; g.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'; g.fillRect(x, y, 3, 4); }
    }, true));
  }
  function wood(hex, dark) {
    return paint(256, 256, function (g, w) {
      g.fillStyle = hex; g.fillRect(0, 0, w, w); g.strokeStyle = dark;
      for (var i = 0; i < 46; i++) { g.globalAlpha = .08 + rnd() * .22; g.lineWidth = .6 + rnd() * 2; var y = rnd() * w, k = rnd() * 7; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + k, w * .6, y - k, w, y); g.stroke(); }
    }, true);
  }

  // ---------- clothes: two sheets cut from a pattern, sewn at the seams and filled with air ----------
  // pattern: the right half, from the middle of the neck to the middle of the hem. Each piece: [curve points..., open edge?]
  function outline(half) {
    var right = [];
    half.forEach(function (s) {
      var c = s.p.length === 2 ? new T.LineCurve(vec(s.p[0]), vec(s.p[1])) : s.p.length === 3 ? new T.QuadraticBezierCurve(vec(s.p[0]), vec(s.p[1]), vec(s.p[2])) : new T.CubicBezierCurve(vec(s.p[0]), vec(s.p[1]), vec(s.p[2]), vec(s.p[3]));
      var n = Math.max(2, Math.round(c.getLength() / .045)), q = c.getSpacedPoints(n);
      for (var i = 0; i < n; i++) right.push({ x: q[i].x, y: q[i].y, open: !!s.open && i > 0, tag: s.tag });
    });
    var last = half[half.length - 1].p; last = last[last.length - 1];
    var left = right.slice(1).reverse().map(function (p) { return { x: -p.x, y: p.y, open: p.open, tag: p.tag }; });
    return right.concat([{ x: last[0], y: last[1], open: true, tag: half[half.length - 1].tag }], left);
    function vec(a) { return new T.Vector2(a[0], a[1]); }
  }
  function inside(poly, x, y) {
    for (var c = false, i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; }
    return c;
  }
  function edgeDist(poly, x, y) {
    for (var m = 9, i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[j], b = poly[i], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      m = Math.min(m, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
    }
    return m;
  }
  function triangulate(P) { // Delaunay, point by point
    var n = P.length, all = P.concat([{ x: -20, y: -20 }, { x: 20, y: -20 }, { x: 0, y: 30 }]), tri = [circ(n, n + 1, n + 2)];
    function circ(a, b, c) {
      var A = all[a], B = all[b], C = all[c], d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
      var a2 = A.x * A.x + A.y * A.y, b2 = B.x * B.x + B.y * B.y, c2 = C.x * C.x + C.y * C.y;
      var x = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d, y = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
      return { v: [a, b, c], x: x, y: y, r: (A.x - x) * (A.x - x) + (A.y - y) * (A.y - y) };
    }
    for (var i = 0; i < n; i++) {
      var keep = [], edge = {}, p = P[i];
      tri.forEach(function (t) {
        var dx = p.x - t.x, dy = p.y - t.y;
        if (dx * dx + dy * dy > t.r) { keep.push(t); return; }
        for (var k = 0; k < 3; k++) { var a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; if (edge[key]) edge[key] = 0; else edge[key] = [a, b]; }
      });
      Object.keys(edge).forEach(function (k) { if (edge[k]) keep.push(circ(edge[k][0], edge[k][1], i)); });
      tri = keep;
    }
    return tri.filter(function (t) { return t.v[0] < n && t.v[1] < n && t.v[2] < n; }).map(function (t) { return t.v; });
  }
  function sheet(half, deep, side, folds) {
    var O = outline(half), P = O.map(function (p) { return { x: p.x, y: p.y, seam: !p.open, rim: true, tag: p.tag }; }), n = O.length, i, j;
    for (i = 0; i < n; i++) { // two rows just inside the edge, so the seam curves over softly
      var a = O[(i + n - 1) % n], b = O[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.y - a.y) / l, ny = -(b.x - a.x) / l;
      P[i].nx = -nx; P[i].ny = -ny;
      [.014, .042].forEach(function (d) { var x = O[i].x + nx * d, y = O[i].y + ny * d; if (inside(O, x, y) && edgeDist(O, x, y) > d * .8) P.push({ x: x, y: y }); });
    }
    for (var y = -1.3, r = 0; y < 1.3; y += .062, r++) for (var x = -1.3 + (r % 2) * .036; x < 1.3; x += .072) {
      var px = x + (rnd() - .5) * .006, py = y + (rnd() - .5) * .006;
      if (inside(O, px, py) && edgeDist(O, px, py) > .07) P.push({ x: px, y: py });
    }
    for (i = 0; i < P.length; i++) { P[i].x += (rnd() - .5) * 1e-5; P[i].y += (rnd() - .5) * 1e-5; }
    var tri = triangulate(P).filter(function (t) { var A = P[t[0]], B = P[t[1]], C = P[t[2]]; return inside(O, (A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3) && Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) > 1e-7; });
    // fill with air: solve for a smooth bulge that is zero along the seams and free at the neck, cuffs and hem
    var near = P.map(function () { return {}; }), h = new Float32Array(P.length);
    tri.forEach(function (t) { for (var k = 0; k < 3; k++) { near[t[k]][t[(k + 1) % 3]] = 1; near[t[(k + 1) % 3]][t[k]] = 1; } });
    near = near.map(function (o, i) { var k = Object.keys(o).map(Number), s = 0; k.forEach(function (j) { s += Math.pow(P[i].x - P[j].x, 2) + Math.pow(P[i].y - P[j].y, 2); }); return { k: k, s: k.length ? s / k.length : 0 }; });
    for (var it = 0; it < 420; it++) for (i = 0; i < P.length; i++) { if (P[i].seam || !near[i].k.length) continue; var s = 0, q = near[i].k; for (j = 0; j < q.length; j++) s += h[q[j]]; s = s / q.length + near[i].s; h[i] += (s - h[i]) * 1.5; if (h[i] < 0) h[i] = 0; }
    var top = Math.max.apply(null, h), pos = [], uv = [];
    P.forEach(function (p, i) {
      var t = h[i] / top, z = deep * Math.pow(t, .4);
      if (folds) z += folds(p.x, p.y) * Math.min(1, t * 2.5);
      p.z = z;
    });
    for (it = 0; it < 8; it++) { // iron it, so the sides run smooth when it turns
      var was = P.map(function (p) { return p.z; });
      P.forEach(function (p, i) { var q = near[i].k, a = 0, w = 0; if (p.seam || !q.length) return; q.forEach(function (j) { if (P[j].seam) return; var k = 1 / (.02 + Math.hypot(P[j].x - p.x, P[j].y - p.y)); a += was[j] * k; w += k; }); if (w) p.z = was[i] * .5 + a / w * .5; });
    }
    P.forEach(function (p) { p.z *= side; pos.push(p.x, p.y, p.z); uv.push(p.x * .4 + .5, p.y * .4 + .5); });
    var ix = []; tri.forEach(function (t) { var A = P[t[0]], B = P[t[1]], C = P[t[2]], ccw = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) > 0; if (ccw === (side > 0)) ix.push(t[0], t[1], t[2]); else ix.push(t[0], t[2], t[1]); });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    var N = g.attributes.normal; P.forEach(function (p, i) { if (p.seam) N.setXYZ(i, p.nx, p.ny, 0); });
    g.rim = P.slice(0, n);
    return g;
  }
  // the part of a sheet the words go on: same shape a hair further out, with the print area mapped onto it
  function printed(g, z, side) {
    var c = g.clone(), p = c.attributes.position, N = c.attributes.normal, u = c.attributes.uv;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i);
      u.setXY(i, side > 0 ? (x - z[0]) / z[2] + .5 : (z[0] - x) / z[2] + .5, (y - z[1]) / z[3] + .5);
      p.setXYZ(i, x + N.getX(i) * .006, y + N.getY(i) * .006, p.getZ(i) + N.getZ(i) * .006);
    }
    return c;
  }
  function garment(o) {
    var key = o.key, c = parts[key];
    if (!c) c = parts[key] = { f: sheet(o.front, o.deep, 1, o.folds), b: sheet(o.back, o.deep * .9, -1, o.folds) };
    var sewn = function (back) {
      var k = (back ? 'mb' : 'mf') + (o.dye ? o.color : '');
      return c[k] || (c[k] = paint(1024, 1024, function (g, w) {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); if (o.dye) o.dye(g, w);
        g.setTransform(w * .4, 0, 0, -w * .4, w * .5, w * .5); o.stitch(g, back);
        if (o.band) { var n = o.neck[back ? 1 : 0]; both(g, curve([0, n - .078], [.255, n - .07], [.315, .845]), .3, .007); both(g, curve([0, n - .092], [.265, n - .084], [.328, .84]), .16, .004, [.014, .008]); }
      }));
    };
    var bump = weave().clone(); bump.repeat.set(34, 34); bump.needsUpdate = true;
    var cloth = function (back) { return mat({ color: o.dye ? '#ffffff' : o.color, map: sewn(back), bumpMap: bump, bumpScale: o.coarse || .0025, roughness: .93 }); }, G = group(mesh(c.f, cloth(false)), mesh(c.b, cloth(true)));
    if (o.tag) { var tag = at(mesh(new T.PlaneGeometry(.13, .085), mat({ color: '#f7f1e6', roughness: .7 })), 0, o.neck[1] - .085, -.075); tag.rotation.x = .12; G.add(tag); }
    // neckband
    if (o.band) {
      var rim = function (g) { return g.rim.filter(function (p) { return p.tag === 'neck'; }).sort(function (a, b) { return a.x - b.x; }); };
      var f = rim(c.f), b = rim(c.b).reverse(), ring = f.concat(b).map(function (p) { return v3(p.x * .99, p.y + .004, p.z * .97); });
      G.add(tube(ring.filter(function (p, i) { return i % 2 === 0; }), o.band, mat({ color: o.color, roughness: .95, bumpMap: bump, bumpScale: .003 }), true, 120));
    }
    return { g: G, c: c };
  }
  function line(g, pts, a, w, dash) { g.strokeStyle = 'rgba(40,28,20,' + a + ')'; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]); }
  function both(g, pts, a, w, dash) { line(g, pts, a, w, dash); line(g, pts.map(function (p) { return [-p[0], p[1]]; }), a, w, dash); }
  function curve(a, b, c) { for (var o = [], i = 0; i <= 16; i++) { var t = i / 16, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return o; }
  function thread(g, pts, hex, w, dash) { [1, -1].forEach(function (k) { g.strokeStyle = hex; g.lineWidth = w; g.setLineDash(dash || [.02, .009]); g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1]); }); g.stroke(); }); g.setLineDash([]); }
  // height of the cloth at a spot, for things that lie on it
  function onCloth(g, x, y) { var P = g.attributes.position, s = 0, w = 0; for (var i = 0; i < P.count; i++) { var d = Math.pow(P.getX(i) - x, 2) + Math.pow(P.getY(i) - y, 2); if (d < .02) { var k = 1 / (d + .0006); s += P.getZ(i) * k; w += k; } } return w ? s / w : 0; }
  function ribs(g, x0, x1, y0, y1) { for (var x = x0; x < x1; x += .018) line(g, [[x, y0], [x, y1]], .13, .006); }

  var TEE = function (neck) { return [
    { p: [[0, neck], [.2, neck + .01], [.25, .87]], open: 1, tag: 'neck' }, { p: [[.25, .87], [.46, .82], [.62, .73]] }, { p: [[.62, .73], [.78, .64], [1.02, .2]] },
    { p: [[1.02, .2], [.76, .06]], open: 1 }, { p: [[.76, .06], [.66, .2], [.575, .3]] }, { p: [[.575, .3], [.55, -.2], [.57, -.93]] }, { p: [[.57, -.93], [.3, -.98], [0, -.98]], open: 1 }]; };
  var SWEAT = function (neck) { return [
    { p: [[0, neck], [.18, neck + .01], [.23, .87]], open: 1, tag: 'neck' }, { p: [[.23, .87], [.46, .82], [.62, .72]] }, { p: [[.62, .72], [.86, .55], [.93, .1], [1.0, -.56]] }, { p: [[1.0, -.56], [.985, -.64], [.98, -.72]] },
    { p: [[.98, -.72], [.82, -.74]], open: 1 }, { p: [[.82, -.74], [.8, -.66], [.77, -.58]] }, { p: [[.77, -.58], [.73, 0], [.6, .26]] }, { p: [[.6, .26], [.6, -.2], [.62, -.76]] }, { p: [[.62, -.76], [.57, -.82], [.56, -.9]] }, { p: [[.56, -.9], [.3, -.93], [0, -.93]], open: 1 }]; };
  var ROBE = function (neck, deep) { return [
    { p: deep ? [[0, neck], [.14, .35], [.2, .87]] : [[0, neck], [.15, neck + .01], [.2, .87]], open: 1, tag: 'neck' }, { p: [[.2, .87], [.42, .83], [.58, .74]] }, { p: [[.58, .74], [.86, .5], [1.04, -.12]] },
    { p: [[1.04, -.12], [.74, -.24]], open: 1 }, { p: [[.74, -.24], [.66, .05], [.53, .22]] }, { p: [[.53, .22], [.42, -.08], [.58, -.6], [.64, -1.06]] }, { p: [[.64, -1.06], [.3, -1.1], [0, -1.1]], open: 1 }]; };
  var SUIT = function (neck, long) { return [
    { p: [[0, neck], [.19, neck + .01], [.25, .88]], open: 1, tag: 'neck' }, { p: [[.25, .88], [.38, .85], [.5, .76]] }].concat(long ? [
    { p: [[.5, .76], [.74, .55], [.98, -.12]] }, { p: [[.98, -.12], [.8, -.2]], open: 1 }, { p: [[.8, -.2], [.66, .16], [.48, .34]] }] : [
    { p: [[.5, .76], [.68, .64], [.84, .36]] }, { p: [[.84, .36], [.6, .22]], open: 1 }, { p: [[.6, .22], [.54, .3], [.48, .36]] }], [
    { p: [[.48, .36], [.45, -.1], [.54, -.5]] }, { p: [[.54, -.5], [.3, -.56], [.2, -.98]], open: 1 }, { p: [[.2, -.98], [.1, -1.01], [0, -1.01]] }]); };
  var JACKET = function (neck) { return [
    { p: [[0, neck], [.16, neck + .01], [.22, .87]], open: 1, tag: 'neck' }, { p: [[.22, .87], [.46, .83], [.66, .72]] }, { p: [[.66, .72], [.86, .54], [.95, .08], [1.03, -.56]] }, { p: [[1.03, -.56], [1.035, -.64], [1.04, -.72]] },
    { p: [[1.04, -.72], [.83, -.75]], open: 1 }, { p: [[.83, -.75], [.82, -.66], [.8, -.58]] }, { p: [[.8, -.58], [.75, 0], [.63, .24]] }, { p: [[.63, .24], [.6, -.2], [.61, -.6]] }, { p: [[.61, -.6], [.6, -.66], [.6, -.73]] }, { p: [[.6, -.73], [.3, -.75], [0, -.75]], open: 1 }]; };
  function creases(k) { return function (x, y) { var a = Math.abs(x); return k * (Math.sin(a * 9 - y * 7 + Math.sin(y * 5)) * .5 * Math.max(0, a - .1) + Math.sin(x * 11 + Math.sin(y * 3) * 2) * .45 * Math.max(0, -y - .15) + Math.sin(y * 13 + a * 4) * .3 * Math.max(0, .5 - Math.abs(y - .15)) * a); }; }

  // ---------- flowers, bows ----------
  function join(list) { // several surfaces as one, so they are drawn in one go
    var p = [], u = [], c = [], ix = [], n = 0, col = list[0].attributes.color;
    list.forEach(function (g) { var a = g.attributes, i; for (i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); u.push(a.uv.getX(i), a.uv.getY(i)); if (col) c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } for (i = 0; i < g.index.count; i++) ix.push(g.index.getX(i) + n); n += a.position.count; g.dispose(); });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); if (col) o.setAttribute('color', new T.Float32BufferAttribute(c, 3)); o.setIndex(ix); o.computeVertexNormals(); return o;
  }
  function tint(g, f) { var u = g.attributes.uv, c = []; for (var i = 0; i < u.count; i++) { var k = f(u.getX(i), u.getY(i)); c.push(k[0], k[1], k[2]); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
  function rose(hex, r) { // petals set in rings round a tight bud; the outer ones open and roll back at the lip
    var m = mat({ color: hex, roughness: .82, vertexColors: true }), all = [];
    [[3, .1, .16, .74, 1.3, 0], [3, .17, .27, .76, 1.1, .03], [4, .25, .42, .7, .95, .08], [5, .33, .62, .6, .78, .14], [5, .4, .82, .44, .76, .2], [6, .42, 1.0, .26, .66, .24]].forEach(function (L, ring) {
      for (var i = 0; i < L[0]; i++) (function (th, j) {
        all.push(tint(surface(function (u, v) {
          var a = (u - .5) * 2, wide = v < .55 ? .55 + .45 * Math.sin(v / .55 * PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((v - .55) / .453, 2.4)), .5), t = th + a * L[4] * wide, lip = Math.pow(Math.max(0, v - .62) / .38, 1.7) * (1 - .55 * a * a);
          var q = r * (L[1] * Math.min(1, v * 3) + (L[2] - L[1]) * Math.pow(v, 1.5) + L[5] * lip), y = r * (L[3] * v - .2 * ring * .25 - L[5] * lip * 1.1 + .025 * Math.sin(a * 4 + j) * v);
          return [Math.cos(t) * q, y - r * .12, Math.sin(t) * q];
        }, 12, 12), function (u, v) { var d = (.5 + .5 * Math.pow(v, .7)) * (.74 + .05 * ring) + (v > .88 ? .1 : 0); return [d, d * .97, d * .97]; }));
      })(i / L[0] * 2 * PI + ring * .7 + rnd() * .25, rnd() * 6);
    });
    return group(mesh(join(all), m));
  }
  function leaf(r) { // pointed, folded along its middle and bending down at the tip; runs along x
    var g = tint(surface(function (u, v) { var a = v * 2 - 1, w = .5 * r * Math.pow(Math.sin(PI * Math.pow(u, .72)), .85) * (1 + .05 * Math.sin(u * 46)), x = (u * 2 - 1) * r; return [x, r * (.16 * Math.abs(a) * Math.sin(PI * u) - .3 * u * u + .1), a * w]; }, 30, 8), function (u, v) { var a = Math.abs(v * 2 - 1), vein = a < .09 ? 1.35 : Math.abs(((u * 9 - a * 2.2) % 1 + 1) % 1 - .5) < .07 ? 1.2 : 1, d = vein * (.78 + .22 * a); return [d, d, d * .92]; });
    return mesh(g, mat({ color: '#4f7a45', roughness: .55, vertexColors: true }));
  }
  function bow(m, s) {
    var g = group();
    [-1, 1].forEach(function (k) {
      g.add(mesh(ribbon([[0, 0, .02], [k * .18, .14, .12], [k * .42, .17, .13], [k * .47, .02, .06], [k * .25, -.05, .05], [0, 0, .03]], .13), m));
      g.add(mesh(ribbon([[0, 0, .04], [k * .12, -.14, .06], [k * .2, -.32, .03], [k * .32, -.5, .025]], .11), m));
    });
    var knot = mesh(new T.SphereGeometry(.065, 16, 12), m); knot.scale.set(1, 1.15, .8); knot.position.z = .06; g.add(knot);
    g.scale.setScalar(s); return g;
  }
  function ribbon(pts, w) { // a flat band that follows a path; its width leans toward the viewer
    var c = new T.CatmullRomCurve3(pts.map(function (p) { return v3(p[0], p[1], p[2]); }));
    return surface(function (u, v) { var p = c.getPoint(u), t = c.getTangent(u), q = v3(-t.y * .55, t.x * .55, .8).normalize(), k = (v - .5) * w * (.55 + .45 * Math.sin(Math.min(1, u * 1.25) * PI * .5 + .2)); return [p.x + q.x * k, p.y + q.y * k, p.z + q.z * k]; }, 40, 4);
  }

  // gifts for the name bucket: a ball, story books, bath bombs, a bottle and shredded paper
  function goodies(G, y, skin) {
    var i, add = function (o, x, h, z, rx, ry, rz) { o.position.set(x, y + h, z); o.rotation.set(rx || 0, ry || 0, rz || 0); G.add(o); return o; }, plain = function (c, r) { return mat({ color: c, roughness: r || .6 }); };
    var bed = mesh(new T.SphereGeometry(1, 40, 14, 0, 2 * PI, 0, PI / 2), plain('#f4dfd9', .95)); bed.scale.set(.92, .16, .56); add(bed, 0, -.14, 0);
    var shreds = new T.InstancedMesh(new T.BoxGeometry(.2, .012, .022), plain('#f2c9c4', .9), 150), o = new T.Object3D();
    for (i = 0; i < 150; i++) { var a = rnd() * 7, r = Math.sqrt(rnd()); o.position.set(Math.cos(a) * r * .88, y - .02 + (1 - r) * .1 + rnd() * .05, Math.sin(a) * r * .52); o.rotation.set(rnd() - .5, rnd() * 6, rnd() - .5); o.updateMatrix(); shreds.setMatrixAt(i, o.matrix); } G.add(shreds);
    var book = function (c, d) { return group(mesh(new T.BoxGeometry(.5, .66, .07), [0, 1, 2, 3, 4, 5].map(function (f) { return f > 3 ? mat({ map: d, roughness: .55 }) : plain(f === 0 || f === 2 ? '#fbf6ec' : c); }))); };
    var cover = function (c, t, f) { var x = paint(256, 338, function (q, w, h) { q.fillStyle = c; q.fillRect(0, 0, w, h); q.fillStyle = t; f(q, w, h); }); x.mine = true; return x; };
    add(book('#8fb8cf', cover('#8fb8cf', '#fff6e4', function (q, w) { for (var i = 0; i < 7; i++) { q.beginPath(); q.arc(40 + i * 31, 120 + Math.sin(i * 2) * 40, 12 + i % 3 * 6, 0, 7); q.fill(); } q.fillRect(36, 226, w - 72, 16); q.fillRect(66, 258, w - 132, 12); })), -.56, .24, -.16, -.12, .16, .14);
    add(book('#e6a99f', cover('#f3c9bd', '#a5566b', function (q, w) { q.beginPath(); q.moveTo(w / 2, 200); q.bezierCurveTo(20, 110, 70, 40, w / 2, 96); q.bezierCurveTo(w - 70, 40, w - 20, 110, w / 2, 200); q.fill(); q.fillRect(50, 240, w - 100, 16); })), -.16, .26, -.3, -.16, -.06, -.05);
    var ball = mesh(new T.SphereGeometry(.3, 40, 28), (function () { var x = paint(256, 128, function (q, w, h) { ['#e9847c', '#fff8ee', '#edc45a', '#fff8ee', '#7fb3cf', '#fff8ee'].forEach(function (c, i) { q.fillStyle = c; q.fillRect(i * w / 6, 0, w / 6 + 1, h); }); }); x.mine = true; return mat({ map: x, roughness: .35 }); })()); add(ball, .14, .16, .14, .5, .4, .5);
    add(group(lathe([[0, -.3], [.12, -.3], [.13, -.28], [.13, .12], [.1, .17], [.1, .2]], plain('#a9c8e2', .35), 32), lathe([[.115, .19], [.115, .3], [.09, .33], [0, .33]], plain('#fffaf2', .5), 32)), .56, .22, -.18, -.06, 0, -.16);
    [[-.34, .05, .26, '#f6d8e0'], [-.66, .03, .12, '#cfe3dc'], [.5, .05, .22, '#e7d6f0'], [.76, .03, .04, '#f8e7b9'], [-.1, .03, .38, '#fdf3e6']].forEach(function (b) { add(mesh(new T.SphereGeometry(.125, 24, 18), plain(b[3], .92)), b[0], b[1], b[2]); });
    G.add(at((function () { var b = bow(mat({ color: '#d8b25c', roughness: .3, metalness: .25 }), .42); b.rotation.z = .2; return b; })(), .76, y + .2, .2));
  }

  // ---------- resin: a slab cut to shape, with the pour and everything set into it painted on ----------
  function slab(sh, deep, w, h, draw, o) { // the picture covers w x h around the middle; its edges run down the sides
    var g = new T.ExtrudeGeometry(sh, { depth: deep, bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: 3, curveSegments: 40 }), p = g.attributes.position, u = g.attributes.uv;
    for (var i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    g.translate(0, 0, -deep / 2);
    var seed = seedN, side = pic(300, true), face; seedN = seed; face = pic(1100, false);
    return mesh(g, [face, side].map(function (map) { return new T.MeshPhysicalMaterial(Object.assign({ map: map, roughness: .3, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .78, side: T.DoubleSide }, o)); }));
    function pic(H, bare) { var W = Math.round(H * w / h), t = paint(W, H, function (q) { var p = pen(q, W, H, H / h); if (bare) 'flakes pearl daisy bloom straw sprig butterfly shell spiral star shimmer'.split(' ').forEach(function (n) { p[n] = function () {}; }); draw(p); }); t.mine = true; return t; }
  }
  function mix6(a, b, t) { return '#' + mix(a, b, t).match(/\d+/g).map(function (n) { return ('0' + (+n).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = function (k) { var x = A >> k & 255, y = B >> k & 255; return Math.round(x + (y - x) * t); }; return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; }
  // small brushes; x and y run from the middle of the piece, in the same units as its shape
  function pen(q, W, H, k) {
    q.translate(W / 2, H / 2); q.lineCap = q.lineJoin = 'round';
    var w = W / k / 2, h = H / k / 2, dot = function (x, y, r, hex) { q.fillStyle = hex; q.beginPath(); q.arc(x * k, -y * k, r * k, 0, 7); q.fill(); };
    var spot = function (x, y, a, f) { q.save(); q.translate(x * k, -y * k); q.rotate(a || 0); q.scale(k, k); f(); q.restore(); };
    var soft = function (r) { q.shadowColor = 'rgba(30,15,20,.35)'; q.shadowBlur = r * k; q.shadowOffsetY = r * k * .4; };
    var me = {
      q: q, k: k, w: w, h: h,
      pour: function (top, bottom, from, to) { // one color melting into the other, with pearly swirls
        var g = q.createLinearGradient(0, -from * k, 0, -to * k); g.addColorStop(0, top); g.addColorStop(1, bottom); q.fillStyle = g; q.fillRect(-W / 2, -H / 2, W, H);
        for (var i = 0; i < 90; i++) {
          var x = (rnd() - .5) * 2 * w, y = from + (to - from) * (rnd() * 1.1 - .05), up = rnd() < .5; q.strokeStyle = up ? top : bottom; q.globalAlpha = .05 + rnd() * .07; q.lineWidth = (.02 + rnd() * .11) * k; q.beginPath(); q.moveTo(x * k, -y * k);
          for (var j = 0; j < 3; j++) { var a = x, b = y; x += (rnd() - .5) * .5; y += (rnd() - .5) * .5; q.quadraticCurveTo((a + (rnd() - .5) * .3) * k, -(b + (rnd() - .5) * .3) * k, x * k, -y * k); } q.stroke();
        }
        for (i = 0; i < 46; i++) { q.strokeStyle = '#fff'; q.globalAlpha = .06 + rnd() * .1; q.lineWidth = (.003 + rnd() * .009) * k; x = (rnd() - .5) * 2 * w; y = (rnd() - .5) * 2 * h; q.beginPath(); q.moveTo(x * k, -y * k); q.bezierCurveTo((x + .2 * rnd()) * k, -(y + .25) * k, (x - .2) * k, -(y + .1) * k, (x + (rnd() - .5) * .5) * k, -(y + .4) * k); q.stroke(); }
        q.globalAlpha = 1;
      },
      shimmer: function (n, hex) { for (var i = 0; i < n; i++) { q.globalAlpha = .15 + rnd() * .5; dot((rnd() - .5) * 2 * w, (rnd() - .5) * 2 * h, .0015 + rnd() * .003, hex); } q.globalAlpha = 1; },
      flakes: function (n, where, size, tones) { // bits of leaf
        tones = tones || ['#c99a35', '#e6c068', '#a87b22', '#f6e2a4', '#d8ab48'];
        for (var i = 0, t = 0; i < n && t < n * 30; t++) { var x = (rnd() - .5) * 2 * w, y = (rnd() - .5) * 2 * h, r = (size || .02) * (.35 + rnd() * rnd() * 1.5); if (rnd() > where(x, y)) continue; i++; q.fillStyle = tones[rnd() * tones.length | 0]; q.beginPath(); for (var j = 0, a = rnd() * 6; j < 5; j++) { var b = r * (.5 + rnd() * .7); q.lineTo((x + Math.cos(a) * b) * k, -(y + Math.sin(a) * b) * k); a += 1.25; } q.fill(); }
      },
      pearl: function (x, y, r) { spot(x, y, 0, function () { q.fillStyle = 'rgba(40,20,40,.25)'; q.beginPath(); q.arc(r * .2, r * .35, r * 1.1, 0, 7); q.fill(); var g = q.createRadialGradient(-r * .35, -r * .4, r * .05, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#fbf3ec'); g.addColorStop(.8, '#d9c8c0'); g.addColorStop(1, '#b5a29c'); q.fillStyle = g; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); }); },
      daisy: function (x, y, r, hex, eye, n) { spot(x, y, rnd() * 3, function () { n = n || 15; soft(.012); for (var i = 0; i < n; i++) { q.save(); q.rotate(i / n * 2 * PI + (rnd() - .5) * .12); q.fillStyle = i % 2 ? hex : mix(hex, '#8f7f9a', .12); q.beginPath(); q.ellipse(0, -r * .62, r * .13, r * .4, 0, 0, 7); q.fill(); q.restore(); } q.shadowColor = 'transparent'; q.fillStyle = eye || '#e2ae2e'; q.beginPath(); q.arc(0, 0, r * .26, 0, 7); q.fill(); for (i = 0; i < 26; i++) { q.fillStyle = i % 2 ? '#f6d36a' : '#b57f16'; q.beginPath(); q.arc((rnd() - .5) * r * .4, (rnd() - .5) * r * .4, r * .03, 0, 7); q.fill(); } }); },
      bloom: function (x, y, r, hex, a) { // a pressed blossom: four thin, veined petals
        spot(x, y, a === undefined ? rnd() * 3 : a, function () { for (var i = 0; i < 4; i++) { q.save(); q.rotate(i * PI / 2); var g = q.createRadialGradient(0, 0, 0, 0, -r * .5, r * .75); g.addColorStop(0, mix(hex, '#3a1230', .35)); g.addColorStop(.45, hex); g.addColorStop(1, mix(hex, '#ffffff', .25)); q.fillStyle = g; q.globalAlpha = .88; q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(-r * .75, -r * .35, -r * .55, -r * 1.1, 0, -r * .95); q.bezierCurveTo(r * .55, -r * 1.1, r * .75, -r * .35, 0, 0); q.fill(); q.globalAlpha = .25; q.strokeStyle = mix(hex, '#3a1230', .5); q.lineWidth = r * .018; for (var j = -2; j < 3; j++) { q.beginPath(); q.moveTo(0, -r * .08); q.quadraticCurveTo(j * r * .12, -r * .5, j * r * .2, -r * .85); q.stroke(); } q.restore(); } q.globalAlpha = 1; q.fillStyle = '#e9d9a0'; q.beginPath(); q.arc(0, 0, r * .08, 0, 7); q.fill(); });
      },
      straw: function (x, y, r, hex) { spot(x, y, rnd() * 3, function () { soft(.012); for (var c = 3; c > 0; c--) for (var i = 0; i < 16; i++) { q.save(); q.rotate(i / 16 * 2 * PI + c * .2); q.fillStyle = mix(hex, c === 3 ? '#fff4ea' : '#4a0f24', c === 3 ? .35 : .1 * (3 - c)); q.beginPath(); q.ellipse(0, -r * .26 * c, r * .1, r * .2, 0, 0, 7); q.fill(); q.restore(); } q.shadowColor = 'transparent'; q.fillStyle = '#d98a2b'; q.beginPath(); q.arc(0, 0, r * .24, 0, 7); q.fill(); }); },
      sprig: function (x, y, len, a, hex, bud) { spot(x, y, a, function () { q.strokeStyle = hex; q.lineWidth = len * .012; for (var i = 0; i < 9; i++) { var t = i / 9 * len, d = i % 2 ? 1 : -1; q.beginPath(); q.moveTo(0, -t); q.quadraticCurveTo(d * len * .06, -t - len * .05, d * len * .15, -t - len * .17); q.stroke(); for (var j = 0; j < 5; j++) { q.fillStyle = bud ? mix(bud, '#ffffff', rnd() * .3) : mix(hex, '#dfe8c8', rnd() * .5); q.beginPath(); q.ellipse(d * len * (.05 + j * .025) + (rnd() - .5) * len * .03, -t - len * (.05 + j * .032), len * (bud ? .026 : .012), len * .024, d * .6, 0, 7); q.fill(); } } q.beginPath(); q.moveTo(0, len * .12); q.lineTo(0, -len); q.stroke(); }); },
      butterfly: function (x, y, r, hex, a) {
        spot(x, y, a, function () { soft(.02); [-1, 1].forEach(function (d) { q.save(); q.scale(d, 1); var wing = function (f) { q.beginPath(); f(); q.closePath(); q.fillStyle = '#2b2229'; q.fill(); q.shadowColor = 'transparent'; q.save(); q.translate(r * .05, 0); q.scale(.84, .84); q.beginPath(); f(); q.closePath(); var g = q.createRadialGradient(0, 0, 0, 0, 0, r * 1.1); g.addColorStop(0, mix(hex, '#ffffff', .55)); g.addColorStop(1, hex); q.fillStyle = g; q.fill(); q.restore(); };
          wing(function () { q.moveTo(0, 0); q.bezierCurveTo(r * .2, -r * .7, r * .8, -r * 1.0, r * 1.05, -r * .78); q.bezierCurveTo(r * 1.1, -r * .4, r * .8, -r * .05, 0, r * .05); });
          wing(function () { q.moveTo(0, 0); q.bezierCurveTo(r * .6, -r * .05, r * .95, r * .25, r * .7, r * .62); q.bezierCurveTo(r * .5, r * .9, r * .12, r * .6, 0, r * .1); });
          q.strokeStyle = 'rgba(43,34,41,.5)'; q.lineWidth = r * .018; [[.8, -.7], [.95, -.45], [.7, -.2], [.65, .35], [.4, .6]].forEach(function (v) { q.beginPath(); q.moveTo(0, 0); q.lineTo(v[0] * r, v[1] * r); q.stroke(); }); q.restore(); });
          q.fillStyle = '#2b2229'; q.beginPath(); q.ellipse(0, r * .06, r * .05, r * .32, 0, 0, 7); q.fill(); q.strokeStyle = '#2b2229'; q.lineWidth = r * .022; [-1, 1].forEach(function (d) { q.beginPath(); q.moveTo(0, -r * .2); q.quadraticCurveTo(d * r * .08, -r * .5, d * r * .24, -r * .6); q.stroke(); }); });
      },
      shell: function (x, y, r, a, hex) { spot(x, y, a, function () { hex = hex || '#f1dcc6'; soft(.014); q.fillStyle = hex; q.beginPath(); q.moveTo(-r * .2, r * .8); q.lineTo(r * .2, r * .8); q.bezierCurveTo(r * .9, r * .3, r * 1.15, -r * .4, r * .6, -r * .75); for (var i = 1; i < 6; i++) { var t = -.6 * r * (i - 3) / 3; q.quadraticCurveTo(t + r * .12, -r * (1.08 - Math.abs(i - 3) * .05), t - r * .1, -r * .86); } q.bezierCurveTo(-r * 1.15, -r * .4, -r * .9, r * .3, -r * .2, r * .8); q.fill(); q.shadowColor = 'transparent'; for (i = -4; i < 5; i++) { q.strokeStyle = i % 2 ? 'rgba(150,95,70,.5)' : 'rgba(255,255,255,.75)'; q.lineWidth = r * .05; q.beginPath(); q.moveTo(i * r * .03, r * .74); q.quadraticCurveTo(i * r * .2, r * .1, i * r * .18, -r * .82); q.stroke(); } }); },
      spiral: function (x, y, r, a) { spot(x, y, a, function () { soft(.012); for (var i = 0; i < 7; i++) { q.fillStyle = i % 2 ? '#c98f63' : '#f0dcc4'; q.beginPath(); q.ellipse(0, r * (.7 - i * .24), r * (.5 - i * .065), r * .2, .18, 0, 7); q.fill(); q.shadowColor = 'transparent'; } }); },
      star: function (x, y, r, a, hex) { spot(x, y, a, function () { soft(.014); q.fillStyle = hex || '#ead6ae'; q.beginPath(); for (var i = 0; i < 10; i++) { var b = i * PI / 5, R = i % 2 ? r * .34 : r; q.lineTo(Math.sin(b) * R, -Math.cos(b) * R); } q.closePath(); q.lineWidth = r * .14; q.strokeStyle = hex || '#ead6ae'; q.stroke(); q.fill(); q.shadowColor = 'transparent'; for (i = 0; i < 5; i++) for (var j = 1; j < 7; j++) { b = i * 2 * PI / 5; q.fillStyle = 'rgba(140,100,50,.45)'; q.beginPath(); q.arc(Math.sin(b) * r * j * .14, -Math.cos(b) * r * j * .14, r * .03, 0, 7); q.fill(); } }); }
    };
    return me;
  }
  function pearls(list, r, z) { var m = new T.InstancedMesh(new T.SphereGeometry(r, 16, 12), mat({ color: '#fbf1ea', roughness: .22, envMapIntensity: 1.3 }), list.length), M = new T.Matrix4(); list.forEach(function (p, i) { M.setPosition(p[0], p[1], z); m.setMatrixAt(i, M); }); return m; }
  function roundRect(sh, w, h, r) { sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h); return sh; }
  function glitter(hex) { var t = paint(256, 256, function (g, w) { g.fillStyle = hex; g.fillRect(0, 0, w, w); for (var i = 0; i < 5200; i++) { g.fillStyle = i % 9 ? 'rgba(0,0,0,' + (.1 + rnd() * .3) + ')' : 'rgba(255,255,255,' + (.5 + rnd() * .5) + ')'; g.fillRect(rnd() * w, rnd() * w, 2, 2); } }, true); t.repeat.set(5, 4); t.mine = true; return mat({ map: t, bumpMap: t, bumpScale: .006, roughness: .5, metalness: .25 }); }

  // ---------- the pieces ----------
  // each returns { g: group, zones: [{ geo, px: [w, h], only, turn }] , view } ; zones are where the words go
  var PIECES = {
    tee: function (s) {
      var k = garment({ key: 'tee', front: TEE(.68), back: TEE(.82), deep: .27, color: s.color, band: .017, neck: [.68, .82], tag: 1, folds: creases(.07), stitch: function (g) {
        both(g, [[.625, .735], [.6, .55], [.575, .3]], .22, .007); both(g, [[.96, .255], [.71, .11]], .2, .005, [.016, .009]); line(g, [[-.6, -.905], [0, -.94], [.6, -.905]], .2, .005, [.016, .009]);
      } });
      return shirtZones(k, s, { front: [0, .2, .78, .62], chest: [.25, .42, .3, .24], back: [0, .25, .82, .74] });
    },
    sweat: function (s) {
      var k = garment({ key: 'sweat', front: SWEAT(.7), back: SWEAT(.82), deep: .31, color: s.color, band: .024, neck: [.7, .82], tag: 1, folds: creases(.11), stitch: function (g) {
        both(g, [[.625, .725], [.63, .5], [.6, .26]], .22, .008); line(g, [[-.64, -.77], [0, -.8], [.64, -.77]], .3, .008); ribs(g, -.64, .64, -.8, -1);
        ribs(g, .76, 1.03, -.6, -.8); ribs(g, -1.03, -.76, -.6, -.8); both(g, [[.75, -.59], [1.02, -.575]], .3, .008); if (!arguments[1]) line(g, [[-.07, .615], [0, .5], [.07, .615]], .2, .006);
      } });
      return shirtZones(k, s, { front: [0, .17, .84, .6], chest: [.27, .42, .3, .24], back: [0, .22, .84, .66] });
    },
    robe: function (s) {
      var k = garment({ key: 'robe', front: ROBE(-.12, 1), back: ROBE(.83), deep: .27, color: s.color, folds: creases(.16), stitch: function (g) {
        both(g, [[.585, .745], [.58, .5], [.53, .22]], .16, .006); line(g, [[.02, -.1], [.07, -.6], [.1, -1.1]], .34, .009); both(g, [[1.0, -.04], [.73, -.15]], .16, .005);
      } });
      var satin = mat({ color: s.color, roughness: .42 }), sash = mat({ color: s.color, roughness: .36 }), f = k.c.f.rim.filter(function (p) { return p.tag === 'neck'; }).sort(function (a, b) { return a.x - b.x; }), b = k.c.b.rim.filter(function (p) { return p.tag === 'neck'; }).sort(function (a, b) { return b.x - a.x; });
      var collar = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(f.concat(b).filter(function (p, i) { return i % 2 === 0; }).map(function (p) { return v3(p.x, p.y, p.z + (p.z > 0 ? .012 : 0)); }), true), 140, .036, 8, true), satin); k.g.add(collar);
      // belt: follows the waist all round
      var ring = [], fp = k.c.f.attributes.position, bp = k.c.b.attributes.position, deepAt = function (P, x) { var m = 9, z = 0; for (var i = 0; i < P.count; i++) { var d = Math.hypot(P.getX(i) - x, P.getY(i) + .12); if (d < m) { m = d; z = P.getZ(i); } } return z; };
      for (var i = -9; i <= 9; i++) ring.push([i / 9 * .525, deepAt(fp, i / 9 * .44) + .05]);
      ring[9][1] = ring[8][1];
      for (i = 8; i >= -8; i--) ring.push([i / 9 * .525, deepAt(bp, i / 9 * .44) - .05]);
      var rc = new T.CatmullRomCurve3(ring.map(function (p) { return v3(p[0], 0, p[1]); }), true);
      k.g.add(mesh(surface(function (u, v) { var p = rc.getPoint(u % 1); return [p.x, -.12 + (v - .5) * .1, p.z]; }, 90, 2), sash));
      sash.color.multiplyScalar(.84); var tie = bow(sash, .5); tie.position.set(.03, -.12, .33); k.g.add(tie);
      k.c.f.computeBoundingBox();
      return shirtZones(k, s, { front: [.33, .42, .3, .24], chest: [.3, .42, .28, .24], back: [0, .36, .74, .6] });
    },
    mug: function (s) {
      var m = mat({ color: s.color, roughness: .2 }), R = .62, g = group(lathe([[0, -.72], [.5, -.72], [.56, -.71], [.6, -.67], [R, -.6], [R, .68], [.615, .71], [.6, .72], [.585, .71], [.575, .68], [.57, -.56], [.52, -.62], [0, -.63]], m));
      var h = tube([v3(.58, .44, 0), v3(.8, .47, 0), v3(.98, .32, 0), v3(1.02, .02, 0), v3(.93, -.3, 0), v3(.74, -.46, 0), v3(.58, -.44, 0)], .075, m, false, 60); h.scale.z = 1.35; g.add(h); g.position.x = -.16;
      var z = function (c) { return band(R + .004, R + .004, -.5, .56, c, 1.9); }, out = [{ geo: z(0), px: [1024, 900] }];
      if (/Both/.test(s.place)) out.push({ geo: z(PI), px: [1024, 900] });
      return { g: group(g), zones: out, into: g, view: [.28, .16] };
    },
    bottle: function (s) { // straight-sided, push-button lid and a big carry loop
      var dark = /26221f|26324d/i.test(s.color), lids = { '#edc45a': ['#b9bfe3', '#b7cdbd'], '#ffffff': ['#a9c8e2', '#d5e3dc'], '#cdb5dd': ['#8f979e', '#8f979e'] }[s.color] || (dark ? ['#4b4a4d', '#3b3a3d'] : ['#8f979e', '#a8aeb3']);
      var m = mat({ color: s.color, roughness: .46 }), steel = mat({ color: '#d9d6d1', metalness: .95, roughness: .26 }), lid = mat({ color: lids[0], roughness: .48 }), base = mat({ color: lids[1], roughness: .48 }), r0 = .315, r1 = .385, y0 = -1.03, y1 = .5, at1 = function (y) { return r0 + (r1 - r0) * (y - y0) / (y1 - y0); };
      var g = group(lathe([[0, y0], [r0 - .05, y0], [r0 - .012, y0 + .012], [r0, y0 + .05], [r1, y1], [r1, y1 + .01]], m), lathe([[r1 - .012, y1 + .006], [r1 - .012, y1 + .05]], steel), lathe([[r1, y1 + .045], [r1 + .012, y1 + .06], [r1 + .008, y1 + .16], [r1 - .02, y1 + .19], [.27, y1 + .2], [0, y1 + .2]], base));
      var cap = lathe([[.262, .68], [.262, .8], [.25, .86], [.2, .89], [0, .895]], lid); cap.scale.set(1, 1, .92); g.add(cap, at(mesh(new T.BoxGeometry(.15, .12, .05), lid), 0, .63, .385), at(mesh(new T.BoxGeometry(.1, .012, .01), mat({ color: '#ffffff', roughness: .5 })), 0, .66, .412));
      [-1, 1].forEach(function (k) { var h = mesh(new T.CylinderGeometry(.055, .055, .06, 20), lid); h.rotation.z = PI / 2; h.position.set(k * .41, .6, 0); g.add(h); });
      var loop = tube([v3(-.43, .6, 0), v3(-.44, .82, 0), v3(-.36, 1.03, 0), v3(-.2, 1.1, 0), v3(.2, 1.1, 0), v3(.36, 1.03, 0), v3(.44, .82, 0), v3(.43, .6, 0)], .024, lid); loop.scale.z = 2.1; g.add(loop);
      g.scale.setScalar(.97);
      return { g: group(g), into: g, zones: [/Across/.test(s.place) ? { geo: band(at1(-.55) + .004, at1(.2) + .004, -.55, .2, 0, 2.0), px: [1024, 900] } : { geo: band(at1(-.9) + .004, at1(.44) + .004, -.9, .44, 0, 1.25), px: [1400, 460], up: true }], view: [.3, .1] };
    },
    glass: function (s) { // tulip bowl; the stem can be dipped in glitter, like the studio's own
      var m = mat({ color: '#9fb0b6', roughness: .04, metalness: .2, transparent: true, opacity: .24, depthWrite: false, envMapIntensity: 2.4 }), rim = mat({ color: '#b9c6ca', roughness: .05, metalness: .4, transparent: true, opacity: .7, envMapIntensity: 2 });
      var dip = /glitter/.test(s.style) ? glitter(/Black/.test(s.style) ? '#26242a' : /Rose/.test(s.style) ? '#d99a8c' : '#cda349') : null;
      var wall = new T.SplineCurve([[.045, -.2], [.25, -.1], [.42, .12], [.475, .4], [.455, .72], [.415, 1.03]].map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(44).map(function (p) { return [p.x, p.y]; });
      var g = group(lathe(wall, m), lathe([[.05, -.2], [.042, -.26], [.03, -.36], [.027, -.6], [.034, -.84], [.07, -.95], [.25, -1.0], [.45, -1.03], [.45, -1.045], [0, -1.045]], dip || mat({ color: '#9fb0b6', roughness: .04, metalness: .3, transparent: true, opacity: .36, depthWrite: false, envMapIntensity: 2.2 })));
      var ring = mesh(new T.TorusGeometry(.415, .007, 8, 64), rim); ring.rotation.x = PI / 2; ring.position.y = 1.03; g.add(ring);
      if (!dip) { var foot = mesh(new T.TorusGeometry(.45, .008, 8, 64), rim); foot.rotation.x = PI / 2; foot.position.y = -1.037; g.add(foot); }
      // a little something in the glass, so the words show
      var w = wall.filter(function (p) { return p[1] < .2; }).map(function (p) { return [p[0] * .965, p[1] + .008]; }); w.push([0, w[w.length - 1][1]]);
      g.add(lathe(w, mat({ color: /Rose/.test(s.style) ? '#e9a79b' : '#ecd9a0', roughness: .12, transparent: true, opacity: .6 })));
      var c = new T.SplineCurve(wall.map(function (p) { return new T.Vector2(p[0], p[1]); }));
      return { g: group(g), into: g, zones: [{ geo: surface(function (u, v) { var p = c.getPoint(.42 + v * .48), a = (u - .5) * 1.9; return [Math.sin(a) * (p.x + .006), p.y, Math.cos(a) * (p.x + .006)]; }, 40, 20), px: [1024, 800] }], view: [.2, .12] };
    },
    bucket: function (s) { // the oval party tub: rolled lip with a grip at each end, ribs near the top and the foot
      var m = mat({ color: s.color, roughness: .3, metalness: .08 }), B = -.72, H = 1.24, top = B + H, wide = function (v) { return .74 + .3 * v; }, deep = function (v) { return .5 + .18 * v; };
      var groove = function (v) { return [.1, .135, .79, .825, .86].reduce(function (a, c) { return a + .011 * Math.exp(-Math.pow((v - c) / .011, 2)); }, 0); };
      var wall = function (a, v, o) { var c = Math.sin(a), q = Math.cos(a), e = .74, x = Math.sign(c) * Math.pow(Math.abs(c), e), z = Math.sign(q) * Math.pow(Math.abs(q), e), r = groove(v) + (o || 0), up = .07 * x * x * v * v; return [x * (wide(v) + r), B + H * v + up, z * (deep(v) + r)]; };
      var g = group(mesh(surface(function (u, v) { return wall(u * 2 * PI, v); }, 120, 110), m), mesh(surface(function (u, v) { return wall(u * 2 * PI, v, -.022); }, 90, 4), m)), lip = [], foot = new T.Shape(), i, p;
      for (i = 0; i < 90; i++) { p = wall(i / 90 * 2 * PI, 1, .012); lip.push(v3(p[0], p[1], p[2])); p = wall(i / 90 * 2 * PI, 0); foot[i ? 'lineTo' : 'moveTo'](p[0], p[2]); }
      g.add(tube(lip, .026, m, true, 200)); var fl = mesh(new T.ShapeGeometry(foot), m); fl.rotation.x = PI / 2; fl.position.y = B + .004; g.add(fl);
      [-1, 1].forEach(function (k) { var grip = surface(function (u, v) { var a = (u - .5) * 2, w = Math.sqrt(Math.max(0, 1 - a * a)); return [k * (1.05 + .13 * w * v), top + .075 - .03 * v, a * .3]; }, 24, 4); g.add(mesh(grip, m), tube([-1, -.8, -.4, 0, .4, .8, 1].map(function (a) { return v3(k * (1.05 + .13 * Math.sqrt(1 - a * a)), top + .045, a * .3); }), .02, m)); });
      var G = group(g);
      if (/Filled/.test(s.style)) goodies(G, top, s.color);
      return { g: G, into: g, zones: [{ geo: surface(function (u, v) { var t = (u - .5) * 1.66; return wall(Math.sign(t) * Math.asin(Math.pow(Math.abs(t), 1 / .74)), .2 + v * .54, .006); }, 60, 20), px: [1300, 620] }], view: [.24, .2], fit: 1.02 };
    },
    pouch: function (s) { // quilted velvet: a flat front panel, wide rows of stitching, corners folded in
      var W = 1.06, H = .47, D = .29, f = function (x, y, k) {
        var a = Math.abs(x), t = Math.max(0, (a - .76) / .24), h = 1 - .46 * t, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), 5)), .5), d = 1 - .88 * Math.pow(t, 1.25), sag = .014 * Math.sin(x * 5 + 1) * (1 - y * y);
        return [x * W, (y * H + sag) * h, k * D * e * d * (1 - .16 * y)];
      };
      var gx = [.12, .36, .6, .88], gy = [.2, .5, .8], nap = function (g, w, h, a) { for (var i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(30,20,40,' + a + ')' : 'rgba(255,255,255,' + a * 4 + ')'; var x = rnd() * w, y = rnd() * h; g.fillRect(x, y, 1.5 + rnd() * 2, 5 + rnd() * 16); } };
      var map = paint(1400, 640, function (g, w, h) {
        g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); nap(g, w, h, .045);
        for (var i = 0; i < 26; i++) { var x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 130, q = g.createRadialGradient(x, y, 0, x, y, r), up = i % 2; q.addColorStop(0, up ? 'rgba(255,255,255,.3)' : 'rgba(40,25,60,.07)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } // brushed patches
        var sew = function (x0, y0, x1, y1) { g.strokeStyle = 'rgba(40,28,48,.2)'; g.lineWidth = 6; g.setLineDash([]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.6; g.setLineDash([13, 7]); g.stroke(); };
        gy.forEach(function (y) { sew(0, h * y, w, h * y); }); gx.forEach(function (x) { sew(w * x, 0, w * x, h); });
      }), puff = paint(700, 320, function (g, w, h) {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); nap(g, w, h, .03); var dip = function (x0, y0, x1, y1) { for (var n = 7; n > 0; n--) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = n * 2.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
        gy.forEach(function (y) { dip(0, h * y, w, h * y); }); gx.forEach(function (x) { dip(w * x, 0, w * x, h); });
      });
      map.mine = true; var m = new T.MeshPhysicalMaterial({ color: lin(s.color), map: map, bumpMap: puff, bumpScale: .007, roughness: .9, sheen: lin(mix6(s.color, '#ffffff', .35)), side: T.DoubleSide }), g = group(), face = function (k) { return surface(function (u, v) { return f(u * 2 - 1, v * 2 - 1, k); }, 90, 34); };
      g.add(mesh(face(1), m), mesh(face(-1), m));
      var gold = mat({ color: '#c6a65a', metalness: .9, roughness: .3 }), tape = mat({ color: mix6(s.color, '#2a2030', .18), roughness: .9 }), top = [v3(-.98, .285, 0), v3(-.8, .455, 0), v3(-.4, .478, 0), v3(.4, .478, 0), v3(.8, .455, 0), v3(.98, .285, 0)];
      g.add(tube(top, .03, tape), tube(top.map(function (p) { return v3(p.x, p.y + .024, 0); }), .012, gold));
      var pull = mesh(new T.TorusGeometry(.036, .01, 8, 24), gold); pull.position.set(.97, .31, .05); g.add(pull, at(mesh(new T.BoxGeometry(.04, .13, .014), gold), 1.0, .22, .09));
      [-1, 1].forEach(function (k) { var tab = mesh(new T.BoxGeometry(.05, .15, .12), m); g.add(at(tab, k * 1.05, .02, 0)); });
      return { g: g, into: g, zones: [{ geo: surface(function (u, v) { var p = f((u - .5) * 1.5, (v - .5) * 1.46, 1); return [p[0], p[1], p[2] + .008]; }, 40, 24), px: [1300, 560], l2h: .28 }], view: [.3, .16], fit: 1.04 };
    },
    pillow: function (s) {
      var f = function (x, y, k) { return [x * .95 * (1 - .075 * (1 - y * y)), y * .95 * (1 - .075 * (1 - x * x)), k * .34 * Math.pow(Math.max(0, (1 - x * x) * (1 - y * y)), .42)]; };
      var b = weave().clone(); b.repeat.set(26, 26); b.needsUpdate = true;
      var m = mat({ color: s.color, roughness: .9, bumpMap: b, bumpScale: .003 }), sf = function (k) { return surface(function (u, v) { return f(-Math.cos(u * PI), -Math.cos(v * PI), k); }, 48, 48); }, edge = [], i;
      for (i = 0; i < 60; i++) { var t = i / 15, q = t % 1 * 2 - 1, p = t < 1 ? f(q, 1, 1) : t < 2 ? f(1, -q, 1) : t < 3 ? f(-q, -1, 1) : f(-1, q, 1); edge.push(v3(p[0], p[1], 0)); }
      var g = group(mesh(sf(1), m), mesh(sf(-1), m), tube(edge, .014, m, true, 240));
      return { g: g, into: g, zones: [{ geo: surface(function (u, v) { var p = f((u - .5) * 1.34, (v - .5) * 1.24, 1); return [p[0], p[1], p[2] + .006]; }, 30, 30), px: [1100, 1000] }], view: [.38, .1] };
    },
    canvas: function (s) {
      var w = mat({ color: '#ffffff', map: wood('#c79a68', '#6b4322'), roughness: .7 }), b = weave().clone(); b.repeat.set(18, 20); b.needsUpdate = true;
      var c = mesh(new T.BoxGeometry(1.34, 1.16, .07), mat({ color: s.color, roughness: .9, bumpMap: b, bumpScale: .004 })), g = group(), pole = function (a, z) { var d = z.clone().sub(a), p = mesh(new T.CylinderGeometry(.024, .03, d.length(), 10), w); p.position.copy(a).addScaledVector(d, .5); p.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); return p; };
      var top = group(c, at(mesh(new T.BoxGeometry(1.0, .05, .18), w), 0, -.61, .04)); top.rotation.x = -.13; top.position.set(0, .28, .06); g.add(top);
      g.add(pole(v3(-.62, -1.05, .2), v3(-.08, 1.06, -.12)), pole(v3(.62, -1.05, .2), v3(.08, 1.06, -.12)), pole(v3(0, -1.05, -.62), v3(0, 1.0, -.14)));
      var art = paint(1024, 886, function (q, W, H) { // the kind of line drawing that comes ready to color
        q.strokeStyle = '#2b2420'; q.lineWidth = 6; q.lineCap = q.lineJoin = 'round';
        [[120, 250, 1], [200, 160, 1], [905, 250, -1], [825, 160, -1]].forEach(function (b) { q.beginPath(); q.ellipse(b[0], b[1], 52, 64, 0, 0, 7); q.stroke(); q.beginPath(); q.moveTo(b[0], b[1] + 64); q.bezierCurveTo(b[0] + 20 * b[2], b[1] + 200, b[0] - 20 * b[2], b[1] + 260, W / 2 - 360 * b[2], 620); q.stroke(); q.beginPath(); q.arc(b[0] - 14, b[1] - 18, 20, 3, 4.4); q.stroke(); });
        for (var i = 0; i < 9; i++) { var x = 110 + i * 100, y = 790 + (i % 2) * 16; q.beginPath(); for (var k = 0; k < 11; k++) { var r = k % 2 ? 12 : 28, a = k * PI / 5 - PI / 2; q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } q.stroke(); }
      });
      if (!/Only/.test(s.style)) top.add(at(mesh(new T.PlaneGeometry(1.34, 1.16), new T.MeshBasicMaterial({ map: art, transparent: true })), 0, 0, .037));
      return { g: g, into: top, zones: [{ geo: new T.PlaneGeometry(.86, .66).translate(0, .04, .04), px: [1100, 844] }], view: [.3, .08] };
    },
    topper: function (s) {
      var ice = mat({ color: s.color, roughness: .55 }), gold = mat({ color: '#c6a65a', metalness: .85, roughness: .3 }), g = group(), R = .74;
      g.add(lathe([[0, -.28], [R - .06, -.28], [R - .02, -.3], [R, -.35], [R, -.84], [0, -.84]], ice));
      g.add(lathe([[0, -.84], [.92, -.84], [.94, -.855], [.92, -.87], [.2, -.89], [.12, -.95], [.14, -1.02], [.36, -1.06], [0, -1.06]], mat({ color: '#fffaf2', roughness: .25 }))); var rr = mesh(new T.TorusGeometry(.935, .012, 8, 80), gold); rr.rotation.x = PI / 2; rr.position.y = -.855; g.add(rr);
      var pearl = new T.InstancedMesh(new T.SphereGeometry(.042, 14, 10), ice, 108), M = new T.Matrix4(), i, a;
      for (i = 0; i < 56; i++) { a = i / 56 * 2 * PI; M.setPosition(Math.cos(a) * (R + .01), -.81, Math.sin(a) * (R + .01)); pearl.setMatrixAt(i, M); }
      for (i = 0; i < 52; i++) { a = i / 52 * 2 * PI; M.setPosition(Math.cos(a) * (R - .05), -.275, Math.sin(a) * (R - .05)); pearl.setMatrixAt(56 + i, M); } g.add(pearl);
      [[-.5, .2, '#d9a79d'], [-.36, .34, '#f6ebe0'], [.5, .24, '#d9a79d']].forEach(function (r) { var q = rose(r[2], .12); q.position.set(r[0], -.2, r[1]); q.rotation.x = .5; g.add(q); var l = leaf(.1); l.position.set(r[0] + .11, -.25, r[1] + .06); l.rotation.y = .6; g.add(l); });
      [-.3, .3].forEach(function (x) { g.add(at(mesh(new T.CylinderGeometry(.011, .011, .5, 8), mat({ color: '#efe3cf', roughness: .5 })), x, -.12, 0)); });
      var z = []; for (i = 0; i < 6; i++) z.push({ geo: new T.PlaneGeometry(1.7, .98).translate(0, .56, (i - 2.5) * .007), px: [1400, 807], cut: true, low: true });
      return { g: g, into: g, zones: z, view: [.32, .1] };
    },
    centerpiece: function (s) { // a little wood planter: three big roses, and a pierced cross or a heart behind them
      var tone = [s.color, mix6(s.color, '#1a0c04', .62)], grain = wood(tone[0], tone[1]), w = mat({ color: '#ffffff', map: grain, bumpMap: grain, bumpScale: .006, roughness: .7 }), g = group();
      var bin = new T.BoxGeometry(1.3, .5, .74, 1, 1, 1), P = bin.attributes.position, i; for (i = 0; i < P.count; i++) if (P.getY(i) < 0) { P.setX(i, P.getX(i) * .86); P.setZ(i, P.getZ(i) * .84); } bin.computeVertexNormals(); g.add(at(mesh(bin, w), 0, -.8, 0));
      [[0, .352, 1.34, .05], [0, -.352, 1.34, .05]].forEach(function (b) { g.add(at(mesh(new T.BoxGeometry(b[2], .05, b[3]), w), 0, -.55, b[1])); }); [-1, 1].forEach(function (k) { g.add(at(mesh(new T.BoxGeometry(.05, .05, .7), w), k * .645, -.55, 0)); });
      g.add(at(mesh(new T.BoxGeometry(1.2, .04, .66), mat({ color: '#5d6b45', roughness: 1 })), 0, -.57, 0));
      var sh = new T.Shape();
      if (/Heart/.test(s.style)) { sh.moveTo(0, -.42); sh.bezierCurveTo(-.3, -.14, -.56, .06, -.5, .32); sh.bezierCurveTo(-.42, .58, -.1, .56, 0, .3); sh.bezierCurveTo(.1, .56, .42, .58, .5, .32); sh.bezierCurveTo(.56, .06, .3, -.14, 0, -.42); }
      else { // arms that spread into bells, with a narrow cross cut through the middle
        var tip = function (x, y, c, n, first) { // one arm, pointing along (c, n), from its left root to its right root
          var q = function (a, b) { return [x + c * a - n * b, y + n * a + c * b]; }, L = .36, k = .105, e = .235, go = [q(k, k), q(L - .1, k), q(L - .05, k + .02), q(L - .06, e - .03), q(L, e), q(L + .035, e - .03), q(L + .02, e - .09), q(L + .1, .07), q(L + .1, 0)];
          if (first) sh.moveTo(go[0][0], go[0][1]); else sh.lineTo(go[0][0], go[0][1]);
          sh.lineTo(go[1][0], go[1][1]); sh.bezierCurveTo(go[2][0], go[2][1], go[3][0], go[3][1], go[4][0], go[4][1]); sh.lineTo(go[5][0], go[5][1]); sh.bezierCurveTo(go[6][0], go[6][1], go[7][0], go[7][1], go[8][0], go[8][1]);
          var b = [q(L + .1, -.07), q(L + .02, -e + .09), q(L + .035, -e + .03), q(L, -e), q(L - .06, -e + .03), q(L - .05, -k - .02), q(L - .1, -k), q(k, -k)];
          sh.bezierCurveTo(b[0][0], b[0][1], b[1][0], b[1][1], b[2][0], b[2][1]); sh.lineTo(b[3][0], b[3][1]); sh.bezierCurveTo(b[4][0], b[4][1], b[5][0], b[5][1], b[6][0], b[6][1]); if (c > 0) sh.lineTo(b[7][0], b[7][1]);
        };
        tip(0, .2, 0, 1, true); tip(0, .2, 1, 0); sh.lineTo(.12, -.95); sh.lineTo(-.12, -.95); tip(0, .2, -1, 0); sh.closePath();
        var cut = new T.Path(), a = .034, r = .17; [[a, r], [a, a], [r, a], [r, -a], [a, -a], [a, -r * 1.9], [-a, -r * 1.9], [-a, -a], [-r, -a], [-r, a], [-a, a], [-a, r]].forEach(function (p, i) { cut[i ? 'lineTo' : 'moveTo'](p[0], p[1] + .2); }); cut.closePath(); sh.holes.push(cut);
      }
      var heart = /Heart/.test(s.style), top = mesh(new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 16 }), w); top.scale.setScalar(heart ? 1 : 1.06); top.position.set(0, .42, -.2); g.add(top); if (heart) g.add(at(mesh(new T.CylinderGeometry(.025, .025, .6, 8), w), 0, -.25, -.17));
      [[-.36, -.34, .1, '#fbf3ea', .27, .75, -.25], [.05, -.25, .12, '#c4747a', .32, .62, .05], [.46, -.38, .08, '#f0d3cb', .24, .7, .35]].forEach(function (r) { var q = rose(r[3], r[4]); q.position.set(r[0], r[1], r[2]); q.rotation.set(r[5], r[6] * 3, -r[6]); g.add(q); });
      [[-.62, -.42, .16, 3.5, .1, .25], [-.5, -.47, .3, 3.9, -.02, .2], [-.2, -.5, .34, 4.4, .12, .15], [.3, -.5, .34, 5.0, .12, .15], [.56, -.46, .28, 5.6, -.02, .2], [.72, -.4, .06, 6.2, .05, .24], [-.6, -.3, -.1, 2.7, .35, .22], [.62, -.28, -.12, .5, .35, .22], [.2, -.3, -.2, 1.2, .6, .2], [-.2, -.3, -.2, 2, .6, .2]].forEach(function (l) { var o = leaf(l[5]), h = group(o); o.position.x = l[5] * .6; h.position.set(l[0], l[1], l[2]); h.rotation.order = 'YXZ'; h.rotation.set(0, -l[3] + 2 * PI, l[4]); h.rotation.y = -(l[3] > PI ? 2 * PI - l[3] : -l[3]); g.add(h); });
      g.position.y = -.05; // centred, and a step back, so nothing is cut off
      var front = new T.PlaneGeometry(1.1, .37); front.rotateX(Math.atan(.059 / .5)).translate(0, -.825, .342);
      return { g: group(g), into: g, zones: [{ geo: front, px: [1240, 417] }], view: [.34, .12], fit: 1.08 };
    },
    cross: function (s) { // a thick block of resin that stands on its own: straight sides that widen to each end
      var fl = /Flower/i.test(s.style), gold = /Gold/.test(s.style), silver = /Silver/.test(s.style), white = /fff/i.test(s.color), across = /Across/.test(s.place), sh = new T.Shape(), g = group();
      soften(sh, [[-.32, .96], [.32, .96], [.175, .44], [.7, .55], [.7, -.05], [.19, .06], [.34, -1.0], [-.34, -1.0], [-.19, .06], [-.7, -.05], [-.7, .55], [-.175, .44]], .045);
      var body = slab(sh, .36, 1.56, 2.1, function (p) {
        p.pour(white ? '#f6f9f7' : mix(s.color, '#ffffff', .2), white ? '#d9e3e1' : mix(s.color, '#6b3c0c', .3), 1, -1); p.shimmer(900, '#fff');
        if (white) for (var i = 0; i < 16; i++) { var q = p.q, x = (rnd() - .5) * 1.3 * p.k, y = (rnd() - .5) * 1.9 * p.k, r = (.15 + rnd() * .25) * p.k, c = q.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, i % 2 ? 'rgba(176,205,205,.28)' : 'rgba(255,255,255,.6)'); c.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = c; q.fillRect(x - r, y - r, 2 * r, 2 * r); } // the milky clouds in the white pour
        if (fl) { // the words keep the stem, or the arms, to themselves
          var fy = across ? -.36 : .25; p.flakes(620, function (x, y) { return Math.abs(x) > .42 ? 1 : 0; }, .03, ['#c99a35', '#f3dc98', '#a87b22', '#fff6dc', '#8a5f16']); p.straw(0, .78, .12, '#9c1f38'); p.bloom(0, fy, .38, '#c23a55', .78);
          if (across) { p.star(-.1, -.78, .13, .3); p.star(.12, -.88, .1, -.3); } else { p.shell(-.22, -.9, .05, .5); p.star(.24, -.9, .07, .2); }
        }
        if (gold) p.flakes(3000, function () { return 1; }, .03, ['#c99a35', '#f3dc98', '#a87b22', '#fff6dc', '#8a5f16', '#e0b64c']);
        if (silver) p.flakes(520, function (x, y) { return .25 + .75 * Math.pow(Math.abs(y - .3), .7); }, .026, ['#ffffff', '#aeb4bc', '#8b929c', '#dfe3ea', '#c9ccd2']);
      }, { transparent: true, opacity: white ? .97 : .95, roughness: .2, envMapIntensity: .9 });
      g.add(body); g.position.y = .02;
      var zone = across ? { geo: new T.PlaneGeometry(1.24, .4).translate(0, .25, .206), px: [1200, 387] } : fl ? { geo: new T.PlaneGeometry(.38, .78).translate(0, -.42, .206), px: [1200, 585], down: true, l2h: .26, grow: 1.06 } : { geo: new T.PlaneGeometry(.4, 1.72).translate(0, -.04, .206), px: [1500, 349], down: true, l2h: .26, grow: 1.06 };
      return { g: group(g), into: g, zones: [zone], view: [.48, .12] };
    },
    box: function (s) {
      var card = mat({ color: s.color, roughness: .6 }), rib = mat({ color: { 'Blush ribbon': '#dba79c', 'White ribbon': '#fbf7f0', 'Black ribbon': '#2a2625' }[s.style] || '#c9a352', roughness: .32, metalness: .25 }), g = group(mesh(new T.BoxGeometry(1.64, 1.28, .5), card), at(mesh(new T.BoxGeometry(1.7, 1.34, .2), card), 0, 0, .26));
      g.add(at(mesh(new T.BoxGeometry(.15, 1.352, .212), rib), -.48, 0, .26), at(mesh(new T.BoxGeometry(1.712, .15, .212), rib), 0, .34, .26), at(mesh(new T.BoxGeometry(.15, 1.292, .5), rib), -.48, 0, -.006), at(mesh(new T.BoxGeometry(1.652, .15, .5), rib), 0, .34, -.006));
      var b = bow(rib, .95); b.position.set(-.48, .34, .37); b.rotation.z = .12; g.add(b);
      var tilt = group(g); tilt.rotation.x = -.5;
      return { g: group(tilt), into: g, zones: [{ geo: new T.PlaneGeometry(1.1, .74).translate(.25, -.2, .368), px: [1100, 740] }], view: [.34, .08] };
    },
    elephant: function (s) { // sits with its feet out; short plush, a long wrinkled trunk and big soft ears
      var nap = paint(512, 512, function (q, w) { q.fillStyle = '#e9e7e7'; q.fillRect(0, 0, w, w); for (var i = 0; i < 9000; i++) { var x = rnd() * w, y = rnd() * w, a = rnd() * 7, l = 3 + rnd() * 6; q.strokeStyle = i % 2 ? 'rgba(60,55,60,' + (.1 + rnd() * .16) + ')' : 'rgba(255,255,255,' + (.2 + rnd() * .4) + ')'; q.lineWidth = 1 + rnd(); q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } }, true); nap.repeat.set(3, 2); nap.mine = true;
      var plush = function (hex) { return new T.MeshPhysicalMaterial({ color: lin(hex), map: nap, bumpMap: nap, bumpScale: .012, roughness: 1, sheen: lin('#8d8a8c'), side: T.DoubleSide }); };
      var fur = plush('#a5a2a3'), satin = mat({ color: /4a4b50/i.test(s.color) ? '#2f6fd0' : s.color, roughness: .5 }), felt = mat({ color: s.color, roughness: .95, bumpMap: weave(), bumpScale: .003 }), eye = mat({ color: '#120e0d', roughness: .08 }), seam = mat({ color: '#7c797b', roughness: 1 }), g = group();
      var ball = function (r, x, y, z, sx, sy, sz, m) { var b = mesh(new T.SphereGeometry(r, 36, 26), m || fur); b.position.set(x, y, z); b.scale.set(sx || 1, sy || 1, sz || 1); g.add(b); return b; };
      ball(.46, 0, -.48, -.06, 1, 1.12, .88); ball(.44, 0, .36, .05, 1.02, 1.1, .96);
      [-1, 1].forEach(function (k) {
        var leg = mesh(new T.CylinderGeometry(.15, .17, .5, 28, 6), fur); leg.rotation.set(PI / 2 - .1, 0, k * -.3); leg.position.set(k * .31, -.82, .32); g.add(leg); var foot = ball(.21, k * .4, -.82, .6, .98, 1.08, .82); foot.rotation.y = k * .25; // big round feet
        var arm = ball(.13, k * .4, -.32, .2, .95, 2.1, 1); arm.rotation.z = k * .34; arm.rotation.x = -.35;
        ball(.05, k * .2, .36, .41, 1, 1.15, .6, eye);
      });
      // the trunk: wide where it leaves the face, ringed with soft folds, ending between the feet
      var tc = new T.CatmullRomCurve3([v3(0, .44, .28), v3(0, .24, .5), v3(0, -.02, .66), v3(0, -.3, .74), v3(-.01, -.5, .8), v3(-.03, -.62, .88)]), tr = function (v) { return (.205 - .1 * Math.pow(v, .8)) * (1 + .035 * Math.sin(v * 62) * Math.min(1, v * 3) * (1 - v * .4)) * (v > .9 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - .9) / .1, 2))) : 1); };
      g.add(mesh(surface(function (u, v) { var a = u * 2 * PI, p = tc.getPoint(v), t = tc.getTangent(v), r = tr(v); return [p.x + Math.cos(a) * r, p.y - t.z * Math.sin(a) * r, p.z + t.y * Math.sin(a) * r]; }, 30, 110), fur));
      g.add(tube([v3(0, .82, .1), v3(0, .8, .24), v3(0, .7, .36), v3(0, .6, .42)], .006, seam, false, 16));
      var tie = bow(satin, .8); tie.position.set(0, -.08, .46); g.add(tie); g.add(tube([v3(-.34, -.02, .1), v3(-.24, -.07, .34), v3(0, -.08, .44), v3(.24, -.07, .34), v3(.34, -.02, .1)], .035, satin));
      var zones = [-1, 1].map(function (k) { // each ear is one soft oval with a flat lining sewn in
        var e = group(), egg = function (r, deep, z, bulge) { return surface(function (u, v) { var a = u * 2 * PI, q = Math.sqrt(v), x = Math.cos(a) * r * q * (1 + .06 * Math.sin(a)), y = Math.sin(a) * r * 1.2 * q; return [x, y, z + deep * Math.sqrt(Math.max(0, 1 - Math.pow(q, bulge)))]; }, 48, 14); };
        e.add(mesh(egg(.45, .075, 0, 5), fur), mesh(egg(.45, -.075, 0, 5), fur), mesh(egg(.355, .014, .07, 6), felt)); var hem = []; for (var i = 0; i < 40; i++) { var a = i / 40 * 2 * PI; hem.push(v3(Math.cos(a) * .36 * (1 + .06 * Math.sin(a)), Math.sin(a) * .432, .074)); } e.add(tube(hem, .012, fur, true, 80));
        e.position.set(k * .74, .5, .02); e.rotation.set(0, -k * .2, k * -.16); g.add(e);
        return { geo: new T.PlaneGeometry(.56, .6).translate(k * .05, 0, .09), px: [700, 750], into: e, only: k < 0 ? 1 : 2 };
      });
      g.position.y = -.02;
      return { g: group(g), zones: zones, view: [.2, .1] };
    },

    board: function (s) { // the studio's resin serving board
      var sh = roundRect(new T.Shape(), .72, .78, .12), n = new T.Shape(), g = group(), deep = mix(s.color, '#1a1030', .12), shells = /Shell/.test(s.style), pale = '#f6f3ee', white = /fff/i.test(s.color); // one outline: body, shoulders, handle
      n.moveTo(-.6, -1.06); n.lineTo(.6, -1.06); n.quadraticCurveTo(.72, -1.06, .72, -.94); n.lineTo(.72, .36); n.quadraticCurveTo(.72, .49, .6, .49); n.quadraticCurveTo(.2, .5, .17, .68); n.lineTo(.15, .92); n.bezierCurveTo(.15, 1.1, -.15, 1.1, -.15, .92); n.lineTo(-.17, .68); n.quadraticCurveTo(-.2, .5, -.6, .49); n.quadraticCurveTo(-.72, .49, -.72, .36); n.lineTo(-.72, -.94); n.quadraticCurveTo(-.72, -1.06, -.6, -1.06);
      var hole = new T.Path(); hole.absarc(0, .92, .045, 0, 2 * PI, true); n.holes.push(hole);
      var beads = [[-.58, .36], [.6, .3], [-.3, .2], [.34, .12], [-.62, -.1], [.62, -.16], [-.5, -.44], [.5, -.5], [-.2, -.72], [.24, -.84], [-.6, -.9], [.05, .58], [-.06, .8], [.58, -.84]];
      g.add(slab(n, .07, 1.5, 2.2, function (p) {
        var body = shells ? [pale, s.color] : [s.color, pale]; if (white) body = ['#fbfaf6', '#e9e4da'];
        p.pour(body[0], body[1], shells ? .5 : .35, shells ? -.75 : -.7); p.shimmer(1200, '#ffffff');
        if (shells) { [[0, .36, .08, 0], [-.6, -.18, .075, -.4], [.1, -.88, .085, .3], [.52, .36, .06, .7], [-.42, .34, .05, -.8], [-.3, -.95, .05, 1]].forEach(function (a) { p.shell(a[0], a[1], a[2], a[3]); }); [[.62, -.02, .07, .3], [-.5, -.66, .06, 1.1], [.6, -.66, .06, -.7], [-.62, .14, .05, .8], [.4, -.98, .05, 1.4], [.02, .68, .05, .4]].forEach(function (a) { p.spiral(a[0], a[1], a[2], a[3]); }); }
        else if (/Butter/.test(s.style)) {
          p.flakes(220, function (x, y) { return y > 0 ? .5 : .12; }, .014, ['#ffffff', '#dfe3ec', '#c6ccd8']); p.sprig(-.05, .56, .3, .2, '#7a4b52', '#e7a0a8');
          [[-.46, .26, .1], [.44, .28, .1], [.3, .2, .07], [.02, -.62, .11], [-.36, -.74, .09], [.5, -.72, .1], [-.16, .3, .06]].forEach(function (d) { p.daisy(d[0], d[1], d[2], '#ffffff'); });
          p.butterfly(.02, .22, .2, '#f4f6fb', .05); [[-.52, -.02, .12, -.5], [.56, .06, .11, .6], [-.44, -.5, .12, .3], [.46, -.44, .12, -.4], [.2, -.9, .11, .4], [-.5, -.94, .09, -.3]].forEach(function (b) { p.butterfly(b[0], b[1], b[2], '#6ea3dc', b[3]); }); p.flakes(160, function (x, y) { return y < -.45 ? .7 : 0; }, .024, ['#ffffff', '#cfd3da', '#aeb4bd', '#eceff4']);
        } else if (/flower/i.test(s.style)) { [[-.5, .34, .5, -.4, '#56703f'], [.5, .34, .5, .5, '#56703f'], [.44, -1.0, .55, -.5, '#56703f'], [-.44, -1.0, .5, .5, '#56703f']].forEach(function (a) { p.sprig(a[0] * .9, a[1] - .15, a[2] * .8, a[3], a[4]); }); [[-.52, .3, .11, '#c2496a'], [.52, .22, .12, '#d98aa0'], [-.36, -.82, .12, '#d98aa0'], [.46, -.84, .13, '#c2496a'], [0, .74, .08, '#d98aa0']].forEach(function (a) { p.straw(a[0], a[1], a[2], a[3]); }); [[.3, .34, .1, '#a98fd0'], [-.56, -.6, .11, '#a98fd0'], [.14, -.92, .1, '#e6c3d0'], [-.3, .38, .08, '#e6c3d0']].forEach(function (a) { p.bloom(a[0], a[1], a[2], a[3]); }); [[.6, -.5, .08], [-.6, .02, .08], [-.12, -.96, .07]].forEach(function (a) { p.daisy(a[0], a[1], a[2], '#ffffff'); }); }
        else p.flakes(1100, function (x, y) { return Math.max(0, Math.min(1, (-.1 - y + x * .35) * 1.1)) + (y > .62 ? .3 : 0); }, .026);
      }, { opacity: .97, transparent: true }));
      if (!/flake/.test(s.style)) g.add(pearls(beads, .026, .058));
      g.rotation.x = -.1;
      return { g: group(g), into: g, zones: [{ geo: new T.PlaneGeometry(1.04, .4).translate(0, -.2, .062), px: [1200, 462] }], view: [.3, .08] };
    },
    tray: function (s) { // wavy-edged tray with gold bar handles
      var sh = new T.Shape(), edge = [], i, a, r, g = group(), gold = mat({ color: '#c79a3e', metalness: .95, roughness: .22 }), flowers = /flower/i.test(s.style);
      for (i = 0; i < 240; i++) { a = i / 240 * 2 * PI; r = .96 + .032 * Math.sin(a * 11) + .014 * Math.sin(a * 5 + 1); var x = Math.cos(a) * r * 1.08, y = Math.sin(a) * r * .9; sh[i ? 'lineTo' : 'moveTo'](x, y); edge.push(v3(x * 1.016, y * 1.016, 0)); }
      var beads = [[-.66, .5], [-.3, .74], [.36, .72], [.7, .44], [.9, .14], [-.9, .2], [-.48, .3], [.5, .3], [.06, .6], [-.72, -.5], [-.46, -.66], [.5, -.64], [.74, -.46]];
      g.add(slab(sh, .05, 2.2, 1.9, function (p) {
        p.pour(mix(s.color, '#ffffff', .72), s.color, .75, -.1); p.shimmer(2600, '#fff3c4');
        if (flowers) { [[-.5, .22, .5, -.5], [-.16, .34, .46, -.12], [.2, .34, .46, .2], [.54, .2, .5, .55]].forEach(function (b) { p.sprig(b[0], b[1], b[2], b[3], '#4f6b3c'); }); [[-.3, .34, .34, -.3], [.06, .38, .32, .05], [.38, .32, .34, .35]].forEach(function (b) { p.sprig(b[0], b[1], b[2], b[3], '#9c4a58', '#e0607f'); }); [[-.68, .34, .1, '#d9803a'], [-.42, .44, .09, '#b93358'], [-.1, .52, .1, '#c94a78'], [.24, .5, .09, '#b93358'], [.56, .4, .1, '#dd94b0']].forEach(function (b) { p.straw(b[0], b[1], b[2], b[3]); }); }
        else if (/flake/.test(s.style)) p.flakes(2100, function (x, y) { var q = Math.hypot(x / 1.08, y / .9), t = Math.atan2(y, x); return q > .55 && q < .98 && (t < .2 && t > -2.3) ? Math.min(1, (q - .5) * 2.4) : 0; }, .03);
      }));
      g.add(tube(edge, .017, gold, true, 300));
      if (flowers) g.add(pearls(beads, .026, .05));
      [-1, 1].forEach(function (k) { var h = mesh(new T.CylinderGeometry(.03, .03, .78, 20), gold); h.position.set(k * .84, 0, .2); g.add(h); [-.3, .3].forEach(function (y) { var q = mesh(new T.CylinderGeometry(.02, .024, .18, 14), gold); q.rotation.x = PI / 2; q.position.set(k * .84, y, .11); g.add(q); }); });
      var lay = group(g); lay.rotation.x = -.62; lay.position.y = -.12;
      return { g: group(lay), into: g, zones: [{ geo: new T.PlaneGeometry(1.24, .62).translate(0, -.2, .053), px: [1240, 620] }], view: [.22, .12] };
    },
    coaster: function (s) { // round coaster on a little twisted gold stand, with one lying in front
      var make = function (d) { var sh = new T.Shape(); sh.absarc(0, 0, .78, 0, 2 * PI, false); return slab(sh, .07, 1.64, 1.64, d); }, gold = mat({ color: '#c9a04a', metalness: .95, roughness: .25 }), G = group(), g = group(), i;
      var art = function (p) { p.pour(mix(s.color, '#ffffff', .2), mix(s.color, '#6b430e', /fff/i.test(s.color) ? .06 : .18), .8, -.8); p.shimmer(1800, '#fff6d8'); p.flakes(/flake/.test(s.style) ? 1100 : 420, function (x, y) { return Math.max(0, Math.min(1, (-x * .8 + y * .5) + .25)); }, .03);
        if (/Star/.test(s.style)) { p.star(-.42, .3, .2, .2); p.star(.0, .5, .13, -.3); p.star(.38, .44, .1, .5); p.shell(.52, .16, .08, .6); } else if (/flower/i.test(s.style)) { p.sprig(-.5, .1, .46, .2, '#56703f'); p.sprig(.5, .1, .42, -.2, '#56703f'); p.bloom(-.34, .38, .17, '#c56b8c'); p.bloom(.34, .4, .16, '#a98fd0'); p.daisy(0, .5, .15, '#ffffff'); } };
      g.add(make(art)); g.position.set(0, .1, 0); g.rotation.x = -.2; G.add(g);
      var twist = function (pts) { return [0, 1].map(function (h) { var c = new T.CatmullRomCurve3(pts), o = []; for (var i = 0; i <= 160; i++) { var p = c.getPoint(i / 160), t = i * .9 + h * PI; o.push(v3(p.x, p.y + Math.cos(t) * .012, p.z + Math.sin(t) * .012)); } return tube(o, .013, gold, false, 320); }); };
      twist([v3(-.52, -.5, .4), v3(-.5, -.66, .34), v3(-.2, -.68, .3), v3(.2, -.68, .3), v3(.5, -.66, .34), v3(.52, -.5, .4)]).forEach(function (t) { G.add(t); });
      [-1, 1].forEach(function (k) { G.add(tube([v3(k * .47, -.66, .34), v3(k * .47, -.76, .33), v3(k * .47, -.88, .31), v3(k * .44, -.91, .24), v3(k * .36, -.91, 0), v3(k * .28, -.91, -.3), v3(k * .24, -.84, -.36), v3(k * .2, -.4, -.28)], .018, gold)); });
      return { g: group(G), into: g, zones: [{ geo: new T.PlaneGeometry(1.06, .46).translate(0, -.14, .062), px: [1060, 460] }], view: [.3, .12] };
    },
    tooth: function (s) { // the dentist's keepsake
      var sh = new T.Shape(), g = group(), dark = !/fff/i.test(s.color), fl = /flower/i.test(s.style);
      sh.moveTo(0, .78); sh.bezierCurveTo(.2, .78, .3, .98, .54, .94); sh.bezierCurveTo(.86, .88, .86, .46, .74, .12); sh.bezierCurveTo(.62, -.2, .62, -.5, .5, -.84); sh.bezierCurveTo(.44, -1.04, .26, -1.04, .22, -.82); sh.bezierCurveTo(.16, -.5, .16, -.26, 0, -.26);
      sh.bezierCurveTo(-.16, -.26, -.16, -.5, -.22, -.82); sh.bezierCurveTo(-.26, -1.04, -.44, -1.04, -.5, -.84); sh.bezierCurveTo(-.62, -.5, -.62, -.2, -.74, .12); sh.bezierCurveTo(-.86, .46, -.86, .88, -.54, .94); sh.bezierCurveTo(-.3, .98, -.2, .78, 0, .78);
      g.add(slab(sh, .2, 1.76, 2.1, function (p) {
        p.pour(s.color, dark ? '#ead9ae' : '#f0e2bd', -.08, -.62);
        if (fl) { p.sprig(.1, -.5, .8, .1, '#7d6a4a'); p.sprig(-.16, -.3, .6, -.35, '#7d6a4a'); [[-.44, .66, .2, '#b58bb4'], [.42, .7, .2, '#c79fc0'], [-.16, .72, .15, '#8c5f9c'], [.56, .4, .16, '#9a86d6'], [-.58, -.06, .14, '#8c5f9c'], [.5, -.1, .15, '#e8e0c4'], [-.46, -.4, .12, '#efe7cd']].forEach(function (a) { p.bloom(a[0], a[1], a[2], a[3]); }); p.daisy(-.5, .34, .17, '#f6ecf4', '#b98a3a', 18); }
        p.flakes(fl ? 220 : 620, function (x, y) { return y < .12 ? Math.min(1, .15 + (.12 - y) * 1.1) : .03; }, .026); p.shimmer(500, '#ffe9b0');
      }));
      g.position.y = .02;
      return { g: group(g), into: g, zones: [{ geo: new T.PlaneGeometry(1.1, .4).translate(0, .12, .124), px: [1200, 436] }], view: [.42, .1] };
    },
    tote: function (s) { // canvas shopper with webbing handles
      var b = weave().clone(); b.repeat.set(16, 18); b.needsUpdate = true;
      var m = mat({ color: s.color, roughness: .95, bumpMap: b, bumpScale: .0016 }), W = .76, f = function (x, v, k) { var y = -1.02 + v * 1.48, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 3)), .6), q = Math.pow(Math.sin(Math.min(1, v * 1.5 + .02) * PI / 2), .6) * (1 - .35 * v); return [x * W * (1 - .03 * Math.sin(v * PI)), y - (k > 0 ? .012 * Math.cos(x * 1.5) : 0), k * (.15 * e * q + .006) + .016 * Math.sin(x * 6 + v * 5) * Math.sin(v * PI) * e]; };
      var sew = paint(900, 900, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); var l = function (y, a) { g.strokeStyle = 'rgba(70,50,30,' + a + ')'; g.lineWidth = 3; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }; g.fillStyle = 'rgba(70,50,30,.05)'; g.fillRect(0, 0, w, 62); l(62, .4); l(56, .2); for (var i = 0; i < 500; i++) { g.fillStyle = 'rgba(120,90,50,.13)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 7, 2); } }); sew.mine = true; m.map = sew;
      var g = group([1, -1].reduce(function (o, k) { o.add(mesh(surface(function (u, v) { return f(u * 2 - 1, v, k); }, 50, 50), m)); return o; }, group())), strap = mat({ color: s.color, roughness: .9, bumpMap: b, bumpScale: .008 });
      [1, -1].forEach(function (k) { var c = new T.CatmullRomCurve3([v3(-.34, .22, k * .135), v3(-.34, .46, k * .12), v3(-.32, .74, k * .11), v3(-.2, .98, k * .12), v3(0, 1.06, k * .13), v3(.2, .98, k * .12), v3(.32, .74, k * .11), v3(.34, .46, k * .12), v3(.34, .22, k * .135)]);
        g.add(mesh(surface(function (u, v) { var p = c.getPoint(u), t = c.getTangent(u), q = (v - .5) * .11; return [p.x - t.y * q, p.y + t.x * q, p.z + (k > 0 ? .006 : -.006)]; }, 90, 2), strap));
        if (k > 0) [-.34, .34].forEach(function (x) { var t = mesh(new T.PlaneGeometry(.1, .1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(64, 64, function (q) { q.strokeStyle = 'rgba(70,50,30,.55)'; q.lineWidth = 2; q.setLineDash([5, 3]); q.strokeRect(6, 6, 52, 52); q.beginPath(); q.moveTo(6, 6); q.lineTo(58, 58); q.moveTo(58, 6); q.lineTo(6, 58); q.stroke(); }) })); t.position.set(x, .29, .153); g.add(t); }); });
      return { g: group(g), into: g, zones: [{ geo: surface(function (u, v) { var p = f((u - .5) * 1.5, .1 + v * .62, 1); p[2] += .007; return p; }, 30, 30), px: [1100, 886] }], view: [.34, .08] };
    },
    bodysuit: function (s) {
      var long = /Long/.test(s.style), frill = /Ruffle/.test(s.style), k = garment({ key: 'suit' + (long ? 'L' : 'S'), front: SUIT(.66, long), back: SUIT(.82, long), deep: .28, color: s.color, band: .019, neck: [.66, .82], tag: 1, folds: creases(.06), stitch: function (g, back) {
        for (var x = -1.2; x < 1.2; x += .026) line(g, [[x, 1.2], [x, -1.2]], .06, .006); // rib knit
        both(g, [[.5, .76], [.49, .56], [.48, .35]], .24, .008); both(g, curve([.55, -.46], [.27, -.54], [.165, -.98]), .28, .006); both(g, curve([.565, -.44], [.25, -.52], [.145, -.98]), .14, .004, [.014, .008]);
        both(g, long ? [[.97, -.07], [.78, -.15]] : [[.81, .4], [.58, .26]], .25, .006); if (!back) line(g, [[-.18, -.87], [0, -.89], [.18, -.87]], .3, .006);
      } });
      var snap = mat({ color: '#f4f1ec', roughness: .25, metalness: .2 }); [-.1, 0, .1].forEach(function (x) { var b = mesh(new T.SphereGeometry(.022, 16, 10), snap); b.scale.z = .5; b.position.set(x, -.935, onCloth(k.c.f, x, -.935) + .012); k.g.add(b); });
      if (frill) { var cl = mat({ color: s.color, roughness: .93 }); [1, -1].forEach(function (d) { [[k.c.f, 1], [k.c.b, -1]].forEach(function (q) { var path = []; for (var i = 0; i <= 12; i++) { var t = i / 12, x = .43 - .1 * t * t - .03 * Math.sin(t * 3), y = .8 - .74 * t; path.push(v3(d * x, y, onCloth(q[0], d * x, y) + q[1] * .012)); } var c = new T.CatmullRomCurve3(path);
        k.g.add(mesh(surface(function (u, v) { var p = c.getPoint(u), w = .24 * Math.pow(Math.sin(Math.min(1, .16 + u * .9) * PI), .55), a = Math.sin(u * 34) * .032 * v; return [p.x + d * w * v * .92 + d * Math.cos(u * 34) * .016 * v, p.y + w * v * .34, p.z + q[1] * (.05 * Math.sin(v * 2.6) + a)]; }, 150, 8), cl)); }); }); }
      return shirtZones(k, s, { front: [0, .12, .62, .6], chest: [.2, .42, .26, .22], back: [0, .16, .66, .62] });
    },
    jacket: function (s) { // denim jacket: names go across the back
      var black = /26221f/i.test(s.color), pale = !black && parseInt(s.color.slice(1, 3), 16) > 200, blue = !black && !pale, th = blue ? '#d7a45a' : pale ? '#cfc2ac' : '#6a625c', dark = black ? 'rgba(0,0,0,.5)' : pale ? 'rgba(90,75,60,.28)' : 'rgba(20,30,55,.38)';
      var seam = function (g, pts) { [1, -1].forEach(function (k) { g.strokeStyle = dark; g.lineWidth = .016; g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1]); }); g.stroke(); }); thread(g, pts.map(function (p) { return [p[0] - .016, p[1] - .012]; }), th, .005); thread(g, pts.map(function (p) { return [p[0] + .016, p[1] + .012]; }), th, .005); };
      var k = garment({ key: 'jacket', front: JACKET(.72), back: JACKET(.83), deep: .31, color: s.color, coarse: .006, folds: creases(.09), dye: function (g, w) {
        g.fillStyle = s.color; g.fillRect(0, 0, w, w); for (var i = 0; i < (pale ? 5000 : 26000); i++) { var l = rnd() < .5; g.fillStyle = l ? 'rgba(255,255,255,' + rnd() * .13 + ')' : 'rgba(10,15,35,' + rnd() * .16 + ')'; g.fillRect(rnd() * w, rnd() * w, 1.5, 3 + rnd() * 7); }
        if (blue) [[.5, .5, .2], [.33, .55, .1], [.67, .55, .1], [.14, .55, .1], [.86, .55, .1]].forEach(function (a) { var r = g.createRadialGradient(a[0] * w, a[1] * w, 0, a[0] * w, a[1] * w, a[2] * w); r.addColorStop(0, 'rgba(225,235,248,.34)'); r.addColorStop(1, 'rgba(225,235,248,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
      }, stitch: function (g, back) {
        seam(g, [[.655, .725], [.66, .5], [.63, .24]]); seam(g, [[0, -.6], [.62, -.6]]); seam(g, [[.8, -.6], [1.05, -.58]]);
        if (back) { seam(g, [[0, .36], [.645, .36]]); seam(g, [[.42, .35], [.37, 0], [.33, -.6]]); }
        else {
          seam(g, [[.05, .8], [.05, -.75]]); seam(g, [[.06, .38], [.645, .38]]); seam(g, [[.22, .37], [.16, -.6]]); seam(g, [[.5, .37], [.4, -.6]]);
          [1, -1].forEach(function (d) { g.fillStyle = 'rgba(12,20,45,.13)'; g.beginPath(); g.moveTo(d * .2, .385); g.lineTo(d * .52, .385); g.lineTo(d * .52, .29); g.lineTo(d * .36, .22); g.lineTo(d * .2, .29); g.fill(); }); thread(g, [[.2, .385], [.2, .29], [.36, .22], [.52, .29], [.52, .385]], th, .006);
        }
      } });
      var brass = mat({ color: blue ? '#b98a4a' : '#c9c3ba', metalness: .9, roughness: .3 }), stud = function (x, y, g2, side) { var b = mesh(new T.SphereGeometry(.027, 18, 10), brass); b.scale.z = .45; b.position.set(x, y, onCloth(g2, x, y) + side * .01); k.g.add(b); };
      [.56, .3, .04, -.22, -.48, -.68].forEach(function (y) { stud(0, y, k.c.f, 1); }); stud(.36, .255, k.c.f, 1); stud(-.36, .255, k.c.f, 1);
      // the collar: stands up at the neck and folds down over the shoulders
      var zs = function (g) { return g.rim.filter(function (p) { return p.tag === 'neck'; }).map(function (p) { return p.z; }); }, zf = Math.max.apply(null, zs(k.c.f)), zb = Math.min.apply(null, zs(k.c.b)), ring = [];
      for (var i = 0; i <= 40; i++) { var a = .17 + i / 40 * (2 * PI - .34), q = Math.cos(a), e = Math.pow(Math.abs(q), 1.4); ring.push(v3(.24 * Math.sin(a), .875 - (q > 0 ? .145 : .035) * e, q > 0 ? zf * q : -zb * q)); }
      var path = new T.CatmullRomCurve3(ring);
      var dye = paint(512, 64, function (g, w, h) { g.fillStyle = s.color; g.fillRect(0, 0, w, h); for (var i = 0; i < (pale ? 300 : 3000); i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(10,15,35,.12)'; g.fillRect(rnd() * w, rnd() * h, 2, 4); } g.strokeStyle = th; g.lineWidth = 2; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(0, 8); g.lineTo(w, 8); g.stroke(); }); dye.mine = true;
      k.g.add(mesh(surface(function (u, v) { var p = path.getPoint(u), q = v3(p.x, 0, p.z * 1.5).normalize(), e = Math.sin(Math.min(1, u * 14, (1 - u) * 14) * PI / 2), up = .1 * Math.sin(Math.min(1, v * 1.7) * PI * .5) - .25 * Math.pow(Math.max(0, v - .36) / .64, 1.15), out = -.01 + .03 * v + .17 * Math.pow(Math.max(0, v - .32) / .68, .9); return [p.x + q.x * out * (.75 + .25 * e), p.y + up, p.z + q.z * out * (.9 + .1 * e) + .03 * v * (p.z > 0 ? 1 : -1)]; }, 120, 16), mat({ map: dye, roughness: .92 })));
      return shirtZones(k, s, { front: [.36, .47, .26, .12], chest: [.36, .475, .28, .15], back: [0, .03, .66, .56] });
    },
    stocking: function (s) { // cable-knit stocking with a turned-down ribbed cuff
      var m = mat({ color: s.color, roughness: 1 }), c = new T.CatmullRomCurve3([v3(.1, .72, 0), v3(.1, .3, 0), v3(.1, -.12, 0), v3(.07, -.46, 0), v3(-.1, -.72, 0), v3(-.36, -.83, 0), v3(-.62, -.88, 0)]);
      var leg = surface(function (u, v) {
        var a = u * 2 * PI, p = c.getPoint(v), t = c.getTangent(v), cu = Math.cos(a), si = Math.sin(a), end = v > .86 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - .86) / .14, 2))) : 1, heel = Math.exp(-Math.pow((v - .62) / .1, 2)) * .1 * Math.max(0, cu);
        var x = cu * 3.1, cable = Math.cos(x * 3.4), strand = Math.sin(x * 7 + Math.sin(v * 62) * 1.6), relief = (cable > 0 ? .03 * cable * (1 + .55 * strand) : .01 * Math.sin(x * 26) * Math.sin(v * 130)) * (1 - .5 * v), w = (.33 - .05 * Math.sin(v * PI) + heel) * end, d = (.17 + .02 * v) * end, q = Math.sign(si) * Math.pow(Math.abs(si), .7);
        return [p.x - t.y * cu * w, p.y + t.x * cu * w, q * (d + relief * end)];
      }, 168, 120);
      var cuff = surface(function (u, v) { var a = u * 2 * PI, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 8)), .5), r = .05 * e + .012 * Math.abs(Math.sin(a * 24)) * e, si = Math.sin(a), co = Math.cos(a); return [.1 + co * (.335 + r), .46 + v * .5, Math.sign(si) * Math.pow(Math.abs(si), .62) * (.175 + r)]; }, 300, 12);
      var g = group(mesh(leg, m), mesh(cuff, m), tube([v3(.4, .9, 0), v3(.5, 1.0, 0), v3(.47, 1.12, 0), v3(.38, 1.08, 0), v3(.37, .92, 0)], .018, m)); g.position.set(.08, -.04, 0); g.scale.setScalar(1.06);
      return { g: group(g), into: g, zones: [{ geo: new T.PlaneGeometry(.6, .38).translate(.1, .71, .25), px: [1100, 696] }], view: [.24, .06] };
    },
    woodboard: function (s) { // round wood board on a loop of twine
      var light_ = s.color === '#c79a68', w = wood(s.color, light_ ? '#6b4322' : '#2a1408'), R = .84, sh = new T.Shape(), g = group(), a0 = Math.asin(.17 / R), hole = new T.Path();
      w.mine = true; sh.absarc(0, -.26, R, PI / 2 + a0, PI / 2 - a0 + 2 * PI, false); sh.quadraticCurveTo(.13, .64, .13, .74); sh.lineTo(.145, .98); sh.quadraticCurveTo(.145, 1.06, .07, 1.06); sh.lineTo(-.07, 1.06); sh.quadraticCurveTo(-.145, 1.06, -.145, .98); sh.lineTo(-.13, .74); sh.quadraticCurveTo(-.13, .64, -.17, R * Math.cos(a0) - .26); hole.absarc(0, .94, .045, 0, 2 * PI, true); sh.holes.push(hole);
      var b = new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 60 }), m = mat({ color: '#ffffff', map: w, roughness: .5 }); w.rotation = PI / 2; w.repeat.set(.5, .6); b.translate(0, 0, -.03); g.add(mesh(b, m));
      g.add(tube([v3(0, .94, .07), v3(.05, 1.04, .07), v3(.1, 1.14, .02), v3(0, 1.2, 0), v3(-.1, 1.14, -.02), v3(-.05, 1.04, -.07), v3(0, .94, -.07)], .011, mat({ color: '#c9ab7c', roughness: 1 })));
      g.position.y = -.06;
      return { g: group(g), into: g, zones: [{ geo: new T.PlaneGeometry(1.34, 1.2).translate(0, -.26, .054), px: [1200, 1075] }], view: [.34, .08] };
    },
    blanket: function (s) { // waffle-knit baby blanket, hung over a wooden rail
      var waffle = paint(128, 128, function (g, w) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var r = g.createRadialGradient(x * 32 + 16, y * 32 + 16, 2, x * 32 + 16, y * 32 + 16, 21); r.addColorStop(0, '#fff'); r.addColorStop(.6, '#bbb'); r.addColorStop(1, '#222'); g.fillStyle = r; g.fillRect(x * 32, y * 32, 32, 32); } }, true); waffle.repeat.set(5, 5.5);
      var shade = paint(512, 512, function (g, w) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(50,35,30,.16)'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, w - 28); for (var y = 0; y < 22; y++) for (var x = 0; x < 20; x++) { g.fillStyle = 'rgba(50,35,35,.085)'; g.fillRect(x * w / 20, y * w / 22, w / 20, 5); g.fillRect(x * w / 20, y * w / 22, 5, w / 22); } }); shade.mine = true;
      var m = mat({ color: s.color, map: shade, bumpMap: waffle, bumpScale: .035, roughness: 1 }), f = function (x, y) { var d = (.84 - y) / 1.84, e = Math.sin(Math.min(1, d * 5) * PI / 2); return .07 + e * (.11 * Math.sin(x * 6.2 + .6) * d + .05 * Math.sin(x * 11 - d * 2) * d + .03 * Math.cos(x * 2)); };
      var g = group(mesh(surface(function (u, v) { var x = (u - .5) * 1.66, y = -1 + v * 1.84; return [x * (1 - .03 * v), y + .012 * Math.sin(x * 6.2) * (1 - v), f(x, y)]; }, 90, 70), m), mesh(surface(function (u, v) { var a = v * PI, x = (u - .5) * 1.66 * .97; return [x, .84 + Math.sin(a) * .07, Math.cos(a) * .07 + .03 * Math.cos(x * 2) * (1 - v)]; }, 60, 12), m), mesh(surface(function (u, v) { var x = (u - .5) * 1.6; return [x, -.72 + v * 1.56, -.07 - .03 * (1 - v) * Math.sin(x * 7)]; }, 60, 30), m));
      var oak = mat({ color: '#ffffff', map: wood('#c79a68', '#6b4322'), roughness: .6 }), rail = mesh(new T.CylinderGeometry(.035, .035, 2.0, 20), oak); rail.rotation.z = PI / 2; rail.position.y = .85; g.add(rail); [-1, 1].forEach(function (k) { g.add(at(mesh(new T.SphereGeometry(.055, 20, 14), oak), k * 1.0, .85, 0)); });
      return { g: group(g), into: g, zones: [{ geo: surface(function (u, v) { var x = (u - .5) * 1.28, y = -.5 + v * .92; return [x, y, f(x, y) + .012]; }, 40, 30), px: [1200, 862] }], view: [.24, .06] };
    },
    drawbag: function (s) { // drawstring backpack
      var b = weave().clone(); b.repeat.set(16, 18); b.needsUpdate = true; var m = mat({ color: s.color, roughness: .62, bumpMap: b, bumpScale: .0015 }), W = .78;
      var f = function (x, v, k) { var y = -1.0 + v * 1.9, top = Math.max(0, (v - .72) / .28), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.6)), .6), q = Math.pow(Math.sin(Math.min(1, v * 1.6 + .02) * PI / 2), .6) * (1 - .45 * top), pleat = Math.sin(x * 34) * .022 * Math.pow(top, 1.3) * (v < .955 ? 1 : .8); return [x * W * (1 - .2 * top * top - .03 * Math.sin(v * PI)), y - .05 * top * (1 - x * x) * (k > 0 ? 1 : .4), k * (.2 * e * q + .006) + pleat]; };
      var g = group(), cord = mat({ color: /26221f|26324d/.test(s.color) ? '#f4efe6' : '#2b2622', roughness: .8 });
      [1, -1].forEach(function (k) { g.add(mesh(surface(function (u, v) { return f(u * 2 - 1, v, k); }, 160, 60), m)); g.add(tube([-1, -.7, -.35, 0, .35, .7, 1].map(function (x) { var p = f(x, .93, k); return v3(p[0], p[1], p[2] + k * .016); }), .012, cord)); });
      [-1, 1].forEach(function (k) { g.add(tube([v3(k * .62, .75, 0), v3(k * .8, .55, -.06), v3(k * .9, .1, -.12), v3(k * .9, -.5, -.08), v3(k * .78, -.93, 0)], .016, cord), tube([v3(k * .62, .76, .01), v3(k * .78, .5, -.05), v3(k * .84, .05, -.14), v3(k * .85, -.5, -.1), v3(k * .77, -.93, 0)], .016, cord)); var eye = mesh(new T.TorusGeometry(.035, .012, 8, 24), mat({ color: '#c9c5bf', metalness: .9, roughness: .3 })); eye.position.set(k * .71, -.92, .03); g.add(eye); });
      return { g: group(g), into: g, zones: [{ geo: surface(function (u, v) { var p = f((u - .5) * 1.42, .12 + v * .55, 1); p[2] += .007; return p; }, 30, 30), px: [1100, 1037] }], view: [.3, .08] };
    }
  };
  function soften(sh, P, r) { // straight sides with rounded corners
    P.forEach(function (p, i) { var a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), x = p[0] + (a[0] - p[0]) * r / da, y = p[1] + (a[1] - p[1]) * r / da; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); sh.quadraticCurveTo(p[0], p[1], p[0] + (b[0] - p[0]) * r / db, p[1] + (b[1] - p[1]) * r / db); }); sh.closePath();
  }
  function crossPath(sh, k) { // flared arms, like the studio's own
    var w = .2 * k, f = .29 * k, U = .92 * k, D = -1.0 * k, A = .7 * k, y = .25 * k;
    sh.moveTo(-f, U); sh.lineTo(f, U); sh.quadraticCurveTo(w, y + .35 * k, w, y + w); sh.quadraticCurveTo(.45 * k, y + w, A, y + f); sh.lineTo(A, y - f); sh.quadraticCurveTo(.45 * k, y - w, w, y - w);
    sh.quadraticCurveTo(w, -.5 * k, f * 1.05, D); sh.lineTo(-f * 1.05, D); sh.quadraticCurveTo(-w, -.5 * k, -w, y - w); sh.quadraticCurveTo(-.45 * k, y - w, -A, y - f); sh.lineTo(-A, y + f); sh.quadraticCurveTo(-.45 * k, y + w, -w, y + w); sh.quadraticCurveTo(-w, y + .35 * k, -f, U);
  }
  function band(r0, r1, y0, y1, c, arc) { return surface(function (u, v) { var a = c + (u - .5) * arc, r = r0 + (r1 - r0) * v; return [Math.sin(a) * r, y0 + (y1 - y0) * v, Math.cos(a) * r]; }, 48, 4); }
  function shirtZones(k, s, z) {
    var back = /Back/.test(s.place), both = /and back/i.test(s.place), chest = /chest/i.test(s.place), out = [], add = function (r, side) { out.push({ geo: printed(side > 0 ? k.c.f : k.c.b, r, side), px: [1100, Math.round(1100 * r[3] / r[2])] }); };
    if (!back || both) add(chest ? z.chest : z.front, 1);
    if (back || both) add(z.back, -1);
    return { g: k.g, zones: out, into: k.g, back: back && !both, view: [.32, .06] };
  }

  // ---------- the words, icon and logo ----------
  // the cloth runs on past the print area; nothing is painted out there
  // The picture is stored with its color already multiplied by its opacity, and divided back here. Without that, thin white
  // letters pick up the black of the empty pixels around them and turn gray when they are drawn small.
  function inFrame(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'if (vUv.x < 0. || vUv.x > 1. || vUv.y < 0. || vUv.y > 1.) discard;\nvec4 inked = texture2D(map, vUv); inked.rgb /= max(inked.a, .004); inked.rgb = min(inked.rgb, 1.); diffuseColor *= mapTexelToLinear(inked);'); }
  function bowArt(g, x, y, r, W, H, ink) { // a satin bow, with little stars around the words
    var pale = light(ink || '#ffffff'), fill = pale ? '#f7f3f6' : ink, edge = pale ? '#2b2420' : '#fffaf2';
    g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineWidth = r * .09; g.strokeStyle = edge;
    var shade = function (x0, y0, x1, y1) { var k = g.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, pale ? '#b9b0b8' : mix(ink, '#000000', .3)); k.addColorStop(.45, fill); k.addColorStop(1, pale ? '#d8d0d8' : mix(ink, '#ffffff', .18)); return k; };
    [-1, 1].forEach(function (k) {
      g.save(); g.scale(k, 1);
      g.fillStyle = shade(0, 0, r * .6, r); g.beginPath(); g.moveTo(r * .05, r * .08); g.quadraticCurveTo(r * .5, r * .3, r * .72, r * .98); g.lineTo(r * .47, r * .86); g.lineTo(r * .3, r * 1.08); g.quadraticCurveTo(r * .25, r * .55, 0, r * .2); g.closePath(); g.stroke(); g.fill();
      g.fillStyle = shade(0, 0, r, -r * .3); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .3, -r * .62, r * .95, -r * .85, r * 1.12, -r * .55); g.bezierCurveTo(r * 1.28, -r * .1, r * 1.1, r * .42, r * .86, r * .36); g.bezierCurveTo(r * .55, r * .3, r * .25, r * .22, 0, r * .1); g.closePath(); g.stroke(); g.fill();
      g.strokeStyle = 'rgba(60,45,60,.28)'; g.lineWidth = r * .035; [[.62, -.28], [.66, .08]].forEach(function (p) { g.beginPath(); g.moveTo(r * .2, r * .02); g.quadraticCurveTo(r * .42, r * p[1] * .8, r * p[0], r * p[1]); g.stroke(); }); g.restore();
    });
    g.fillStyle = shade(0, -r * .2, 0, r * .2); g.beginPath(); g.ellipse(0, r * .02, r * .17, r * .2, 0, 0, 7); g.stroke(); g.fill(); g.restore();
    [[.1, .3, 1], [.24, .1, .7], [.5, .1, .8], [.7, .2, 1], [.9, .3, .8], [.93, .84, .9], [.08, .88, .7], [.6, .94, .7]].forEach(function (p) {
      var q = H * .062 * p[2]; g.save(); g.translate(p[0] * W, p[1] * H); g.beginPath(); for (var i = 0; i < 4; i++) { g.rotate(PI / 2); g.moveTo(0, -q); g.quadraticCurveTo(q * .14, -q * .14, q, 0); g.lineTo(0, 0); g.lineTo(0, -q); } g.strokeStyle = edge; g.lineWidth = q * .28; g.stroke(); g.fillStyle = fill; g.fill(); g.restore();
    });
  }
  function light(hex) { var n = parseInt((hex || '#ffffff').slice(1), 16); return (n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 120; }
  // one line of words: a little body so hairlines stay readable, and the soft edge that vinyl and print have on a real piece
  function letter(g, t, x, y, px, s, ghost) {
    var ink = s.ink || '#b08d3e', f = s.font || {}, thin = px * (f.thin || 0);
    g.save(); g.lineJoin = g.lineCap = 'round'; g.fillStyle = g.strokeStyle = ink;
    if (ghost) { g.lineWidth = thin; if (thin) g.strokeText(t, x, y); g.fillText(t, x, y); g.restore(); return; }
    if (/^Outline/.test(s.finish)) { // light letters in a dark line, or dark letters in a light one, shaded so they look raised
      var pale = light(ink), line = pale ? '#2b2420' : '#fffaf2', c = document.createElement('canvas'), q = c.getContext('2d'); c.width = g.canvas.width; c.height = g.canvas.height;
      g.strokeStyle = line; g.shadowColor = 'rgba(30,16,10,.35)'; g.shadowBlur = px * .05; g.shadowOffsetY = px * .025; g.lineWidth = px * .15 + thin; g.strokeText(t, x, y); g.shadowColor = 'transparent';
      q.font = g.font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.fillStyle = q.strokeStyle = ink; q.lineWidth = thin; if (thin) q.strokeText(t, x, y); q.fillText(t, x, y);
      q.globalCompositeOperation = 'source-atop'; q.filter = 'none';
      for (var i = 5; i > 0; i--) { q.strokeStyle = pale ? 'rgba(70,50,70,.075)' : 'rgba(0,0,0,.1)'; q.lineWidth = px * .018 * i; q.strokeText(t, x - px * .008, y - px * .014); }
      q.strokeStyle = 'rgba(255,255,255,' + (pale ? .0 : .22) + ')'; q.lineWidth = px * .012; q.strokeText(t, x + px * .012, y + px * .02);
      g.drawImage(c, 0, 0);
    } else {
      g.shadowColor = light(ink) ? 'rgba(30,16,10,.45)' : 'rgba(30,16,10,.22)'; g.shadowBlur = px * .035; g.shadowOffsetY = px * .016;
      g.lineWidth = Math.max(thin, px * .004); g.strokeText(t, x, y); g.shadowColor = 'transparent'; g.fillText(t, x, y);
    }
    g.restore();
  }
  function drawArt(c, z, s, iconImg) {
    if (/^A .*wreath/.test(s.style) && !z.inner) {
      var o = c.getContext('2d'), w0 = z.px[0], h0 = z.px[1], sub = document.createElement('canvas'), keep = seedN, R = Math.min(w0, h0) * .4, red = /holly/.test(s.style); sub.width = Math.round(R * 1.56); sub.height = Math.round(R * 1.0);
      drawArt(sub, Object.assign({}, z, { px: [sub.width, sub.height], inner: 1 }), Object.assign({}, s, { guide: false }), iconImg);
      o.clearRect(0, 0, w0, h0); o.save(); seedN = 11; var p = pen(o, w0, h0, R), i, a, leafy = function (x, y, r, t, hex) { o.save(); o.translate(x * R, y * R); o.rotate(t); o.fillStyle = hex; o.beginPath(); o.moveTo(0, r * R); o.quadraticCurveTo(r * R * .5, 0, 0, -r * R); o.quadraticCurveTo(-r * R * .5, 0, 0, r * R); o.fill(); o.strokeStyle = 'rgba(255,255,255,.35)'; o.lineWidth = R * .006; o.beginPath(); o.moveTo(0, r * R * .8); o.lineTo(0, -r * R * .8); o.stroke(); o.restore(); };
      for (i = 0; i < 120; i++) { a = i / 120 * 2 * PI; leafy(Math.cos(a) * (1 + (rnd() - .5) * .18), Math.sin(a) * (1 + (rnd() - .5) * .18), .1 + rnd() * .07, a + (i % 2 ? .6 : 2.4) + rnd() * .5, ['#3f6b3e', '#5c8a52', '#2f5431', '#7fa06c'][i % 4]); }
      if (red) { for (i = 0; i < 27; i++) { a = (i / 9 | 0) * 2 * PI / 9 * 3 + (i % 9) * 2 * PI / 9 + .2; o.fillStyle = i % 3 ? '#c3272f' : '#e0575a'; o.beginPath(); o.arc((Math.cos(a) * 1.02 + (rnd() - .5) * .12) * R, (Math.sin(a) * 1.02 + (rnd() - .5) * .12) * R, R * .045, 0, 7); o.fill(); } o.save(); o.translate(0, R * 1.0); o.fillStyle = '#b81f2a'; [-1, 1].forEach(function (k) { o.beginPath(); o.moveTo(0, 0); o.bezierCurveTo(k * R * .2, -R * .3, k * R * .5, -R * .2, k * R * .38, 0); o.bezierCurveTo(k * R * .5, R * .16, k * R * .2, R * .16, 0, 0); o.fill(); o.beginPath(); o.moveTo(0, 0); o.lineTo(k * R * .1, R * .26); o.lineTo(k * R * .26, R * .2); o.closePath(); o.fill(); }); o.fillStyle = '#8f1620'; o.beginPath(); o.arc(0, 0, R * .07, 0, 7); o.fill(); o.restore(); }
      else for (i = 0; i < 9; i++) { a = i / 9 * 2 * PI + .3; (i % 3 ? p.bloom : p.daisy)(Math.cos(a) * 1.0, Math.sin(a) * 1.0, .13, i % 3 === 1 ? '#e3a3a8' : i % 3 ? '#f2dcc8' : '#ffffff'); }
      o.restore(); seedN = keep; o.drawImage(sub, (w0 - sub.width) / 2, (h0 - sub.height) / 2); return;
    }
    var g = c.getContext('2d'), W = z.px[0], H = z.px[1]; g.clearRect(0, 0, W, H);
    var l1 = s.line1 || '', l2 = s.line2 || '', pic = s.logo || null, ghost = !l1 && !l2 && !pic, f = s.font || {};
    if (z.only === 1) l2 = ''; if (z.only === 2) { l1 = l2; l2 = ''; pic = null; iconImg = null; if (!l1) { if (!ghost) return; } }
    if (ghost) l1 = z.only === 2 ? '1' : (s.ghost || 'Your name');
    if (f.caps) { l1 = l1.toUpperCase(); l2 = l2.toUpperCase(); }
    var rows = [], font = function (px) { return (f.weight || 500) + ' ' + px + 'px ' + (f.css || 'serif'); };
    if (pic) rows.push({ img: pic, h: l1 || l2 ? .5 : .94 }); else if (iconImg) rows.push({ img: iconImg, h: .22 }); else if (/^A bow/.test(s.style)) rows.push({ bow: 1, h: l2 ? .3 : .36 });
    if (l1) rows.push({ t: l1, h: l2 ? .52 : z.cut ? .7 : .86 }); if (l2) rows.push({ t: l2, h: z.l2h || .36 });
    var sum = rows.reduce(function (a, r) { return a + r.h; }, 0), k = Math.min(1, .96 / sum), y = H * (z.low ? 1 - sum * k : (1 - sum * k) / 2);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s.ink || '#b08d3e';
    if (ghost && !z.cut) g.globalAlpha = .4;
    rows.forEach(function (r) {
      var h = r.h * k * H;
      if (r.bow) bowArt(g, W / 2 - W * .17, y + h * .6, h * .8, W, H, s.ink);
      else if (r.img) { var iw = r.img.naturalWidth || r.img.width || 1, ih = r.img.naturalHeight || r.img.height || 1, q = Math.min(h * .94 / ih, W * .94 / iw); g.drawImage(r.img, (W - iw * q) / 2, y + (h - ih * q) / 2, iw * q, ih * q); }
      else {
        var px = h * (f.scale || 1) * .8 * (r === rows[0] && z.grow || 1); g.font = font(px); var m = g.measureText(r.t), w = Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)) * 1.06;
        if (w > W * .96) { px *= W * .96 / w; g.font = font(px); }
        m = g.measureText(r.t); var a = m.actualBoundingBoxAscent || px * .4, d = m.actualBoundingBoxDescent || px * .2, ty = y + h / 2 + (a - d) / 2; if (z.cut && r === rows[rows.length - 1]) ty = H * .972 - d; /* stands on its bar */ if (z.cut) g.fillText(r.t, W / 2, ty); else letter(g, r.t, W / 2, ty, px, s, ghost);
        if (z.cut) { g.strokeStyle = g.fillStyle; g.lineWidth = px * .035; g.lineJoin = 'round'; g.strokeText(r.t, W / 2, ty); }
      }
      y += h;
    });
    g.globalAlpha = 1;
    if (s.guide && !z.cut && !z.only) { g.strokeStyle = light(s.color) ? 'rgba(74,48,32,.42)' : 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(W, H) / 190; g.setLineDash([W / 60, W / 70]); g.strokeRect(W * .012, W * .012, W * .976, H - W * .024); g.setLineDash([]); } // the area we can print, stitch or engrave
    if (z.cut) { if (!pic) { g.fillRect(W * .16, H * .965, W * .68, H * .03); } g.globalCompositeOperation = 'source-atop'; for (var i = 0; i < 5200; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,.28)' : 'rgba(60,35,10,.22)'; g.fillRect(rnd() * W, rnd() * H, 3, 3); } g.globalCompositeOperation = 'source-over'; }
  }

  // ---------- the stage ----------
  function create() {
    var el = document.createElement('div'); el.className = 'nm3'; el.tabIndex = 0;
    el.setAttribute('role', 'img');
    var R, scene, cam, spin, cur = null, curKey = '', now = '', state = {}, art = [], ang = 0, goal = 0, tip = 0, held = false, touched = false, t0 = 0, raf = 0, dead = false, ro, iconSrc = '', iconImg = null, failed = null, last = 0, floor;

    function setup() {
      R = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      R.outputEncoding = T.sRGBEncoding; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      el.appendChild(R.domElement);
      scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, .1, 30);
      // a small photo studio: soft light boxes that the glaze, metal and glass can reflect
      var room = new T.Scene(), lightBox = function (x, y, z, w, h, i, hex) { var m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(hex || '#ffffff').multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
      room.background = lin('#868381'); lightBox(-5, 4, 4, 3, 4, 2.2); lightBox(6, 2, 2, 1.6, 6, 1.6); lightBox(0, 7, 0, 6, 6, .9); lightBox(0, 1, -7, 9, 3, .6, '#f3d6c8'); lightBox(0, -6, 0, 10, 10, .24, '#e6d6c8');
      var pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(room, .035).texture; pm.dispose();
      var key = new T.DirectionalLight(lin('#ffffff'), .5); key.position.set(-2.5, 3.5, 4); scene.add(key);
      var rim = new T.DirectionalLight(lin('#ffeee4'), .25); rim.position.set(3, 2, -3); scene.add(rim);
      spin = group(); scene.add(spin);
      var sh = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(256, 128, function (g, w, h) { g.scale(1, .5); var r = g.createRadialGradient(128, 128, 10, 128, 128, 126); r.addColorStop(0, 'rgba(74,48,32,.42)'); r.addColorStop(.5, 'rgba(74,48,32,.16)'); r.addColorStop(1, 'rgba(74,48,32,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }) }));
      sh.rotation.x = -PI / 2; scene.add(sh); floor = sh;
      ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(el); else window.addEventListener('resize', size);
      size();
      R.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; if (failed) failed(); });
      var x = 0, y = 0;
      el.addEventListener('pointerdown', function (e) { held = touched = true; x = e.clientX; y = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (q) {} });
      el.addEventListener('pointermove', function (e) { if (!held) return; goal += (e.clientX - x) * .011; ang = goal; if (e.pointerType === 'mouse') tip = Math.max(-.35, Math.min(.5, tip + (e.clientY - y) * .006)); x = e.clientX; y = e.clientY; go(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { held = false; }); });
      el.addEventListener('keydown', function (e) { var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); touched = true; goal += d * .45; go(); } });
    }
    function size() {
      var w = el.clientWidth, h = el.clientHeight; if (!w || !h || !R) return;
      R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); go();
    }
    function draw() {
      if (!cur) return;
      var half = Math.tan(cam.fov * PI / 360), d = Math.max(1.24 * (cur.fit || 1) / half, 1.3 / (half * cam.aspect));
      cam.position.set(0, Math.sin(cur.view[1]) * d, Math.cos(cur.view[1]) * d); cam.lookAt(0, -.01, 0);
      spin.rotation.set(tip, ang, 0); R.render(scene, cam);
    }
    // draws only while something moves, then rests (kind to phone batteries)
    function go() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(t) {
      raf = 0; if (!cur || !el.isConnected || !el.clientWidth) return;
      var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
      if (!t0) t0 = t;
      var sway = !touched && !reduce && t - t0 < 14000 ? Math.sin((t - t0) / 1900) * .3 : 0, to = goal + sway;
      ang += (to - ang) * (reduce ? 1 : Math.min(1, dt * 5));
      draw();
      if (Math.abs(to - ang) > .002 || (!touched && !reduce && t - t0 < 14000)) raf = requestAnimationFrame(tick);
    }
    function wipe(o) { o.traverse(function (m) { if (m.geometry && !m.geometry.rim) m.geometry.dispose(); [].concat(m.material || []).forEach(function (k) { if (k.map && k.map.mine) k.map.dispose(); k.dispose(); }); }); }
    function build(id, s) {
      var key = [id, s.color, s.place, s.style].join('|'); if (key === curKey) return;
      if (cur) { spin.remove(cur.g); wipe(cur.g); }
      seedN = 7; cur = PIECES[id](s); curKey = key; art = [];
      var sheetMap = {}, soft = /^(tee|sweat|robe|bodysuit|jacket|stocking|blanket|drawbag|tote|pillow|pouch|elephant)$/.test(id);
      cur.zones.forEach(function (z) {
        var k = z.px.join() + (z.only || ''), a = sheetMap[k];
        if (!a) { var c = document.createElement('canvas'); c.width = z.px[0]; c.height = z.px[1]; var x = new T.CanvasTexture(c); x.encoding = T.sRGBEncoding; x.anisotropy = R.capabilities.getMaxAnisotropy(); x.premultiplyAlpha = !z.cut; x.mine = true; a = sheetMap[k] = { c: c, x: x, z: z }; art.push(a); }
        z.geo.computeVertexNormals && !z.geo.attributes.normal && z.geo.computeVertexNormals();
        if (z.up || z.down) { var u = z.geo.attributes.uv; for (var i = 0; i < u.count; i++) { var p = u.getX(i), q = u.getY(i); if (z.up) u.setXY(i, q, 1 - p); else u.setXY(i, 1 - q, p); } }
        var m = new T.MeshStandardMaterial(z.cut ? { map: a.x, alphaTest: .45, side: T.DoubleSide, roughness: .38, metalness: .35 } : { map: a.x, envMapIntensity: .7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: soft ? .7 : .35, metalness: 0 });
        if (!z.cut) m.onBeforeCompile = inFrame;
        a.ms = (a.ms || []).concat(m); var o = mesh(z.geo, m); o.renderOrder = 3; (z.into || cur.into || cur.g).add(o);
      });
      spin.add(cur.g);
      spin.rotation.set(0, 0, 0); var bx = new T.Box3().setFromObject(cur.g); floor.position.y = bx.min.y - .01; floor.scale.set(Math.min(2.5, (bx.max.x - bx.min.x) * 1.3), Math.max(.8, (bx.max.z - bx.min.z) * 1.9), 1);
    }
    function repaint() { art.forEach(function (a) { drawArt(a.c, a.z, state, iconImg); a.x.needsUpdate = true; a.ms.forEach(function (m) { if (!a.z.cut) m.metalness = !state.logo && /b08d3e|c98e80/i.test(state.ink || '') ? .18 : 0; }); }); go(); }
    function show(id, s) {
      state = s;
      return need3().then(function () {
        if (dead) throw 0;
        if (!R) setup();
        if (state !== s) return; // a newer choice came in while loading
        var fresh = id !== now, wasBack = cur && cur.back;
        build(id, s);
        if (fresh) { now = id; t0 = 0; touched = false; tip = 0; goal = cur.view[0] * -1 + (cur.back ? PI : 0); ang = reduce ? goal : goal - 1.1; }
        else if (!!cur.back !== !!wasBack) turn(cur.back ? 'back' : 'front');
        repaint();
        // the page's own fonts may still be on their way
        if (document.fonts && s.font && s.font.css) document.fonts.load((s.font.weight || 500) + ' 60px ' + s.font.css, (s.line1 || '') + (s.line2 || '') + 'Your name').then(function () { if (state === s) repaint(); }, function () {});
        var src = s.icon ? 'data:image/svg+xml,' + encodeURIComponent(s.icon) : '';
        if (src !== iconSrc) { iconSrc = src; iconImg = null; if (src) { var im = new Image(); im.onload = function () { if (iconSrc === src) { iconImg = im; repaint(); } }; im.src = src; } else repaint(); }
      });
    }
    function turn(side) { touched = true; tip = 0; var to = (side === 'back' ? PI : 0) - .18, n = Math.round((goal - to) / (2 * PI)); goal = to + n * 2 * PI; go(); }
    return {
      el: el, show: show, turn: turn,
      flip: function () { turn(Math.cos(goal) > 0 ? 'back' : 'front'); },
      fail: function (f) { failed = f; },
      wake: go,
      // the preview as a picture file, on the site's cream
      picture: function (cb) {
        if (!cur || dead) return cb(null);
        var full = state; state = Object.assign({}, full, { guide: false }); repaint(); draw(); state = full; var s = R.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = s.width; c.height = s.height; g.fillStyle = '#f8efe6'; g.fillRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); repaint(); c.toBlob(cb, 'image/png');
      }
    };
  }
  window.NileMock3D = { can: can, create: create, pieces: Object.keys(PIECES) };
})();
