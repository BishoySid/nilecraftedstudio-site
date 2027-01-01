/*!
 * Nile Crafted Studio - the 3D pieces in the order forms (January 1, 2027).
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
    if (!c) c = parts[key] = { f: sheet(o.front, o.deep, 1, o.folds), b: sheet(o.back, o.deep * .9, -1, o.folds), map: paint(1024, 1024, function (g, w) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, w);
      g.setTransform(w * .4, 0, 0, -w * .4, w * .5, w * .5); o.stitch(g);
    }) };
    var bump = weave().clone(); bump.repeat.set(34, 34); bump.needsUpdate = true;
    var cloth = mat({ color: o.color, map: c.map, bumpMap: bump, bumpScale: .0025, roughness: .93 }), G = group(mesh(c.f, cloth), mesh(c.b, cloth));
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
  function creases(k) { return function (x, y) { var a = Math.abs(x); return k * (Math.sin(a * 9 - y * 7 + Math.sin(y * 5)) * .5 * Math.max(0, a - .1) + Math.sin(x * 11 + Math.sin(y * 3) * 2) * .45 * Math.max(0, -y - .15) + Math.sin(y * 13 + a * 4) * .3 * Math.max(0, .5 - Math.abs(y - .15)) * a); }; }

  // ---------- flowers, bows ----------
  function rose(hex, r) { // one long petal wound round and round, opening as it goes
    var c = lin(hex), m = mat({ color: hex, roughness: .75 }), g = surface(function (u, v) {
      var a = u * PI * 2 * 4.3, k = Math.pow(u, .8), ruffle = 1 + .07 * Math.sin(a * 2.6) * k, q = r * (.07 + .86 * k) * (.62 + .46 * v * v) * ruffle;
      return [Math.cos(a) * q, r * ((v - .5) * (1.15 - .35 * k) - .42 * k * k + .1 * Math.sin(a * 2.6) * k * v), Math.sin(a) * q];
    }, 220, 6), col = [], uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) { var d = .5 + .5 * uv.getY(i); col.push(d, d * (.94 + .06 * uv.getY(i)), d * .97); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); m.vertexColors = true; m.color = c;
    return group(mesh(g, m));
  }
  function leaf(r) { var l = mesh(new T.SphereGeometry(r, 12, 8), mat({ color: '#4e6b45', roughness: .7 })); l.scale.set(1, .16, .48); return l; }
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

  // ---------- the pieces ----------
  // each returns { g: group, zones: [{ geo, px: [w, h], only, turn }] , view } ; zones are where the words go
  var PIECES = {
    tee: function (s) {
      var k = garment({ key: 'tee', front: TEE(.68), back: TEE(.82), deep: .27, color: s.color, band: .021, folds: creases(.07), stitch: function (g) {
        both(g, [[.625, .735], [.6, .55], [.575, .3]], .22, .007); both(g, [[.96, .255], [.71, .11]], .2, .005, [.016, .009]); line(g, [[-.6, -.905], [0, -.94], [.6, -.905]], .2, .005, [.016, .009]);
      } });
      return shirtZones(k, s, { front: [0, .2, .78, .62], chest: [.25, .42, .3, .24], back: [0, .25, .82, .74] });
    },
    sweat: function (s) {
      var k = garment({ key: 'sweat', front: SWEAT(.7), back: SWEAT(.82), deep: .31, color: s.color, band: .03, folds: creases(.11), stitch: function (g) {
        both(g, [[.625, .725], [.63, .5], [.6, .26]], .22, .008); line(g, [[-.64, -.77], [0, -.8], [.64, -.77]], .3, .008); ribs(g, -.64, .64, -.8, -1);
        ribs(g, .76, 1.03, -.6, -.8); ribs(g, -1.03, -.76, -.6, -.8); both(g, [[.75, -.59], [1.02, -.575]], .3, .008); line(g, [[-.06, .64], [0, .55], [.06, .64]], .2, .006);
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
    bottle: function (s) {
      var m = mat({ color: s.color, roughness: .42 }), steel = mat({ color: '#d9d6d1', metalness: .95, roughness: .28 }), lid = mat({ color: s.style && /Gold/.test(s.style) ? '#c6a65a' : '#8f979e', roughness: .5 }), R = .36;
      var g = group(lathe([[0, -1.02], [.31, -1.02], [.345, -1], [R, -.95], [R, .5], [.35, .56], [.33, .59]], m), lathe([[.325, .585], [.325, .67]], steel), lathe([[.345, .66], [.355, .675], [.355, .84], [.34, .87], [.25, .885], [.24, .885], [.22, 1.0], [.2, 1.02], [0, 1.02]], lid));
      g.add(tube([v3(-.3, .8, 0), v3(-.36, .98, 0), v3(-.2, 1.13, 0), v3(0, 1.17, 0), v3(.2, 1.13, 0), v3(.36, .98, 0), v3(.3, .8, 0)], .034, lid));
      g.scale.setScalar(.96);
      return { g: group(g), into: g, zones: [/Across/.test(s.place) ? { geo: band(R + .004, R + .004, -.55, .2, 0, 2.1), px: [1024, 900] } : { geo: band(R + .004, R + .004, -.9, .46, 0, 1.25), px: [1400, 460], up: true }], view: [.3, .1] };
    },
    glass: function (s) {
      var m = mat({ color: '#9fb0b6', roughness: .04, metalness: .2, transparent: true, opacity: .24, depthWrite: false, envMapIntensity: 2.4 }), rim = mat({ color: '#b9c6ca', roughness: .05, metalness: .4, transparent: true, opacity: .7, envMapIntensity: 2 });
      var wall = new T.SplineCurve([[.05, -.12], [.3, -.02], [.46, .22], [.48, .45], [.43, .75], [.37, 1.03]].map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(40).map(function (p) { return [p.x, p.y]; });
      var g = group(lathe(wall, m), lathe([[.05, -.12], [.032, -.2], [.026, -.5], [.03, -.85], [.07, -.95], [.25, -1.0], [.46, -1.03], [.46, -1.045], [0, -1.045]], mat({ color: '#9fb0b6', roughness: .04, metalness: .3, transparent: true, opacity: .36, depthWrite: false, envMapIntensity: 2.2 })));
      var ring = mesh(new T.TorusGeometry(.37, .007, 8, 64), rim); ring.rotation.x = PI / 2; ring.position.y = 1.03; g.add(ring);
      var foot = mesh(new T.TorusGeometry(.46, .008, 8, 64), rim); foot.rotation.x = PI / 2; foot.position.y = -1.037; g.add(foot);
      if (!/Empty/.test(s.style)) { // a little something in the glass, so the words show
        var w = wall.filter(function (p) { return p[1] < .34; }).map(function (p) { return [p[0] * .965, p[1] + .008]; }); w.push([0, w[w.length - 1][1]]);
        g.add(lathe(w, mat({ color: /Ros/.test(s.style) ? '#e9a79b' : '#ecd9a0', roughness: .12, transparent: true, opacity: .6 })));
      }
      var c = new T.SplineCurve(wall.map(function (p) { return new T.Vector2(p[0], p[1]); }));
      return { g: group(g), into: g, zones: [{ geo: surface(function (u, v) { var p = c.getPoint(.42 + v * .46), a = (u - .5) * 1.9; return [Math.sin(a) * (p.x + .006), p.y, Math.cos(a) * (p.x + .006)]; }, 40, 20), px: [1024, 800] }], view: [.2, .12] };
    },
    bucket: function (s) {
      var m = mat({ color: s.color, roughness: .36, metalness: .15 }), pr = [[0, -.58], [.62, -.58], [.645, -.56]], y;
      var at1 = function (y) { return .65 + (y + .55) * .2; };
      for (y = -.54; y < .6; y += .015) pr.push([at1(y) + (Math.abs(y + .38) < .05 || Math.abs(y - .44) < .05 ? .012 * Math.cos((y + .38 > .2 ? y - .44 : y + .38) * 62) : 0), y]);
      pr.push([at1(.6), .6], [at1(.6) - .02, .6]); for (y = .58; y > -.55; y -= .1) pr.push([at1(y) - .03, y]); pr.push([0, -.54]);
      var g = group(lathe(pr, m, 80)), r = mesh(new T.TorusGeometry(at1(.6), .025, 10, 90), m); r.rotation.x = PI / 2; r.position.y = .6; g.add(r);
      g.scale.set(1.16, 1, .86);
      var G = group(g), hm = mat({ color: '#c9c5bf', metalness: .9, roughness: .3 });
      [-1, 1].forEach(function (k) { var x = k * 1.0; G.add(tube([v3(x * .99, .36, -.16), v3(x * 1.1, .33, -.15), v3(x * 1.16, .2, -.09), v3(x * 1.17, .18, 0), v3(x * 1.16, .2, .09), v3(x * 1.1, .33, .15), v3(x * .99, .36, .16)], .02, hm)); });
      if (/Filled/.test(s.style)) { var f = ['#f3d9d2', '#fff6ea', '#d9b26a', '#f7e7df']; for (var i = 0; i < 26; i++) { var b = mesh(new T.IcosahedronGeometry(.19, 0), mat({ color: f[i % 4], roughness: .8, flatShading: true })); var a = i * 2.4, q = Math.sqrt(i / 26) * .72; b.position.set(Math.cos(a) * q * 1.1, .52 + rnd() * .1, Math.sin(a) * q * .8); b.rotation.set(a, i, 0); G.add(b); } }
      return { g: G, into: g, zones: [{ geo: band(at1(-.28) + .005, at1(.34) + .005, -.28, .34, 0, 1.75), px: [1100, 620] }], view: [.22, .24] };
    },
    pouch: function (s) {
      var W = 1.02, H = .5, D = .34, f = function (x, y, k) { var e = Math.pow(1 - Math.pow(Math.abs(x), 5), .45), q = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), 3.2)), .5); return [x * W * (1 - .05 * (1 - Math.abs(y)) * Math.abs(x)), y * H * (.72 + .28 * Math.pow(1 - Math.pow(Math.abs(x), 4), .5)), k * D * e * q * (1 - .18 * y)]; };
      var map = paint(1024, 512, function (g, w, h) {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
        for (var i = 1; i < 4; i++) { g.strokeStyle = 'rgba(40,28,40,.2)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h * i / 4); g.lineTo(w, h * i / 4); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(0, h * i / 4); g.lineTo(w, h * i / 4); g.stroke(); g.setLineDash([]); }
        for (i = 1; i < 4; i++) { g.strokeStyle = 'rgba(40,28,40,.14)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * i / 4, 0); g.lineTo(w * i / 4, h); g.stroke(); }
      }), puff = paint(512, 256, function (g, w, h) { for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var x = (i + .5) * w / 4, y = (j + .5) * h / 4; g.fillStyle = '#333'; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); g.save(); g.translate(x, y); g.scale(1, .5); var r = g.createRadialGradient(0, 0, 0, 0, 0, w / 7); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(80,80,80,0)'); g.fillStyle = r; g.fillRect(-w / 8, -h / 4, w / 4, h / 2); g.restore(); } });
      var m = mat({ color: s.color, map: map, bumpMap: puff, bumpScale: .03, roughness: .62 }), g = group(), face = function (k) { return surface(function (u, v) { return f(u * 2 - 1, v * 2 - 1, k); }, 60, 30); };
      g.add(mesh(face(1), m), mesh(face(-1), m));
      var gold = mat({ color: '#c6a65a', metalness: .9, roughness: .3 }); g.add(tube([v3(-.86, .44, 0), v3(-.5, .505, 0), v3(0, .51, 0), v3(.5, .505, 0), v3(.86, .44, 0)], .024, mat({ color: '#efe6da', roughness: .6 })));
      var pull = mesh(new T.TorusGeometry(.045, .012, 8, 24), gold); pull.position.set(.86, .5, .05); g.add(pull, at(mesh(new T.BoxGeometry(.05, .15, .016), gold), .9, .4, .09));
      return { g: g, into: g, zones: [{ geo: surface(function (u, v) { var p = f((u - .5) * 1.5, (v - .5) * 1.36, 1); return [p[0], p[1], p[2] + .008]; }, 40, 24), px: [1200, 540] }], view: [.3, .14], fit: 1.02 };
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
    centerpiece: function (s) {
      var tone = /White/.test(s.style2 || '') ? ['#efe8dc', '#b8a890'] : [s.color, '#2c1508'], w = mat({ color: '#ffffff', map: wood(tone[0], tone[1]), roughness: .75 }), g = group(at(mesh(new T.BoxGeometry(1.36, .46, .62), w), 0, -.8, 0));
      var sh = new T.Shape();
      if (/Heart/.test(s.style)) { sh.moveTo(0, -.42); sh.bezierCurveTo(-.3, -.14, -.56, .06, -.5, .32); sh.bezierCurveTo(-.42, .58, -.1, .56, 0, .3); sh.bezierCurveTo(.1, .56, .42, .58, .5, .32); sh.bezierCurveTo(.56, .06, .3, -.14, 0, -.42); }
      else crossPath(sh, .78);
      var top = mesh(new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 20 }), w); top.position.set(0, .5, -.08); g.add(top, at(mesh(new T.CylinderGeometry(.025, .025, .6, 8), w), 0, -.2, -.05));
      [[-.44, .1, '#c98e80', .2], [-.12, .2, '#fbf3ea', .22], [.24, .14, '#d9a79d', .21], [.5, .02, '#fbf3ea', .17], [-.28, -.12, '#fbf3ea', .18], [.16, -.14, '#c98e80', .18]].forEach(function (r, i) { var q = rose(r[2], r[3]); q.position.set(r[0], -.46 + (i % 2) * .05, r[1]); q.rotation.set(.55, i, 0); g.add(q); });
      for (var i = 0; i < 12; i++) { var l = leaf(.17), a = i / 12 * 2 * PI; l.position.set(Math.cos(a) * .66, -.52 - (i % 3) * .03, Math.sin(a) * .3); l.rotation.set(0, -a, .25); g.add(l); }
      return { g: g, into: g, zones: [{ geo: new T.PlaneGeometry(1.24, .4).translate(0, -.8, .316), px: [1240, 400] }], view: [.34, .12] };
    },
    cross: function (s) {
      var sh = new T.Shape(); crossPath(sh, 1.2);
      var fl = /Flower/i.test(s.style), g = group(), body = mesh(new T.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 16 }), mat({ color: s.color, roughness: .08, metalness: .05, transparent: true, opacity: .82, envMapIntensity: 1.5 })); body.position.z = -.07; g.add(body);
      if (/flake/i.test(s.style) || fl) { var n = fl ? 300 : 900, k = new T.InstancedMesh(new T.PlaneGeometry(.03, .022), mat({ color: '#dcae4c', metalness: .95, roughness: .25 }), n), o = new T.Object3D(), pl = sh.getPoints(16), c = 0; while (c < n) { var x = (rnd() - .5) * 1.7, y = (rnd() - .5) * 2.4; if (!inside(pl, x, y) || (Math.abs(x) < .52 && Math.abs(y - .3) < .2) || (fl && y > -.75 && Math.abs(x) < .5)) continue; o.position.set(x, y, .1 + rnd() * .008); o.rotation.set((rnd() - .5) * .7, (rnd() - .5) * .7, rnd() * 6); o.scale.setScalar(.5 + rnd()); o.updateMatrix(); k.setMatrixAt(c++, o.matrix); } g.add(k); }
      if (fl) [[0, .84, .13, '#8f2633'], [.02, -.2, .15, '#b03a4c'], [-.07, -.58, .11, '#c9768c'], [.1, -.86, .1, '#8f2633']].forEach(function (f) { for (var i = 0; i < 6; i++) { var p = mesh(new T.CircleGeometry(f[2], 18), mat({ color: f[3], roughness: .6, transparent: true, opacity: .85 })); p.scale.set(.52, 1, 1); p.rotation.z = i * PI / 3; p.position.set(f[0] - Math.sin(i * PI / 3) * f[2] * .8, f[1] + Math.cos(i * PI / 3) * f[2] * .8, .106 + i * .0006); g.add(p); } g.add(at(mesh(new T.CircleGeometry(f[2] * .3, 14), mat({ color: '#e5bd5b', metalness: .6, roughness: .4 })), f[0], f[1], .112)); });
      g.scale.setScalar(.86);
      return { g: group(g), into: g, zones: [{ geo: new T.PlaneGeometry(1.2, .42).translate(0, .3, .122), px: [1200, 420] }], view: [.4, .08] };
    },
    box: function (s) {
      var card = mat({ color: s.color, roughness: .6 }), rib = mat({ color: { 'Blush ribbon': '#dba79c', 'White ribbon': '#fbf7f0' }[s.style] || '#c9a352', roughness: .32, metalness: .25 }), g = group(mesh(new T.BoxGeometry(1.64, 1.28, .5), card), at(mesh(new T.BoxGeometry(1.7, 1.34, .2), card), 0, 0, .26));
      g.add(at(mesh(new T.BoxGeometry(.15, 1.352, .212), rib), -.48, 0, .26), at(mesh(new T.BoxGeometry(1.712, .15, .212), rib), 0, .34, .26), at(mesh(new T.BoxGeometry(.15, 1.292, .5), rib), -.48, 0, -.006), at(mesh(new T.BoxGeometry(1.652, .15, .5), rib), 0, .34, -.006));
      var b = bow(rib, .95); b.position.set(-.48, .34, .37); b.rotation.z = .12; g.add(b);
      var tilt = group(g); tilt.rotation.x = -.5;
      return { g: group(tilt), into: g, zones: [{ geo: new T.PlaneGeometry(1.1, .74).translate(.25, -.2, .368), px: [1100, 740] }], view: [.34, .08] };
    },
    elephant: function (s) {
      var fz = weave().clone(); fz.repeat.set(9, 9); fz.needsUpdate = true;
      var fur = mat({ color: '#a9a6a6', roughness: 1, bumpMap: fz, bumpScale: .012 }), satin = mat({ color: s.color, roughness: .5 }), pad = mat({ color: '#cfcaca', roughness: .9 }), eye = mat({ color: '#181312', roughness: .12 }), g = group(), ball = function (r, x, y, z, sx, sy, sz, m) { var b = mesh(new T.SphereGeometry(r, 32, 24), m || fur); b.position.set(x, y, z); b.scale.set(sx || 1, sy || 1, sz || 1); g.add(b); return b; };
      ball(.5, 0, -.5, -.05, 1, 1.05, .88); ball(.44, 0, .32, .08, 1, .98, .9);
      [-1, 1].forEach(function (k) { ball(.19, k * .36, -.88, .36, 1, 1, 1.35); var p = ball(.13, k * .38, -.88, .6, 1, 1, .2, pad); p.rotation.y = k * .1; var arm = ball(.14, k * .44, -.38, .22, .9, 1.8, .95); arm.rotation.z = k * .5; arm.rotation.x = -.5; ball(.042, k * .17, .4, .455, 1, 1, .7, eye); });
      g.add(tube([v3(0, .24, .4), v3(0, .12, .58), v3(0, -.08, .66), v3(0, -.27, .68), v3(.03, -.4, .76)], .1, fur)); ball(.1, .03, -.4, .76);
      var zones = [-1, 1].map(function (k) {
        var e = group(), o = mesh(new T.SphereGeometry(.45, 36, 24), fur); o.scale.set(.95, 1, .16); var i = mesh(new T.SphereGeometry(.37, 36, 24), satin); i.scale.set(.95, 1, .12); i.position.z = .046; e.add(o, i); e.position.set(k * .74, .4, .02); e.rotation.set(0, -k * .22, k * -.1); g.add(e);
        return { geo: new T.PlaneGeometry(.58, .48).translate(0, 0, .097), px: [700, 580], into: e, only: k < 0 ? 1 : 2 };
      });
      return { g: group(g), zones: zones, view: [.2, .1] };
    }
  };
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
  function drawArt(c, z, s, iconImg) {
    var g = c.getContext('2d'), W = z.px[0], H = z.px[1]; g.clearRect(0, 0, W, H);
    var l1 = s.line1 || '', l2 = s.line2 || '', pic = s.logo || null, ghost = !l1 && !l2 && !pic, f = s.font || {};
    if (z.only === 1) l2 = ''; if (z.only === 2) { l1 = l2; l2 = ''; pic = null; iconImg = null; if (!l1) { if (!ghost) return; } }
    if (ghost) l1 = z.only === 2 ? '1' : (s.ghost || 'Your name');
    if (f.caps) { l1 = l1.toUpperCase(); l2 = l2.toUpperCase(); }
    var rows = [], font = function (px) { return (f.weight || 500) + ' ' + px + 'px ' + (f.css || 'serif'); };
    if (pic) rows.push({ img: pic, h: l1 || l2 ? .5 : .94 }); else if (iconImg) rows.push({ img: iconImg, h: .22 });
    if (l1) rows.push({ t: l1, h: l2 ? .52 : z.cut ? .7 : .86 }); if (l2) rows.push({ t: l2, h: .3 });
    var sum = rows.reduce(function (a, r) { return a + r.h; }, 0), k = Math.min(1, .96 / sum), y = H * (z.low ? 1 - sum * k : (1 - sum * k) / 2);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s.ink || '#b08d3e';
    if (ghost && !z.cut) g.globalAlpha = .4;
    rows.forEach(function (r) {
      var h = r.h * k * H;
      if (r.img) { var iw = r.img.naturalWidth || r.img.width || 1, ih = r.img.naturalHeight || r.img.height || 1, q = Math.min(h * .94 / ih, W * .94 / iw); g.drawImage(r.img, (W - iw * q) / 2, y + (h - ih * q) / 2, iw * q, ih * q); }
      else {
        var px = h * (f.scale || 1) * .8; g.font = font(px); var m = g.measureText(r.t), w = Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)) * 1.06;
        if (w > W * .96) { px *= W * .96 / w; g.font = font(px); }
        m = g.measureText(r.t); var a = m.actualBoundingBoxAscent || px * .4, d = m.actualBoundingBoxDescent || px * .2, ty = y + h / 2 + (a - d) / 2; if (z.cut && r === rows[rows.length - 1]) ty = H * .972 - d; /* stands on its bar */ g.fillText(r.t, W / 2, ty);
        if (z.cut) { g.strokeStyle = g.fillStyle; g.lineWidth = px * .035; g.lineJoin = 'round'; g.strokeText(r.t, W / 2, ty); }
      }
      y += h;
    });
    g.globalAlpha = 1;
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
    function wipe(o) { o.traverse(function (m) { if (m.geometry && !m.geometry.rim) m.geometry.dispose(); if (m.material) { if (m.material.map && m.material.map.mine) m.material.map.dispose(); m.material.dispose(); } }); }
    function build(id, s) {
      var key = [id, s.color, s.place, s.style].join('|'); if (key === curKey) return;
      if (cur) { spin.remove(cur.g); wipe(cur.g); }
      seedN = 7; cur = PIECES[id](s); curKey = key; art = [];
      var sheetMap = {}, soft = /tee|sweat|robe|pillow|pouch|elephant/.test(id);
      cur.zones.forEach(function (z) {
        var k = z.px.join() + (z.only || ''), a = sheetMap[k];
        if (!a) { var c = document.createElement('canvas'); c.width = z.px[0]; c.height = z.px[1]; var x = new T.CanvasTexture(c); x.encoding = T.sRGBEncoding; x.anisotropy = R.capabilities.getMaxAnisotropy(); x.mine = true; a = sheetMap[k] = { c: c, x: x, z: z }; art.push(a); }
        z.geo.computeVertexNormals && !z.geo.attributes.normal && z.geo.computeVertexNormals();
        if (z.up) { var u = z.geo.attributes.uv; for (var i = 0; i < u.count; i++) { var p = u.getX(i), q = u.getY(i); u.setXY(i, q, 1 - p); } }
        var m = new T.MeshStandardMaterial(z.cut ? { map: a.x, alphaTest: .45, side: T.DoubleSide, roughness: .38, metalness: .35 } : { map: a.x, envMapIntensity: .7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: soft ? .7 : .35, metalness: 0 });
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
        draw(); var s = R.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = s.width; c.height = s.height; g.fillStyle = '#f8efe6'; g.fillRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); c.toBlob(cb, 'image/png');
      }
    };
  }
  window.NileMock3D = { can: can, create: create, pieces: Object.keys(PIECES) };
})();
