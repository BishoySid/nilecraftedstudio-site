/* nile-ribbon.js · the ribbon cutting (Dec 30 2026). Loaded only when nile-welcome.js calls for it. Styles: nile-ribbon.css.
   Velvet curtains, a satin ribbon with a double bow, and gold scissors to drag (or tap) to it. The pictures (rb-*.webp) were
   rendered from 3D models. The ribbon is a chain of points that sags, swings and falls on its own, with the satin laid along it;
   it passes between the two blades, and the cut lands wherever they meet it. Then the curtains open onto the site. */
window.NileRibbon = (function () {
  'use strict';
  var HOST = 'Randa', R = Math.random, TAU = Math.PI * 2;
  var up = false;

  function start(o) {
    if (up) return; up = window.NileRibbonOn = true;
    o = o || {};
    var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, back = document.activeElement;
    var box = document.createElement('div');
    box.className = 'rb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'rbT');
    box.innerHTML = '<div class="rb-cur l"></div><div class="rb-cur r"></div><div class="rb-val"></div>' +
      '<div class="rb-top"><p class="rb-eye">Grand opening</p><h2 id="rbT" tabindex="-1">Happy New Year, ' + HOST + '</h2><p class="rb-sub">Your studio is ready to open. Will you cut the ribbon?</p></div>' +
      '<canvas aria-hidden="true"></canvas>' +
      '<div class="rb-sc" aria-hidden="true"></div>' +
      '<div class="rb-act"><button type="button" class="rb-btn" data-cut>Cut the ribbon</button><button type="button" class="rb-later" data-later>Not just yet</button></div>' +
      '<div class="rb-card" hidden><img src="logo-main.webp?v=20261213r" alt="Nile Crafted Studio" width="960" height="430"><h2 tabindex="-1">Now open</h2><p>Congratulations, ' + HOST + '. The doors of your studio are open to the world.</p><p class="rb-eye rb-date"></p><button type="button" class="rb-btn" data-in-now>Step inside</button></div>';
    var others = Array.prototype.filter.call(document.body.children, function (n) { return n.tagName !== 'SCRIPT' && !n.inert; });
    others.forEach(function (n) { n.inert = true; });
    document.body.appendChild(box);
    var over = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; window.scrollTo(0, 0);
    var btn = box.querySelector('[data-cut]'), sc = box.querySelector('.rb-sc'), card = box.querySelector('.rb-card');
    box.querySelector('h2').focus({ preventScroll: true });

    var cv = box.querySelector('canvas'), x = cv.getContext('2d'), W, H, D, U, L = [], bits = [], cut = -1, loose = false, raf = 0, T = 0, dead = false, shells = 0;
    /* ---- the rendered pictures: u is pixels per unit, x and y where the picture's own zero point sits ---- */
    var P = { bow: { x: 1.45, y: 0.85, w: 2.9 }, tl: { x: 1, y: 0.15, w: 1.3 }, tr: { x: 0.3, y: 0.15, w: 1.3 }, sa: { x: 0.85, y: 1.45, w: 1.7 }, sb: { x: 0.85, y: 1.45, w: 1.7 }, band: { x: 0, y: 0.31, w: 6 } }, show = 0, ready = false;
    Promise.all(Object.keys(P).map(function (k) {
      return new Promise(function (res) {
        var m = new Image(), q = P[k]; m.onerror = res; m.src = 'rb-' + k + '.webp?v=20261230';
        m.onload = function () {
          q.m = m; q.u = m.width / q.w; q.h = m.height / q.u;
          if (k !== 'band') { // a small dark copy: drawn large it is a soft shadow
            var c = q.s = document.createElement('canvas'), g; c.width = Math.ceil(q.w * 14) + 6; c.height = Math.ceil(q.h * 14) + 6; g = c.getContext('2d');
            g.drawImage(m, 3, 3, q.w * 14, q.h * 14); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#14020a'; g.fillRect(0, 0, c.width, c.height);
          }
          res();
        };
      });
    })).then(function () { ready = true; });
    function put(k, px, py, an, u) { var q = P[k]; if (!q.m) return; x.save(); x.translate(px, py); x.rotate(an); x.drawImage(q.m, -q.x * u, -q.y * u, q.w * u, q.h * u); x.restore(); }
    function shade(k, px, py, an, u, a) { var q = P[k], e = 3 / 14; if (!q.s) return; x.save(); x.globalAlpha = a * show; x.translate(px, py); x.rotate(an); x.drawImage(q.s, -(q.x + e) * u, -(q.y + e) * u, (q.w + e * 2) * u, (q.h + e * 2) * u); x.restore(); }
    /* ---- the ribbon ---- */
    var N, bowAt, seg, bu, ry;   // bu: how many pixels one unit of the bow measures
    function lay() {
      D = Math.min(window.devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; cv.width = W * D; cv.height = H * D;
      U = Math.max(0.62, Math.min(1.25, Math.min(W / 900, H / 760))); bu = Math.max(74, Math.min(160, 128 * U)); ry = Math.min(H * 0.56, Math.max(H * 0.485, box.querySelector('.rb-top').offsetTop + box.querySelector('.rb-top').offsetHeight + bu * (H < 520 ? 0.3 : 0.62)));
      if (H >= 520) bu = Math.min(bu, Math.max(62, (box.querySelector('.rb-act').offsetTop - 12 - ry) / 2.3)); // the tails end above the button
      var tp = box.querySelector('.rb-top'); box.style.setProperty('--seam', (tp.offsetTop + tp.offsetHeight + 6) / H * 100 + '%'); // no gold line behind the words
      if (cut >= 0) return;
      N = Math.max(26, Math.round(W / 22)); L = []; seg = (W + 90) / (N - 1) * 1.0022;
      for (var i = 0; i < N; i++) { var px = -45 + (W + 90) * i / (N - 1), py = ry + Math.sin(Math.PI * i / (N - 1)) * 16; L.push({ x: px, y: py, a: px, b: py }); }
      bowAt = Math.round((N - 1) / 2);
    }
    function sim() {
      var i, p, q, vx, vy;
      for (i = 0; i < N; i++) {
        p = L[i]; if ((i === 0 || i === N - 1) && !loose) continue;
        vx = (p.x - p.a) * 0.988; vy = (p.y - p.b) * 0.988; p.a = p.x; p.b = p.y;
        p.x += vx + Math.sin(T * 0.03 + i * 0.5) * 0.012; p.y += vy + (cut < 0 ? 0.05 + (i === bowAt ? 0.1 : 0) : 0.3);
      }
      for (var k = 0; k < (cut < 0 ? 40 : 22); k++) for (i = 0; i < N - 1; i++) {
        if (i === cut) continue;
        p = L[i]; q = L[i + 1]; var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, f = (d - seg) / d / 2, pf = i === 0 && !loose, qf = i + 1 === N - 1 && !loose;
        if (!pf) { p.x += dx * f * (qf ? 2 : 1); p.y += dy * f * (qf ? 2 : 1); }
        if (!qf) { q.x -= dx * f * (pf ? 2 : 1); q.y -= dy * f * (pf ? 2 : 1); }
      }
    }
    function path(a, b) { // the chain as a smooth line, in short steps
      var m = [], i, j, p, q, h, z, t, k = Math.max(3, Math.round(seg / 5));
      for (i = a; i < b; i++) for (j = 0; j < k; j++) {
        p = L[i]; q = L[i + 1]; h = i > a ? L[i - 1] : p; z = i + 2 <= b ? L[i + 2] : q; t = j / k;
        var ca = function (v) { return 0.5 * (2 * p[v] + (q[v] - h[v]) * t + (2 * h[v] - 5 * p[v] + 4 * q[v] - z[v]) * t * t + (3 * p[v] - h[v] - 3 * q[v] + z[v]) * t * t * t); };
        m.push({ x: ca('x'), y: ca('y'), u: i + t });
      }
      m.push({ x: L[b].x, y: L[b].y, u: b }); return m;
    }
    function cast(m) { // its shadow on the velvet
      x.lineJoin = 'round'; x.strokeStyle = '#14020a';
      [0.72, 0.66, 0.6, 0.54, 0.48, 0.42, 0.36, 0.3].forEach(function (e) { x.globalAlpha = 0.062 * show; x.lineWidth = bu * e; x.beginPath(); m.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p.x + bu * 0.05, p.y + bu * 0.17); }); x.stroke(); });
      x.globalAlpha = show;
    }
    function band(m, from, to) { // the satin picture, laid along the line in thin slices
      var q = P.band, i, p, n, dx, dy, d, an, last = null, ht = 0.62 * bu, sag = 0.34 * ht;
      for (i = 0; i < m.length - 1; i++) {
        p = m[i]; n = m[i + 1]; dx = n.x - p.x; dy = n.y - p.y; d = Math.sqrt(dx * dx + dy * dy); an = Math.atan2(dy, dx);
        var turn = last === null ? 0 : Math.abs(Math.atan2(Math.sin(an - last), Math.cos(an - last))); last = an;
        var g = Math.pow((p.u - bowAt) * seg / (bu * 0.6), 4), w = 1 - 0.42 * Math.exp(-g);           // gathered at the knot
        if (cut >= 0) w *= 1 - 0.3 * Math.pow(Math.sin(p.u * 0.3 + T * 0.07), 2);              // flutters as it falls
        var gone = function (u) { var e = Math.min(from ? (u - from) * seg : 1e6, to ? (to - u) * seg : 1e6); return Math.max(0, 1 - e / sag); }, top = gone(p.u), nxt = gone(n.u), hw = ht * w; // the slanted cut
        var len = d + 0.9 + hw * turn * 0.5, sx = q.m ? Math.min(((p.u * seg / bu) % 6) * q.u, q.m.width - 4) : 0;
        x.save(); x.translate(p.x, p.y); x.rotate(an);
        if (top || nxt) { x.beginPath(); x.moveTo(-0.5, (top - 0.5) * hw); x.lineTo(d + 1.4, (nxt - 0.5) * hw); x.lineTo(d + 1.4, hw * 0.5); x.lineTo(-0.5, hw * 0.5); x.clip(); }
        if (q.m) x.drawImage(q.m, sx, 0, Math.max(1, Math.min(len / bu * q.u, q.m.width - sx)), q.m.height, 0, -hw / 2, len, hw);
        else { x.fillStyle = '#c77b80'; x.fillRect(0, -hw / 2, len, hw); }
        var glint = Math.pow(Math.max(0, Math.sin(p.u * 0.16 - T * 0.016)), 14) * 0.2; // light slides along the satin
        if (glint > 0.01 && !top) { x.globalAlpha = glint * show; x.fillStyle = '#fff0e6'; x.fillRect(0, -0.44 * ht * w, d + 0.3, 0.88 * ht * w); }
        x.restore();
      }
    }
    function bow(dark) {
      var p = L[bowAt], q = L[Math.max(0, bowAt - 1)], r = L[bowAt + 1 <= N - 1 && cut !== bowAt ? bowAt + 1 : bowAt], an = Math.max(-0.9, Math.min(0.9, Math.atan2(r.y - q.y, r.x - q.x)));
      var sw = Math.max(-0.45, Math.min(0.45, (p.x - p.a) * 0.06)), lift = cut >= 0 ? Math.min(0.5, Math.max(0, p.y - p.b) * 0.035) : 0, f = dark ? shade : put, a = dark ? 0.5 : 0, o = dark ? bu * 0.13 : 0;
      var tx = p.x + o * 0.4, ty = p.y + o;
      f('tl', tx, ty, an * 0.3 - sw + Math.sin(T * 0.025) * 0.022 + lift, bu, a); f('tr', tx, ty, an * 0.3 - sw + Math.sin(T * 0.025 + 1.3) * 0.022 - lift, bu, a);
      f('bow', tx, ty, an + Math.sin(T * 0.02) * 0.006, bu, a);
    }
    /* ---- confetti, gold dust and fireworks ---- */
    var COL = ['#f6e2ac', '#e9c46a', '#e7b0a6', '#fff6e2', '#c98b80', '#a9c5dd'];
    function pop(cx, cy, n, v, paper) { for (var i = 0; i < n; i++) { var a = paper ? -Math.PI / 2 + (R() - 0.5) * 2.6 : R() * TAU, s = v * (0.35 + R()); bits.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, f: paper ? 0.0045 + R() * 0.003 : 0.012 + R() * 0.008, c: COL[Math.floor(R() * COL.length)], p: paper, r: paper ? 4 + R() * 5 : 1.4 + R() * 2, w: R() * TAU, q: 0.05 + R() * 0.16 }); } }
    var G = {};
    function glow(c) { if (G[c]) return G[c]; var k = document.createElement('canvas'); k.width = k.height = 40; var q = k.getContext('2d'), g = q.createRadialGradient(20, 20, 0, 20, 20, 20); g.addColorStop(0, c); g.addColorStop(0.2, c + '88'); g.addColorStop(1, c + '00'); q.fillStyle = g; q.fillRect(0, 0, 40, 40); return (G[c] = k); }
    function drift() { bits = bits.filter(function (b) {
        b.x += b.vx; b.y += b.vy; b.l -= b.f; b.vx *= b.p ? 0.975 : 0.982; b.vy = b.vy * (b.p ? 0.975 : 0.982) + (b.p ? 0.085 : 0.03);
        b.w += b.q;
        return b.l > 0 && b.y < H + 30;
      }); }
    function rain() {
      bits.forEach(function (b) {
        x.globalAlpha = Math.min(1, b.l * 2.4); x.fillStyle = b.c;
        if (b.p) { x.save(); x.translate(b.x + Math.sin(b.w * 0.6) * 6, b.y); x.rotate(b.w * 0.5); x.scale(1, Math.cos(b.w)); x.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); x.restore(); }
        else { x.beginPath(); x.arc(b.x, b.y, b.r, 0, TAU); x.fill(); x.globalAlpha *= 0.8; x.drawImage(glow(b.c), b.x - b.r * 5, b.y - b.r * 5, b.r * 10, b.r * 10); }
      });
      x.globalAlpha = 1;
    }
    /* ---- scissors ---- */
    var S = { x: 0, y: 0, tx: 0, ty: 0, o: 15, r: 0.2 }, held = false, auto = null, su = 100, flash = 0, home = function () { su = Math.max(76, Math.min(165, 132 * U)); S.tx = W / 2 + (H < 520 ? W * 0.36 : Math.min(bu * 1.95, W * 0.3)); S.ty = Math.min(H - su * 1.2 - (H < 520 ? 0 : 84), ry + su * 1.5); sc.style.width = su * 1.5 + 'px'; sc.style.height = su * 2.7 + 'px'; sc.style.margin = su * -1.35 + 'px 0 0 ' + su * -0.75 + 'px'; };
    function tipY() { return S.y - su * 0.66; }   // where the ribbon sits between the open blades
    function place() {
      S.x += (S.tx - S.x) * (held ? 0.55 : 0.12); S.y += (S.ty - S.y) * (held ? 0.55 : 0.12);
      sc.style.transform = 'translate(' + S.x.toFixed(1) + 'px,' + S.y.toFixed(1) + 'px)';
      var lean = cut >= 0 ? 0.5 : held || auto ? Math.max(-0.16, Math.min(0.16, (S.tx - S.x) * 0.002)) : 0.2 + Math.sin(T * 0.035) * 0.035;
      S.r += (lean - S.r) * 0.09; if (flash > 0) flash -= 0.035;
    }
    function lineAt(px) { for (var i = 0; i < N - 1; i++) if (L[i].x <= px && L[i + 1].x > px) return { i: i, y: L[i].y + (L[i + 1].y - L[i].y) * (px - L[i].x) / (L[i + 1].x - L[i].x) }; return null; }
    sc.addEventListener('pointerdown', function (e) { if (cut >= 0 || auto) return; held = { x: e.clientX, y: e.clientY, sx: S.x, sy: S.y, m: 0 }; try { sc.setPointerCapture(e.pointerId); } catch (z) {} });
    sc.addEventListener('pointermove', function (e) { if (!held) return; held.m = Math.max(held.m, Math.hypot(e.clientX - held.x, e.clientY - held.y)); S.tx = held.sx + e.clientX - held.x; S.ty = held.sy + e.clientY - held.y; });
    var drop = function () { if (!held) return; var tap = held.m < 8; held = false; if (cut >= 0 || auto) return; if (tap) fly(); else home(); };
    sc.addEventListener('pointerup', drop); sc.addEventListener('pointercancel', drop);
    function fly() { // tapped: the scissors do the travelling
      if (cut >= 0 || auto) return; held = false; auto = { t: 0 }; btn.disabled = true;
      if (RM) { snip(bowAt + 2); return; }
      S.tx = W / 2 + Math.min(bu * 1.75, W * 0.315); var at = lineAt(S.tx); S.ty = (at ? at.y : ry) + su * 0.66;
    }
    function snip(i) {
      if (cut >= 0) return;
      cut = Math.max(1, Math.min(N - 3, i)); if (cut === bowAt) cut++; if (cut === bowAt - 1) cut--;
      held = false; box.classList.add('snip'); sound(); try { if (navigator.vibrate) navigator.vibrate([18, 60, 30]); } catch (e) {}
      var p = L[cut]; if (!RM) { pop(p.x, p.y, 70, 5, false); for (var k = 0; k < N; k++) { var near = Math.exp(-Math.abs(k - cut) / 5); L[k].a += (k <= cut ? 1 : -1) * (1 + 3.4 * near); L[k].b += 2.4 * near; } }
      box.querySelector('.rb-date').innerHTML = 'Ribbon cut by ' + HOST + '<br>' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      flash = 1; slow = 46; setTimeout(function () { S.tx = S.x + 70; S.ty = H + su * 1.8; }, RM ? 0 : 420);
      if (o.done) o.done();
      setTimeout(function () { loose = true; box.classList.add('cut'); if (!RM) { pop(W * 0.12, H * 0.72, 70, 13, true); pop(W * 0.88, H * 0.72, 70, 13, true); shells = 9; } card.hidden = false; box.removeAttribute('aria-labelledby'); box.setAttribute('aria-label', 'Now open'); card.querySelector('h2').focus({ preventScroll: true }); }, RM ? 0 : 1900);
    }
    var last = 0, slow = 0, half = 0;
    function frame(now) { // on the clock, so it moves at the same pace on every screen
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var ms = last && now ? now - last : 17; if (ms < 13) return; last = now || 0;
      for (var n = Math.max(1, Math.min(6, Math.round(ms / 16.7))); n > 0; n--) { if (slow > 0) { slow--; half++; if (half % 3) { if (flash > 0) flash -= 0.02; continue; } } tick(); } // the snip itself plays in slow motion
      draw();
    }
    function tick() {
      T++;
      if (cut < 0) {
        var at = lineAt(S.x), d = at ? tipY() - at.y : 999;
        if (auto && !auto.close && Math.abs(S.x - S.tx) < 4 && Math.abs(d) < 10) auto.close = 1;
        if (held && at && d < 6) { auto = { close: 1 }; S.tx = S.x; S.ty = at.y + su * 0.66; held = false; btn.disabled = true; }
        if (auto && auto.close) { auto.c = (auto.c || 0) + 1; S.o += auto.c < 14 ? (21 - S.o) * 0.16 : -2.6; if (auto.c >= 14 && S.o <= 1.5) { S.o = 1.5; snip(at ? at.i : bowAt + 2); } }
        else S.o += (14 + Math.sin(T * 0.05) * 2 - S.o) * 0.2;
      } else { if (!flash || flash < 0.4) S.o += (12 - S.o) * 0.06; }
      sim(); place();
      if (shells > 0 && T % 26 === 0) { shells--; pop(W * (0.12 + R() * 0.76), H * (0.1 + R() * 0.35), 54, 4.6, false); }
      drift();
    }
    function star(px, py, a) { // the glint on the blades as they close
      var R0 = su * (0.35 + 0.75 * a); x.save(); x.translate(px, py); x.rotate(0.3 + (1 - a) * 0.5); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, a * 1.4);
      x.drawImage(glow('#fff1cf'), -R0 * 0.7, -R0 * 0.7, R0 * 1.4, R0 * 1.4); x.fillStyle = '#fffaf0';
      for (var i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -R0 * (i % 2 ? 0.6 : 1)); x.quadraticCurveTo(R0 * 0.03, -R0 * 0.03, R0 * 0.09, 0); x.lineTo(-R0 * 0.09, 0); x.quadraticCurveTo(-R0 * 0.03, -R0 * 0.03, 0, -R0 * (i % 2 ? 0.6 : 1)); x.fill(); }
      x.restore();
    }
    function draw() {
      x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
      if (ready && !show) { show = 1; cv.classList.add('on'); } // the canvas fades in as one picture
      if (show > 0) {
        x.globalAlpha = show;
        var parts = L[bowAt].y < H + 400 || L[0].y < H + 300 || L[N - 1].y < H + 300 ? (cut < 0 ? [[path(0, N - 1), 0, 0]] : [[path(cut + 1, N - 1), cut + 1, 0], [path(0, cut), 0, cut]]) : [], an = S.o * Math.PI / 180, on = S.y < H + su * 1.5;
        parts.forEach(function (m) { cast(m[0]); }); if (parts.length) bow(true);
        if (on) { shade('sa', S.x + su * 0.08, S.y + su * 0.16, S.r - an, su, 0.4); shade('sb', S.x + su * 0.08, S.y + su * 0.16, S.r + an, su, 0.4); put('sa', S.x, S.y, S.r - an, su); }
        parts.forEach(function (m) { band(m[0], m[1], m[2]); }); if (parts.length) bow(false);
        if (on) put('sb', S.x, S.y, S.r + an, su);
        if (flash > 0) star(S.x + Math.sin(S.r) * su * 1.05, S.y - Math.cos(S.r) * su * 1.05, flash);
        x.globalAlpha = 1;
      }
      rain();
    }
    /* ---- two snips and a run of small bells ---- */
    function sound() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        var c = new AC(), t = c.currentTime + 0.02;
        [0, 0.09].forEach(function (d, j) {
          var n = Math.floor(c.sampleRate * 0.07), b = c.createBuffer(1, n, c.sampleRate), v = b.getChannelData(0); for (var i = 0; i < n; i++) v[i] = (R() * 2 - 1) * Math.pow(1 - i / n, 3);
          var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = j ? 3200 : 2100; g.gain.value = 0.35; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t + d);
        });
        [79, 83, 86, 91, 95, 98].forEach(function (m, i) { // G major, to sit with the music box
          var s = c.createOscillator(), g = c.createGain(), w = t + 0.35 + i * 0.11; s.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(0.0001, w); g.gain.exponentialRampToValueAtTime(0.09, w + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, w + 1.5); s.connect(g); g.connect(c.destination); s.start(w); s.stop(w + 1.6);
        });
        setTimeout(function () { c.close(); }, 3500);
      } catch (e) {}
    }
    function end() {
      if (dead) return; box.classList.add('out');
      others.forEach(function (n) { n.inert = false; }); document.documentElement.style.overflow = over;
      window.removeEventListener('resize', fit); document.removeEventListener('keydown', key);
      if (back && back.focus && back !== document.body) back.focus({ preventScroll: true });
      setTimeout(function () { dead = true; cancelAnimationFrame(raf); box.remove(); up = window.NileRibbonOn = false; }, RM ? 0 : 750);
    }
    function key(e) {
      if (e.key === 'Escape') { end(); return; }
      if (e.key !== 'Tab') return; // keep the keyboard inside
      var f = cut < 0 ? [btn, box.querySelector('[data-later]')] : [card.querySelector('.rb-btn')], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
    function fit() { lay(); if (cut < 0 && !auto) home(); }
    btn.addEventListener('click', fly);
    box.querySelector('[data-later]').addEventListener('click', end);
    card.querySelector('.rb-btn').addEventListener('click', end);
    document.addEventListener('keydown', key); window.addEventListener('resize', fit);
    lay(); home(); S.x = S.tx; S.y = H + su * 1.6;
    for (var w = 0; w < 160; w++) sim();
    frame();
  }
  return { start: start };
})();
