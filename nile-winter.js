/* nile-winter.js · Christmas and New Year dressing for the home page. Styles: nile-winter.css.
   - Gentle falling snow, with an on/off button that is remembered. No falling snow for reduced-motion visitors.
   - Pine garland over the two columns, snow resting on the two cards, and a greeting.
   Takes itself down on Jan 7, 2027 (New York). The greeting turns to "Happy New Year" on Dec 27. */
(function () {
  'use strict';
  var NY = function (iso) { return Date.parse(iso + 'T00:00:00-05:00'); };
  var now = Date.now();
  if (now >= NY('2027-01-07')) return;
  var newYear = now >= NY('2026-12-27');
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  root.classList.add('nw-on');
  if (newYear) root.classList.add('nw-ny');

  // fixed pseudo-random, so the garland and snow caps look the same on every visit
  function rng(seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }
  function f(n) { return n.toFixed(1); }
  function svgEl(cls) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
    return s;
  }

  /* ---------- garland, greeting and snow caps ---------- */
  var first = document.getElementById('glFirst');
  if (first) {
    var gar = svgEl('nw-garland');
    first.appendChild(gar);

    var greet = document.createElement('p');
    greet.className = 'nw-greet';
    greet.textContent = newYear ? 'Happy New Year' : 'Merry Christmas';
    first.appendChild(greet);

    var GREENS = ['#1f3d2b', '#2f5a3c', '#47764d', '#6d9366'];
    var DEFS = '<defs>' +
      [['nwGold', '#fff3cf', '#d9b35c', '#8f6b22'], ['nwWine', '#e0a3a0', '#97383f', '#541a21'], ['nwRose', '#fff0ec', '#dca59b', '#a5675f']].map(function (c) {
        return '<radialGradient id="' + c[0] + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + c[1] + '"/><stop offset=".45" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[3] + '"/></radialGradient>';
      }).join('') +
      '<radialGradient id="nwGlow"><stop offset="0" stop-color="#fffbe6"/><stop offset=".22" stop-color="#ffe3a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="nwBow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b14a50"/><stop offset="1" stop-color="#6d222a"/></linearGradient></defs>';

    var bauble = function (x, y, r, fill) {
      return '<path d="M' + f(x) + ' ' + f(y - r - 5) + 'v5" stroke="#c6a65a" stroke-width=".9"/>' +
        '<rect x="' + f(x - 1.7) + '" y="' + f(y - r - 1.8) + '" width="3.4" height="2.6" rx=".7" fill="#c6a65a"/>' +
        '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="url(#' + fill + ')"/>';
    };
    var bow = function (x, y, s) {
      return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + s + ')" fill="url(#nwBow)" stroke="#d9b35c" stroke-width=".8" stroke-linejoin="round">' +
        '<path d="M-2 2C-7 14-13 24-19 33l8-1 4 6C-3 26 0 14 1 3z"/><path d="M2 2C7 14 13 24 19 33l-8-1-4 6C3 26 0 14-1 3z"/>' +
        '<path d="M0 0C-9-13-26-16-29-8c-2 8 0 15 5 16C-15 9-6 5 0 0z"/><path d="M0 0C9-13 26-16 29-8c2 8 0 15-5 16C15 9 6 5 0 0z"/>' +
        '<path d="M-4-1C-12-7-20-9-25-6M4-1C12-7 20-9 25-6" fill="none" stroke="#51161d" stroke-width="1" opacity=".55"/>' +
        '<rect x="-5" y="-5.5" width="10" height="11" rx="3.6"/></g>';
    };

    var drawGarland = function (w) {
      var phone = w < 700, r = rng(23);
      var n = Math.max(2, 2 * Math.round(w / (phone ? 130 : 190) / 2)); // even, so a hanging point falls on the divider
      var span = w / n, sag = phone ? 13 : w < 1100 ? 17 : 24, top = 9, k = phone ? 0.72 : w < 1100 ? 0.84 : 1;
      var needles = ['', '', '', ''], frost = '', hang = '', lights = '';
      for (var i = 0; i < n; i++) {
        var steps = Math.round(span / 2.1);
        for (var j = 0; j < steps; j++) {
          var t = j / steps, x = (i + t) * span, y = top + sag * 4 * t * (1 - t);
          var ang = Math.atan2(sag * 4 * (1 - 2 * t), span), full = k * (0.85 + 0.35 * Math.sin(Math.PI * t));
          for (var q = 0; q < 4; q++) {
            var a = ang + (q % 2 ? 1 : -1) * (0.35 + r() * 0.95), len = (8 + r() * 8) * full, oy = (r() - 0.5) * 7 * k;
            var seg = 'M' + f(x) + ' ' + f(y + oy) + 'l' + f(Math.cos(a) * len) + ' ' + f(Math.sin(a) * len);
            needles[Math.min(3, Math.floor(r() * 3 + q / 4))] += seg;
            if (q === 0 && r() < 0.34) frost += 'M' + f(x + Math.cos(a) * len * 0.45) + ' ' + f(y + oy + Math.sin(a) * len * 0.45) + 'l' + f(Math.cos(a) * len * 0.5) + ' ' + f(Math.sin(a) * len * 0.5);
          }
        }
        var at = function (t) { return [(i + t) * span, top + sag * 4 * t * (1 - t)]; };
        var m = at(0.5), a1 = at(0.27), a2 = at(0.73);
        hang += bauble(m[0], m[1] + 15 * k, 7.5 * k, i % 2 ? 'nwWine' : 'nwGold') +
          bauble(a1[0], a1[1] + 12 * k, 5.4 * k, i % 2 ? 'nwGold' : 'nwRose') +
          bauble(a2[0], a2[1] + 12 * k, 5.4 * k, i % 2 ? 'nwRose' : 'nwWine');
        [0.13, 0.38, 0.62, 0.87].forEach(function (t) {
          var p = at(t);
          lights += '<circle class="nw-l" style="animation-delay:-' + (r() * 3.2).toFixed(2) + 's" cx="' + f(p[0]) + '" cy="' + f(p[1] + (r() - 0.5) * 6) + '" r="' + f(8.5 * k) + '" fill="url(#nwGlow)"/>';
        });
        if (i && i !== n / 2) hang += bow(i * span, top + 1, 0.5 * k);
      }
      gar.setAttribute('viewBox', '0 0 ' + w + ' ' + gar.clientHeight);
      gar.innerHTML = DEFS + '<g fill="none" stroke-linecap="round">' +
        needles.map(function (d, i) { return '<path d="' + d + '" stroke="' + GREENS[i] + '" stroke-width="' + (1.5 * k + 0.2) + '"/>'; }).join('') +
        '<path d="' + frost + '" stroke="#fff" stroke-width="' + (1.4 * k) + '" opacity=".85"/></g>' + lights + hang + bow(w / 2, top + 5 * k, phone ? 0.8 : 1.15);
    };

    // a soft bank of snow that follows the card's rounded top corners
    var drawCap = function (svg, w, rad, seed) {
      var r = rng(seed), p1 = r() * 6, p2 = r() * 6, hi = [], lo = [], x0 = rad * 0.22, step = 6;
      var corner = function (x) { var d = Math.min(x, w - x); return d >= rad ? 0 : rad - Math.sqrt(rad * rad - (rad - d) * (rad - d)); };
      for (var x = x0; x <= w - x0; x += step) {
        var e = Math.min(1, Math.min(x - x0, w - x0 - x) / 46), y = corner(x);
        hi.push([x, y - e * (4 + 1.8 * Math.sin(x / 41 + p1) + 1.2 * Math.sin(x / 17 + p2))]);
        lo.push([x, y + 1 + e * (5 + 3.4 * Math.sin(x / 23 + p2) + 2.6 * Math.sin(x / 9.5 + p1) * Math.sin(x / 60))]);
      }
      var line = function (pts) { // smooth through midpoints
        var d = '';
        for (var i = 0; i < pts.length - 1; i++) d += 'Q' + f(pts[i][0]) + ' ' + f(pts[i][1]) + ' ' + f((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + f((pts[i][1] + pts[i + 1][1]) / 2);
        return d;
      };
      var id = 'nwCap' + seed;
      svg.innerHTML = '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="-7" x2="0" y2="13"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f8fafe"/><stop offset="1" stop-color="#ccd8ea"/></linearGradient></defs>' +
        '<path fill="url(#' + id + ')" d="M' + f(hi[0][0]) + ' ' + f(hi[0][1]) + line(hi) + 'L' + f(lo[lo.length - 1][0]) + ' ' + f(lo[lo.length - 1][1]) + line(lo.reverse()) + 'Z"/>';
    };

    var caps = [['#wcStage', 5], ['.ncs-shop-card', 9]].map(function (c) {
      var card = first.querySelector(c[0]);
      if (!card) return null;
      var s = svgEl('nw-cap');
      first.appendChild(s);
      return { card: card, svg: s, seed: c[1], w: 0 };
    }).filter(Boolean);

    var lastW = 0;
    var place = function () {
      var box = first.getBoundingClientRect(), w = Math.round(box.width);
      if (w && w !== lastW && gar.clientHeight) { lastW = w; drawGarland(w); }
      caps.forEach(function (c) {
        var b = c.card.getBoundingClientRect(), cw = Math.round(b.width);
        c.svg.style.display = cw ? '' : 'none'; // phones show one column at a time
        if (!cw) return;
        c.svg.style.left = f(b.left - box.left) + 'px';
        c.svg.style.top = f(b.top - box.top) + 'px';
        c.svg.style.width = cw + 'px';
        c.svg.style.height = '24px';
        if (cw !== c.w) { c.w = cw; drawCap(c.svg, cw, parseFloat(getComputedStyle(c.card).borderTopLeftRadius) || 20, c.seed); }
      });
    };
    place();
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(place);
      ro.observe(first);
      caps.forEach(function (c) { ro.observe(c.card); });
    }
    window.addEventListener('load', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { gar.classList.toggle('nw-off', !es[0].isIntersecting); }).observe(gar);
  }

  /* ---------- falling snow ---------- */
  var motion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (motion && motion.matches) return;
  var cv = document.createElement('canvas'), cx = cv.getContext && cv.getContext('2d');
  if (!cx) return;
  cv.className = 'nw-snow';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);

  var KEY = 'nile-snow', on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* private mode: snow simply starts on */ }

  // Flakes are drawn once, then stamped. The cool rim keeps white snow visible on the cream half of the page.
  function sprite(crystal) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), S = 64, i;
    c.width = c.height = S;
    g.translate(S / 2, S / 2);
    if (!crystal) {
      var disc = function (y, r, stops) {
        var gr = g.createRadialGradient(0, y, 0, 0, y, r);
        stops.forEach(function (q) { gr.addColorStop(q[0], q[1]); });
        g.fillStyle = gr; g.beginPath(); g.arc(0, y, r, 0, 6.3); g.fill();
      };
      disc(3, 29, [[0, 'rgba(140,160,198,.5)'], [0.55, 'rgba(140,160,198,.42)'], [1, 'rgba(140,160,198,0)']]);
      disc(0, 23, [[0, '#fff'], [0.6, 'rgba(255,255,255,.96)'], [1, 'rgba(255,255,255,0)']]);
      return c;
    }
    g.lineCap = 'round';
    [['rgba(120,142,182,.6)', 7], ['#fff', 3.4]].forEach(function (s) {
      g.strokeStyle = s[0]; g.lineWidth = s[1]; g.beginPath();
      for (i = 0; i < 6; i++) {
        g.moveTo(0, 0); g.lineTo(0, -26);
        g.moveTo(0, -11); g.lineTo(6, -17); g.moveTo(0, -11); g.lineTo(-6, -17);
        g.moveTo(0, -18); g.lineTo(5, -23); g.moveTo(0, -18); g.lineTo(-5, -23);
        g.rotate(Math.PI / 3);
      }
      g.stroke();
    });
    return c;
  }
  var SOFT = sprite(false), CRYSTAL = sprite(true);
  var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, clock = 0, typing = false, R = Math.random;

  function flake(anywhere) {
    var z = R(), crystal = R() < 0.2; // z: 0 far, 1 near
    return { x: R() * W, y: anywhere ? R() * H : -20, s: crystal ? 10 + z * 9 : 3.5 + z * 6.5, v: 20 + z * 34, sway: 8 + R() * 18, p: R() * 6.28, w: 0.4 + R() * 0.6, a: crystal ? 0.75 + 0.2 * z : 0.55 + 0.4 * z, r: crystal ? R() * 6.28 : 0, spin: crystal ? (R() - 0.5) * 0.9 : 0, img: crystal ? CRYSTAL : SOFT };
  }
  function fit() {
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (W) flakes.forEach(function (k) { k.x *= w / W; });
    W = w; H = h;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var want = Math.max(26, Math.min(110, Math.round(W * H / 14000)));
    while (flakes.length < want) flakes.push(flake(true));
    flakes.length = want;
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts; clock += dt;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    var wind = 7 * Math.sin(clock * 0.21);
    for (var i = 0; i < flakes.length; i++) {
      var k = flakes[i];
      k.y += k.v * dt; k.x += wind * dt; k.r += k.spin * dt;
      if (k.y > H + 20) k = flakes[i] = flake(false);
      if (k.x < -30) k.x = W + 28; else if (k.x > W + 30) k.x = -28;
      var x = (k.x + Math.sin(clock * k.w + k.p) * k.sway) * dpr, c = Math.cos(k.r) * dpr, s = Math.sin(k.r) * dpr;
      cx.globalAlpha = k.a;
      cx.setTransform(c, s, -s, c, x, k.y * dpr);
      cx.drawImage(k.img, -k.s / 2 * 1.3, -k.s / 2 * 1.3, k.s * 1.3, k.s * 1.3);
    }
  }
  function sync() {
    var run = on && !typing && !document.hidden && !(motion && motion.matches);
    cv.classList.toggle('nw-calm', !run);
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nw-btn';
  btn.setAttribute('aria-label', 'Falling snow');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.8 4.6 12 6.8l2.2-2.2M9.8 19.4l2.2-2.2 2.2 2.2M4 11l3-.8-.8-3M20 13l-3 .8.8 3M20 11l-3-.8.8-3M4 13l3 .8-.8 3"/><path class="nw-slash" d="M4 20 20 4" stroke-width="2.4"/></svg>';
  function label() { btn.setAttribute('aria-pressed', String(on)); btn.title = on ? 'Turn the snow off' : 'Turn the snow on'; }
  btn.addEventListener('click', function () {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* not remembered, still works */ }
    label(); sync();
  });
  document.body.appendChild(btn);

  // hold the snow back while someone is filling in a form
  var field = function (el) { return !!(el && el.matches && el.matches('input,select,textarea')); };
  document.addEventListener('focusin', function (e) { typing = field(e.target); sync(); });
  document.addEventListener('focusout', function (e) { typing = field(e.relatedTarget); sync(); });
  document.addEventListener('visibilitychange', sync);
  if (motion && motion.addEventListener) motion.addEventListener('change', function () { btn.hidden = motion.matches; sync(); });
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(cv); else window.addEventListener('resize', fit);
  fit(); label(); sync();
})();
