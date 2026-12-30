/* nile-tale.js · the enchanted storybook at the foot of the gold divider (Dec 30 2026).
   Pixie dust pours out of the open pages and, led by one bright spark, writes "Once upon a time" in the air.
   The words melt back into dust, and "Explore the Portfolio" is written in their place and stays.
   The book sits half on the dark wedding side and half on the light shop side, so everything is drawn in two inks:
   pale gold over the dark, deep gold over the light. Styles: nile-night.css section 4. */
(function () {
  'use strict';
  var book = document.querySelector('.wn-book');
  if (!book) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = book.querySelector('.wn-dust'), cx = cv && cv.getContext && cv.getContext('2d');
  var R = Math.random, TAU = Math.PI * 2;

  // a burst of dust as the book is opened, then on to the storybook
  if (!RM) book.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var href = book.href;
    going = true; book.classList.add('wn-go');
    setTimeout(function () { location.href = href; }, 700);
  });
  // coming back with the Back button, the book is as it was
  window.addEventListener('pageshow', function (e) { if (e.persisted) { going = false; book.classList.remove('wn-go'); } });
  var going = false;
  if (!cx) return;

  var W = 0, H = 0, D = 1, split = false, words = [], ready = false;
  var gx = function () { return W / 2; }, gy = function () { return H * 0.7; };
  // [centre, body, halo] of each ink
  var LIGHT = [['255,253,240', '255,222,150', '255,200,110'], ['255,250,235', '255,196,190', '255,150,170'], ['255,255,250', '255,240,205', '255,220,160']];
  var DEEP = [['214,150,40', '190,128,30', '226,168,70'], ['214,120,120', '196,98,106', '232,150,150'], ['236,184,84', '200,146,50', '240,200,120']];
  var sprites = {};
  function sprite(set, i, star) {
    var k = (set === DEEP ? 'd' : 'l') + i + (star ? 's' : '');
    if (sprites[k]) return sprites[k];
    var c = document.createElement('canvas'), n = c.width = c.height = 64, x = c.getContext('2d'), p = set[i];
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + p[0] + ',1)'); g.addColorStop(star ? 0.07 : 0.22, 'rgba(' + p[1] + ',' + (star ? 0.55 : 0.85) + ')');
    g.addColorStop(0.45, 'rgba(' + p[2] + ',.16)'); g.addColorStop(1, 'rgba(' + p[2] + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    if (star) { // four long rays and four short ones
      x.fillStyle = 'rgba(' + p[0] + ',.95)'; x.translate(32, 32);
      [[31, 2.6, 0], [15, 2.2, Math.PI / 4]].forEach(function (r) {
        x.save(); x.rotate(r[2]);
        for (var q = 0; q < 4; q++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -r[0]); x.quadraticCurveTo(0.6, -r[1], r[1], 0); x.lineTo(-r[1], 0); x.quadraticCurveTo(-0.6, -r[1], 0, -r[0]); x.fill(); }
        x.restore();
      });
    }
    return (sprites[k] = c);
  }
  function stamp(x, y, r, a, hue, star, rot) {
    if (a <= 0.01) return;
    var s = sprite(split && x > W / 2 ? DEEP : LIGHT, hue, star);
    cx.globalAlpha = a > 1 ? 1 : a;
    if (rot) { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.drawImage(s, -r, -r, r * 2, r * 2); cx.restore(); }
    else cx.drawImage(s, x - r, y - r, r * 2, r * 2);
  }
  function hue() { var r = R(); return r < 0.2 ? 1 : r < 0.5 ? 2 : 0; }

  // --- the words: each line is drawn once in ink, and the height of its ink is noted so the spark can follow the pen
  function lines(set, size) {
    return set.map(function (t, i) {
      var c = document.createElement('canvas'), x = c.getContext('2d'), f = Math.round(size * t[1]) + 'px "Pinyon Script"';
      x.font = f;
      var w = Math.ceil(x.measureText(t[0]).width + size * 0.7), h = Math.ceil(size * t[1] * 1.55);
      c.width = w; c.height = h;
      x.font = f; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
      var bx = size * 0.35, by = h * 0.66;
      var left = W / 2 - w / 2, mid = W / 2 - left;
      x.fillStyle = '#fff'; x.fillText(t[0], bx, by);
      var d = x.getImageData(0, 0, w, h).data, path = [], pts = [];
      for (var px = 0; px < w; px++) {
        var s = 0, n = 0;
        for (var py = 0; py < h; py++) if (d[(py * w + px) * 4 + 3] > 90) { s += py; n++; if (R() < 0.05) pts.push([px, py]); }
        path[px] = n ? s / n : (px ? path[px - 1] : by);
      }
      for (var k = 0; k < 3; k++) path = path.map(function (v, j) { return (path[Math.max(0, j - 3)] + v + path[Math.min(w - 1, j + 3)]) / 3; });
      // ink
      x.clearRect(0, 0, w, h);
      var g = x.createLinearGradient(0, h * 0.15, 0, h * 0.8);
      var pour = function (stops, glow, blur, lw, line) {
        g = x.createLinearGradient(0, h * 0.15, 0, h * 0.8); stops.forEach(function (q, j) { g.addColorStop(j / (stops.length - 1), q); });
        x.shadowColor = glow; x.shadowBlur = blur; x.fillStyle = g; x.strokeStyle = line; x.lineWidth = lw;
        x.strokeText(t[0], bx, by); x.fillText(t[0], bx, by); x.shadowBlur = 0; x.fillText(t[0], bx, by);
      };
      var side = function (a, b, f2) { x.save(); x.beginPath(); x.rect(a, 0, b - a, h); x.clip(); f2(); x.restore(); };
      var pale = function () { pour(['#fffdf2', '#ffe9b4', '#f3c877'], 'rgba(255,205,120,.95)', size * 0.22, size * 0.014, '#ffe9b4'); };
      var deep = function () { pour(['#b98a2e', '#8d6418', '#6d4a10'], 'rgba(236,184,90,.6)', size * 0.16, size * 0.016, '#8d6418'); };
      if (split) { side(0, mid, pale); side(mid, w, deep); } else pale();
      return { c: c, w: w, h: h, x: left, y: H * t[2] - h / 2, path: path, pts: pts };
    });
  }
  function build() {
    var b = cv.getBoundingClientRect();
    if (!b.width) return;
    D = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = Math.round(b.width * D); H = cv.height = Math.round(b.height * D);
    split = window.innerWidth >= 700;
    var u = W / 1.52;   // the book's own width
    words = [lines([['Once upon a time…', 1, 0.25]], u * 0.168), lines([['Explore', 1, 0.17], ['the Portfolio', 1, 0.345]], u * 0.2)];
    ready = true;
  }

  // --- dust
  var P = [], S = [], T = 0, live = false, raf = 0, last = 0;
  for (var j = 0; j < 26; j++) S.push({ x: 0.08 + R() * 0.84, y: 0.05 + R() * 0.62, p: R() * TAU, s: 0.012 + R() * 0.026, r: 5 + R() * 9, h: hue() });
  function mote(big) { // rises out of the gutter in a widening, swaying cone
    P.push({ k: 0, x: gx() + (R() - 0.5) * W * 0.1, y: gy() + (R() - 0.5) * H * 0.02, vx: (R() - 0.5) * 1.1 * D, vy: -(0.4 + R() * 1.05) * D, l: 0, m: 120 + R() * 170, r: (big ? 7 + R() * 7 : 1.8 + R() * 3.4) * D, h: hue(), star: big, rot: R() * 0.8, p: R() * TAU });
  }
  function swirl() { // two ribbons of dust winding up around each other
    var a = T * 0.05;
    [0, Math.PI].forEach(function (o) { P.push({ k: 1, a: a + o, l: 0, m: 190, r: (2 + R() * 3) * D, h: hue(), j: (R() - 0.5) * 0.05 }); });
  }
  function fling(x, y, sp, n) { while (n--) { var a = R() * TAU, v = sp * (0.3 + R()) * D; P.push({ k: 2, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3 * D, l: 0, m: 34 + R() * 46, r: (R() < 0.16 ? 6 + R() * 6 : 1.6 + R() * 2.6) * D, h: hue(), star: R() < 0.2 }); } }
  function fan() { for (var i = 0; i < 12; i++) { var a = Math.PI * (1.06 + R() * 0.88), v = (3 + R() * 6) * D; P.push({ k: 2, x: gx(), y: gy() - H * 0.03, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: 50 + R() * 40, r: (2 + R() * 6) * D, h: hue(), star: R() < 0.3 }); } }

  // --- the telling: [what, seconds]
  var TALE = [['wait', 0.5], ['write', 1.9, 0], ['hold', 1.1, 0], ['melt', 0.9, 0], ['write', 2.6, 1], ['stay', Infinity, 1]], step = 0, at = 0;
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function pen(L, f, tip) { // draw a line up to fraction f, and let the spark run along it
    var px = f * L.w, soft = L.h * 0.35;
    var c = pen.c || (pen.c = document.createElement('canvas'));
    if (c.width !== L.w || c.height !== L.h) { c.width = L.w; c.height = L.h; }
    var x = c.getContext('2d');
    x.globalCompositeOperation = 'copy'; x.drawImage(L.c, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    var g = x.createLinearGradient(px - soft, 0, px, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent');
    x.fillStyle = g; x.fillRect(0, 0, L.w, L.h);
    cx.globalAlpha = 1; cx.drawImage(c, L.x, L.y);
    if (!tip) return;
    var tx = L.x + px, ty = L.y + L.path[Math.min(L.w - 1, Math.floor(px))];
    fling(tx, ty, 1.3, 3);
    // a trail of dust runs from the pages up to the spark
    var ox = gx(), oy = gy(), qx = ox + (tx - ox) * 1.2, qy = (oy + ty) / 2;
    for (var i = 0; i < 2; i++) { var t = R(), u = 1 - t; P.push({ k: 2, x: u * u * ox + 2 * u * t * qx + t * t * tx, y: u * u * oy + 2 * u * t * qy + t * t * ty, vx: (R() - 0.5) * 0.4 * D, vy: -0.3 * D, l: 0, m: 26 + R() * 20, r: (1.4 + R() * 2.4) * D, h: hue() }); }
    stamp(tx, ty, 21 * D, 1, 2, true, T * 0.05); stamp(tx, ty, 26 * D, 0.6, 0, false);
  }
  function tell(dt) {
    var s = TALE[step], w = words[s[2]] || [], t;
    at += dt; t = Math.min(1, at / s[1]);
    if (s[0] === 'write') {
      var tot = w.reduce(function (n, L) { return n + L.w; }, 0), run = ease(t) * tot;
      w.forEach(function (L) { if (run > 0) pen(L, Math.min(1.35, run >= L.w ? 1.35 : run / L.w), run > 0 && run < L.w); run -= L.w; });
    } else if (s[0] === 'melt') {
      w.forEach(function (L) {
        cx.globalAlpha = Math.pow(1 - t, 1.6); cx.drawImage(L.c, L.x, L.y - t * 6 * D);
        for (var i = 0; i < 7; i++) { var q = L.pts[Math.floor(R() * L.pts.length)]; if (q) P.push({ k: 2, x: L.x + q[0], y: L.y + q[1], vx: (R() - 0.5) * 1.5 * D, vy: -(0.3 + R() * 1.2) * D, l: 0, m: 40 + R() * 50, r: (1.6 + R() * 3.2) * D, h: hue(), star: R() < 0.08 }); }
      });
    } else if (s[0] === 'hold' || s[0] === 'stay') {
      w.forEach(function (L) {
        cx.globalAlpha = 1; cx.drawImage(L.c, L.x, L.y);
        if (s[0] === 'stay' && T % 9 === 0) { var q = L.pts[Math.floor(R() * L.pts.length)]; if (q) P.push({ k: 3, x: L.x + q[0], y: L.y + q[1], l: 0, m: 46, r: (7 + R() * 8) * D, h: 2, star: true }); }
      });
    }
    if (t >= 1 && step < TALE.length - 1) { step++; at = 0; }
  }

  function frame(now) {
    // everything runs on the clock, so fast and slow screens tell the story at the same pace
    var ms = last ? now - last : 17;
    if (ms >= 13) { last = now; if (ready && !window.NileRibbonOn) { paint(Math.min(0.12, ms / 1000), Math.max(1, Math.min(6, Math.round(ms / 16.7)))); } }
    if (live) raf = requestAnimationFrame(frame);
  }
  function pour() { mote(); if (T % 2) mote(); if (T % 9 === 0) mote(true); if (T % 2) swirl(); if (going) { fan(); mote(true); } }
  function move(p) {
    p.l++;
    if (p.k === 0) { p.x += p.vx + Math.sin(p.l * 0.045 + p.p) * 0.4 * D; p.y += p.vy; p.vx *= 1.004; }
    else if (p.k === 1) p.a += 0.035 + p.j * 0.2;
    else if (p.k === 2) { p.x += p.vx; p.y += p.vy; p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.012 * D; }
    return p.l < p.m;
  }
  function paint(dt, n) {
    for (var z = 0; z < n; z++) { T++; pour(); if (z < n - 1) P = P.filter(move); }
    cx.globalAlpha = 1; cx.clearRect(0, 0, W, H);
    for (var s = 0; s < S.length; s++) { var q = S[s], ta = Math.sin(T * q.s + q.p); if (ta > 0) stamp(q.x * W, q.y * H, q.r * D * (0.7 + 0.3 * ta), ta * ta * 0.85, q.h, true); }
    var out = [];
    for (var i = 0; i < P.length; i++) {
      var p = P[i], x, y, f, a;
      if (n && !move(p)) continue;
      out.push(p); f = p.l / p.m; a = Math.sin(Math.PI * Math.min(1, f * 1.02));
      if (p.k === 0) { x = p.x; y = p.y; a *= p.star ? 0.55 + 0.45 * Math.sin(p.l * 0.16 + p.p) : 0.9; }
      else if (p.k === 1) { var rad = W * (0.03 + 0.25 * f * f + p.j); x = gx() + Math.cos(p.a) * rad; y = gy() - H * 0.62 * f + Math.sin(p.a) * rad * 0.2; a *= 0.45 + 0.4 * Math.sin(p.a); }
      else if (p.k === 2) { x = p.x; y = p.y; a = 1 - f; }
      else { x = p.x; y = p.y; }
      stamp(x, y, p.r * (p.star ? 1 : 1.25), a, p.h, p.star, p.rot);
    }
    P = out;
    tell(dt);
  }

  function still() { // reduced motion: one quiet picture, the words already written
    if (!ready) return;
    P = []; for (T = 0; T < 240; T++) { mote(); if (T % 9 === 0) mote(true); P.forEach(function (p) { p.l++; p.x += p.vx || 0; p.y += p.vy || 0; }); P = P.filter(function (p) { return p.l < p.m; }); }
    step = TALE.length - 1; paint(0, 0);
  }
  function begin() {
    build();
    book.classList.add('wn-live');
    if ('ResizeObserver' in window) { var w0 = 0; new ResizeObserver(function () { var w = cv.getBoundingClientRect().width; if (Math.abs(w - w0) > 1) { w0 = w; build(); if (RM) still(); } }).observe(cv); }
    window.addEventListener('resize', function () { if (split !== (window.innerWidth >= 700)) { build(); if (RM) still(); } });
    if (RM) { still(); return; }
    var on = function (v) { if (v && !live) { live = true; last = 0; raf = requestAnimationFrame(frame); } else if (!v) { live = false; cancelAnimationFrame(raf); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { on(es[es.length - 1].isIntersecting); }, { threshold: 0.25 }).observe(book);
    else on(true);
  }
  // the words are drawn on the canvas, so wait for their font (but not for long)
  var started = false, go = function () { if (!started) { started = true; begin(); } };
  if (document.fonts && document.fonts.load) { document.fonts.load('40px "Pinyon Script"', 'Explore').then(go, go); setTimeout(go, 3000); document.fonts.load('40px "Pinyon Script"', 'Explore').then(function () { if (started) { build(); if (RM) still(); } }); }
  else go();
})();
