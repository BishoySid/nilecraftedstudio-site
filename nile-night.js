/* nile-night.js · Dec 13 2026 refresh (home page). Styles: nile-night.css.
   - Hangs a curtain of warm string lights from the top of the wedding column (#L).
   - Drifts gold dust up out of the open storybook (.wn-book) while it is on screen. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  // fixed pseudo-random so every visit hangs the same lights
  function rng(seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }

  var col = document.getElementById('L');
  if (col) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wn-lights');
    svg.setAttribute('aria-hidden', 'true');
    col.insertBefore(svg, col.firstChild);
    var lastW = 0;
    var hang = function () {
      var w = Math.round(col.clientWidth), h = Math.round(svg.getBoundingClientRect().height) || 180;
      if (!w || w === lastW) return;
      lastW = w;
      var r = rng(7), n = Math.max(7, Math.round(w / 46)), out = [];
      out.push('<defs><radialGradient id="wnG"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".95"/><stop offset=".28" stop-color="#ffc977" stop-opacity=".45"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>');
      for (var i = 0; i < n; i++) {
        var x = 12 + i * (w - 24) / (n - 1) + (r() - 0.5) * 10;
        var len = h * (0.35 + 0.65 * r());
        out.push('<path d="M' + x.toFixed(1) + ' 0V' + len.toFixed(1) + '" stroke="#6a5038" stroke-width=".8" opacity=".75"/>');
        for (var y = 14 + r() * 14; y < len; y += 24 + r() * 10) {
          var d = (r() * 3.4).toFixed(2);
          out.push('<g class="b" style="animation-delay:-' + d + 's"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13" fill="url(#wnG)"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.3" fill="#fff3d6"/></g>');
        }
      }
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.innerHTML = out.join('');
    };
    hang();
    if ('ResizeObserver' in window) { var roL = new ResizeObserver(hang); roL.observe(col); }
    // twinkle only while the column is on screen
    if ('IntersectionObserver' in window) {
      var ioL = new IntersectionObserver(function (es) { svg.classList.toggle('wn-off', !es[0].isIntersecting); }, { rootMargin: '60px' });
      ioL.observe(col);
    }
  }

  var book = document.querySelector('.wn-book');
  if (!book) return;
  var cv = book.querySelector('.wn-dust'), cx = cv && cv.getContext && cv.getContext('2d');
  if (!cx) return;
  var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), live = false, raf = 0, T = 0;
  var fit = function () { var b = cv.getBoundingClientRect(); W = cv.width = Math.round(b.width * dpr); H = cv.height = Math.round(b.height * dpr); };
  fit();
  if ('ResizeObserver' in window) { var roB = new ResizeObserver(fit); roB.observe(cv); }
  var R = Math.random, P = [], B = [], S = [], burst = false;
  var GOLD = '255,214,140', PALE = '255,246,224', ROSE = '255,190,180';
  // the gutter of the open book, and where the logo floats (fractions of the stage)
  var gx = function () { return W * 0.5; }, gy = function () { return H * 0.66; }, ly = function () { return H * 0.24; };
  var mote = function () { // rises out of the gutter in a widening cone
    var sp = 0.35 + R() * 0.9;
    P.push({ k: 0, x: gx() + (R() - 0.5) * W * 0.06, y: gy(), vx: (R() - 0.5) * 0.9 * dpr, vy: -sp * dpr, l: 0, m: 110 + R() * 160, r: (0.5 + R() * 1.8) * dpr, c: R() < 0.18 ? ROSE : (R() < 0.5 ? PALE : GOLD) });
  };
  var orb = function () { // spirals up around the beam toward the logo
    P.push({ k: 1, a: R() * 6.28, w: (R() < 0.5 ? -1 : 1) * (0.025 + R() * 0.02), l: 0, m: 200 + R() * 90, r: (0.8 + R() * 1.4) * dpr, c: R() < 0.25 ? ROSE : GOLD });
  };
  for (var i = 0; i < 9; i++) B.push({ x: R(), y: 0.15 + R() * 0.55, r: 6 + R() * 16, v: 0.00012 + R() * 0.0002, p: R() * 6.28, c: R() < 0.3 ? ROSE : GOLD });
  for (var j = 0; j < 14; j++) S.push({ a: R() * 6.28, d: 0.16 + R() * 0.3, p: R() * 6.28, s: 0.02 + R() * 0.03, r: 1.6 + R() * 2.4 });
  var star = function (x, y, r, a) {
    cx.fillStyle = 'rgba(' + PALE + ',' + a.toFixed(3) + ')';
    cx.beginPath(); cx.moveTo(x, y - r * 3); cx.quadraticCurveTo(x, y, x + r * 3, y); cx.quadraticCurveTo(x, y, x, y + r * 3); cx.quadraticCurveTo(x, y, x - r * 3, y); cx.quadraticCurveTo(x, y, x, y - r * 3); cx.fill();
  };
  var draw = function () {
    T++;
    cx.clearRect(0, 0, W, H);
    // soft bokeh drifting up behind everything
    for (var b = 0; b < B.length; b++) {
      var o = B[b]; o.y -= o.v; if (o.y < 0.05) o.y = 0.7;
      var ba = 0.1 + 0.06 * Math.sin(T * 0.02 + o.p), bx = o.x * W, by = o.y * H, br = o.r * dpr;
      var bg = cx.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(' + o.c + ',' + ba.toFixed(3) + ')'); bg.addColorStop(0.7, 'rgba(' + o.c + ',' + (ba * 0.6).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(' + o.c + ',0)');
      cx.fillStyle = bg; cx.beginPath(); cx.arc(bx, by, br, 0, 6.3); cx.fill();
    }
    mote(); mote(); if (T % 2) mote(); if (T % 3 === 0) orb();
    if (burst) { for (var u = 0; u < 9; u++) mote(); orb(); orb(); }
    P = P.filter(function (p) { return p.l < p.m; });
    for (var i = 0; i < P.length; i++) {
      var p = P[i], x, y; p.l++;
      var f = p.l / p.m, a = Math.sin(Math.PI * f);
      if (p.k === 0) { p.x += p.vx + Math.sin(p.l * 0.05 + i) * 0.25 * dpr; p.y += p.vy; p.vx *= 1.003; x = p.x; y = p.y; }
      else { p.a += p.w; var rad = W * (0.05 + 0.2 * f); x = gx() + Math.cos(p.a) * rad; y = gy() - (gy() - ly()) * f + Math.sin(p.a) * rad * 0.18; a *= 0.55 + 0.45 * Math.max(0, Math.sin(p.a)); }
      cx.fillStyle = 'rgba(' + p.c + ',' + (a * 0.9).toFixed(3) + ')';
      cx.beginPath(); cx.arc(x, y, p.r, 0, 6.3); cx.fill();
      if (p.r > 1.9 * dpr && a > 0.5) star(x, y, p.r * 0.6, a * 0.8);
    }
    // twinkling stars hung around the logo
    for (var s = 0; s < S.length; s++) {
      var q = S[s], ta = Math.max(0, Math.sin(T * q.s + q.p));
      star(gx() + Math.cos(q.a) * W * q.d, ly() + Math.sin(q.a) * H * q.d * 0.5, q.r * dpr * 0.5, ta * 0.85);
    }
    if (live) raf = requestAnimationFrame(draw);
  };
  // a burst of dust as the book is opened, then on to the storybook
  if (!RM) book.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var href = book.href;
    burst = true; book.classList.add('wn-go');
    setTimeout(function () { location.href = href; }, 650);
  });
  if (RM) { for (var z = 0; z < 150; z++) { mote(); mote(); if (z % 3 === 0) orb(); P.forEach(function (p) { p.l++; if (p.k === 0) { p.x += p.vx; p.y += p.vy; } else p.a += p.w; }); } draw(); return; }
  if ('IntersectionObserver' in window) {
    var ioB = new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting;
      if (on && !live) { live = true; raf = requestAnimationFrame(draw); }
      else if (!on) { live = false; cancelAnimationFrame(raf); }
    }, { rootMargin: '80px' });
    ioB.observe(book);
  } else { live = true; draw(); }
})();
