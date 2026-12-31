/* The timepiece on opening.html: a pocket chronograph that counts down to the New Year in New York.
 * Its scales are printed in reverse, so every hand turns clockwise and all of them meet at the top at midnight.
 * nile-door.js decides who may go in; this page asks it every half minute.
 * Once the doors are open it is the studio's official watch: New York time and a calendar, and a working chronograph.
 * The home page shows it in a frame (/opening.html?face), where only the watch, the time and the chronograph appear. */
(function () {
  'use strict';
  var MIDNIGHT = Date.parse('2027-01-01T00:00:00-05:00'), DAY = 864e5, TAU = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); }, door = window.NileDoor;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (/[?&]face\b/.test(location.search)) document.documentElement.classList.add('face');
  var f = function (n) { return n.toFixed(1); };
  var pol = function (x, y, r, a) { return f(x + r * Math.sin(a)) + ' ' + f(y - r * Math.cos(a)); }; // a = 0 at the top, clockwise

  /* ---------- drawing ---------- */
  function gear(x, y, r, n, o) { // teeth, rim, spokes, hub
    var d = '', t = TAU / n, h = o.h || r * .1, i, a;
    for (i = 0; i < n; i++) { a = i * t; d += (i ? 'L' : 'M') + pol(x, y, r - h, a) + 'L' + pol(x, y, r, a + t * .16) + 'L' + pol(x, y, r, a + t * .4) + 'L' + pol(x, y, r - h, a + t * .56); }
    d += 'Z';
    var R = r - h * 2.1, q = r * .22, k = o.s || 5, w = .16;
    for (i = 0; i < k; i++) { // openings between the spokes
      var a0 = i * TAU / k, a1 = (i + 1) * TAU / k, wo = w * .42;
      d += 'M' + pol(x, y, R, a0 + wo) + 'A' + f(R) + ' ' + f(R) + ' 0 0 1 ' + pol(x, y, R, a1 - wo) + 'L' + pol(x, y, q, a1 - w * 2.2) + 'A' + f(q) + ' ' + f(q) + ' 0 0 0 ' + pol(x, y, q, a0 + w * 2.2) + 'Z';
    }
    return '<path fill-rule="evenodd" d="' + d + '" fill="' + o.f + '" stroke="' + (o.k || '#5d431a') + '" stroke-width="' + (o.w || 1.2) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + f(r * .1) + '" fill="' + (o.j || '#b4546a') + '" stroke="#f3dc9e" stroke-width="' + (o.w || 1.2) * 1.6 + '"/>';
  }
  function svg(body, cls) { return '<svg viewBox="0 0 1000 1000"' + (cls ? ' class="' + cls + '"' : '') + '>' + body + '</svg>'; }
  function ticks(x, y, r, n, len, w, c, skip) {
    var d = '';
    for (var i = 0; i < n; i++) if (!skip || i % skip) d += 'M' + pol(x, y, r, i / n * TAU) + 'L' + pol(x, y, r - len, i / n * TAU);
    return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" fill="none"/>';
  }
  function words(x, y, s, size, font, c, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + c + '" text-anchor="middle" dominant-baseline="central" font-family="' + font + '" ' + (extra || '') + '>' + s + '</text>'; }
  var NUM = 'font-weight="600" style="font-variant-numeric:lining-nums"';
  var SERIF = 'Cormorant Garamond,Georgia,serif';

  /* The watch is modelled in 3D and rendered part by part (tp-*.webp). Lengths here are tenths of its radius:
   * the centre is 0 0, x runs right and y runs up, and the case ends at 5. */
  var W = $('watch'), SMALL = W.clientWidth * Math.min(2.5, window.devicePixelRatio || 1) <= 1000 ? '-s' : '';
  var pic = function (name) { return '/tp-' + name + '.webp?v=3d2'; };
  function box(b, z) { return 'left:' + (50 + b[0] * 10).toFixed(2) + '%;top:' + (50 - b[3] * 10).toFixed(2) + '%;width:' + ((b[1] - b[0]) * 10).toFixed(2) + '%;height:' + ((b[3] - b[2]) * 10).toFixed(2) + '%;--z:' + z; }
  // a still part. z says how far it lies from the dial, for the play of depth as the light and the pointer move
  function still(name, b, z, cls) { return '<img alt="" decoding="async" class="' + (cls || '') + '" src="' + pic(name) + '" style="' + box(b, z) + '">'; }
  function pusher(name, side) { var x = 5.13 * side * Math.sin(27 / 360 * TAU), y = 5.13 * Math.cos(27 / 360 * TAU); return still(name, [x - .6, x + .6, y - .6, y + .6], 0, 'push ' + (side < 0 ? 'l' : 'r')); }
  // a turning part: b is its picture's box around the pivot. With faces, it was photographed in as many lights and shows the one that fits its angle
  function moving(attr, name, x, y, b, z, faces, sh) {
    var o = 'transform-origin:' + (-b[0] / (b[1] - b[0]) * 100).toFixed(2) + '% ' + (b[3] / (b[3] - b[2]) * 100).toFixed(2) + '%', c = [x + b[0], x + b[1], y + b[2], y + b[3]], cls = attr.indexOf('clock') > 0 ? 'hand clock' : 'hand', bg = 'background-image:url(' + pic(name + SMALL) + ')';
    attr = attr.replace(' clock', '');
    return (sh ? '<div class="' + cls + ' cast" data-s="' + attr + '" style="' + box(c, z) + ';--s:' + sh + ';' + o + ';background-image:url(' + pic(name + '-sh') + ')"></div>' : '') +
      '<div class="' + cls + '" data-h="' + attr + '" data-k="' + (faces || 1) + '" style="' + box(c, z) + ';' + o + (faces ? '' : ';' + bg) + '">' + (faces ? '<i style="' + bg + ';background-size:' + faces * 100 + '% 100%"></i><i style="' + bg + ';background-size:' + faces * 100 + '% 100%"></i>' : '') + '</div>';
  }
  // what is printed on a small dial
  function print(x, y, n, step, fine, say, on) { // say: the words of a calendar dial, the first one at the top
    var s = ring2(x, y, 95, '#26386b', .9) + (say && n < 31 ? '' : ticks(x, y, 95, fine, 5.5, 1.2, '#26386b')) + (say ? '' : ticks(x, y, 95, n / step, 9, 2.8, '#16275a')), i, p;
    if (say) for (i = 0; i < say.length; i++) { p = say[i] && pol(x, y + 1, n === 31 ? 75.5 : 79, i / n * TAU).split(' '); if (p) s += words(p[0], p[1], say[i], n === 7 ? 28 : n === 12 ? 22 : 23, SERIF, '#101d4e', NUM.replace('600', '700')); }
    else for (i = 1; i < n / step; i++) { p = pol(x, y + 1, 72.5, i * step / n * TAU).split(' '); s += words(p[0], p[1], on ? i * step : n - i * step, 31, SERIF, '#101d4e', NUM.replace('600', '700')); }
    return '<g class="print" style="transform-origin:' + x + 'px ' + y + 'px">' + s + (say ? '' : '<path d="M' + x + ' ' + (y - 87) + 'l6 9.5-6 9.5-6-9.5z" fill="#a87a1e" stroke="#5f4310" stroke-width=".8"/>') + '</g>';
  }
  function ring2(x, y, r, c, w) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; }

  /* ---------- the movement ----------
   * opening-physics.js swings the balance and releases the train, five beats a second. Every wheel follows from its
   * teeth: the 100-tooth fourth wheel carries the seconds hand, drives the escape wheel through a 10-tooth pinion and
   * turns a 28-tooth third wheel. The escape wheel has 15 teeth, so each beat lets half a tooth pass the lever. */
  var Q = TAU / 8, at = function (d, a) { return [d * Math.sin(a) / 100, d * Math.cos(a) / 100]; };
  var E = at(250, 3 * Q), T = at(290.9, 5 * Q), P = at(174, 3 * Q); // escape wheel, third wheel, lever
  function mesh(dir, n) { // the starting angle that puts a tooth of an n-tooth wheel into a gap of the 100-tooth one
    var t = TAU / n; return (dir + Math.PI - t * (.78 - (dir / (TAU / 100) - .28))) * 360 / TAU;
  }
  var pinion = mesh(3 * Q, 10);
  var sq = function (r) { return [-r, r, -r, r]; };
  W.innerHTML = '<div class="body">' + still('base' + SMALL, sq(3.5), -.5) +
    moving('third', 'third', T[0], T[1], sq(.72), -.34, 4, .5) + moving('fourth', 'fourth', 0, 0, sq(2.5), -.34) + '<div class="light-wheel" style="--z:-.34"></div>' +
    moving('escape', 'escape', E[0], E[1], sq(.72), -.32, 4, .55) + moving('lever', 'lever', P[0], P[1], sq(1), -.28, 0, .7) +
    moving('spring', 'spring', 0, 0, sq(.75), -.26) + moving('balance', 'balance', 0, 0, sq(1), -.24, 8, 1) +
    '<img alt="" src="' + pic('shadow') + '" style="' + box(sq(3.5), -.3) + '">' + pusher('pushl', -1) + pusher('pushr', 1) + still('front' + SMALL, [-5, 5, -5, 6.8], 0) + '<div class="light-rim"></div><div id="scale"></div><div id="subs"></div>' +
    [[-2.08, 0], [2.08, 0], [0, -2.08]].map(function (p, i) { return moving('' + i, 'hand', p[0], p[1], [-.16, .16, -.32, .72], .1, 8, .42); }).join('') +
    moving('4 clock', 'hour', 0, 0, [-.4, .4, -.8, 2.8], .16, 8, .75) + moving('5 clock', 'minute', 0, 0, [-.4, .4, -.8, 4.2], .22, 8, .9) + moving('3', 'needle', 0, 0, [-.25, .25, -1.1, 4.5], .3, 8, 1.1) +
    '<div class="lotus" style="' + box(sq(.7), .42) + '">' + [0, 1, 2].map(function (i) { return '<img alt="" data-l="' + i + '" src="' + pic('lotus' + i + SMALL) + '">'; }).join('') + '<img alt="" class="pistil" src="' + pic('lotus3' + SMALL) + '"></div>' +
    '<div class="glass">' + svg('<defs><linearGradient id="glass" x1=".1" y1="0" x2=".6" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M500 62A438 438 0 0 0 94 337 720 720 0 0 1 702 112 438 438 0 0 0 500 62Z" fill="url(#glass)"/><path d="M' + pol(500, 500, 438, 2.15) + 'A438 438 0 0 1 ' + pol(500, 500, 438, 2.75) + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".18"/>') + '</div>' +
    '<div class="bloom" id="bloom"></div></div>';
  // it appears once its large parts have arrived, or after a few seconds in any case
  (function () {
    var show = function () { W.classList.add('ready'); }, big = Array.prototype.slice.call(W.querySelectorAll('.body>img')), n = big.length;
    var one = function () { if (!--n) show(); };
    big.forEach(function (i) { if (i.complete) one(); else { i.addEventListener('load', one); i.addEventListener('error', one); } });
    setTimeout(show, 5000);
  })();

  // the countdown's reversed scales, the clock's hours and calendar, or the chronograph's counters
  var worn = '';
  function dress(as) {
    if (as === worn) return;
    var i = new Image(), box0 = $('scale'), first = !worn || calm.matches; worn = as;
    i.alt = ''; i.src = pic(as + SMALL); i.setAttribute('style', box(sq(4.6), 0));
    if (first) box0.replaceChildren(i);
    else i.addEventListener('load', function () { if (worn === as) { i.className = 'fresh'; box0.append(i); setTimeout(function () { if (worn === as) box0.replaceChildren(i); }, 450); } });
    $('subs').innerHTML = svg(as === 'clock' ? print(292, 500, 7, 1, 7, 'SMTWTFS'.split('')) + print(708, 500, 31, 1, 31, Array.from({ length: 31 }, function (x, i) { return i ? i % 5 || i > 25 ? '' : i : 31; })) + print(500, 708, 12, 1, 12, 'JFMAMJJASOND'.split('')) :
      as === 'chrono' ? print(292, 500, 60, 15, 60, null, true) + print(708, 500, 12, 3, 12, null, true) + print(500, 708, 60, 15, 60, null, true) :
      print(292, 500, 7, 1, 28) + print(708, 500, 24, 6, 24) + print(500, 708, 60, 15, 60));
    $('subs').classList.toggle('turned', !first);
  }
  dress('count');

  // charms beside the watch: the two houses, and a locket
  var charms = [];
  (function () {
    var box = $('charms'), chains = 0, link = function () { var id = 'chain' + ++chains; return '<svg class="chain" aria-hidden="true"><defs><pattern id="' + id + '" width="8" height="13" patternUnits="userSpaceOnUse"><ellipse cx="4" cy="4.2" rx="2.3" ry="3.9" fill="none" stroke="#d9ae4a" stroke-width="1.4"/><path d="M4 7.4v5.4" stroke="#ffedb0" stroke-width="1.6"/></pattern></defs><rect width="8" height="100%" fill="url(#' + id + ')"/></svg>'; };
    var gold = '<img class="rim" alt="" src="' + pic('pend') + '">';
    box.innerHTML = '<div class="charm wed">' + link() + '<div class="disc">' + gold + '<span><img src="/mark-weddings.webp" width="360" height="276" alt="Weddings by Nile Crafted Studio"></span></div></div>' +
      '<div class="charm shop">' + link() + '<div class="disc">' + gold + '<span><img src="/logo-shop-name.webp" width="560" height="275" alt="Nile Crafted Studio Shop"></span></div></div>' +
      '<div class="charm locket">' + link() + '<button type="button" class="disc" aria-expanded="false" aria-label="Open the locket">' + gold + '<span class="face" role="img" aria-label="Portrait of the studio’s founder"></span><span class="lid"><img class="rim" alt="" src="' + pic('lid') + '"></span></button><small class="tag" aria-hidden="true"></small></div>';
    Array.prototype.forEach.call(box.children, function (el, i) { charms.push({ el: el, p: new NilePhysics.Charm([1.5, 1.9, 1.35][i], i + 1) }); });
    // soon after someone arrives the locket opens by itself, shows the portrait for two seconds and closes; a press takes over from then on
    var lock = box.querySelector('button'), tag = box.querySelector('.tag');
    function swing(on) {
      lock.setAttribute('aria-expanded', on); lock.setAttribute('aria-label', on ? 'Close the locket' : 'Open the locket');
      tag.textContent = on ? 'Our founder' : 'Press to open'; charms[2].p.v += on ? .3 : -.2;
    }
    var show;
    lock.addEventListener('click', function () { clearTimeout(show); swing(this.getAttribute('aria-expanded') !== 'true'); });
    (function greet() {
      if (document.hidden) { document.addEventListener('visibilitychange', greet, { once: true }); return; } // wait until the page is looked at
      show = setTimeout(function () { swing(true); show = setTimeout(function () { swing(false); }, 2900); }, 1800); // .9 s to swing open, then two seconds in view
    })();
  })();

  // the great wheels behind the watch
  $('works').innerHTML = [[-12, 62, 74, 48, 260, 1], [78, -22, 62, 40, 215, -1], [84, 66, 40, 26, 140, 1], [30, -18, 30, 20, 105, 1]].map(function (g) {
    return '<svg viewBox="0 0 200 200" style="left:' + g[0] + 'vmax;top:' + g[1] * .6 + 'vmax;width:' + g[2] * .7 + 'vmax;--t:' + g[4] + 's;--r:' + g[5] * 360 + 'deg">' + gear(100, 100, 98, g[3], { f: '#c39a4c', k: '#f3dfa0', w: .5, h: 8, s: 6, j: '#0a1530' }) + '</svg>';
  }).join('');

  /* ---------- time ---------- */
  var parts = {};
  Array.prototype.forEach.call(W.querySelectorAll('[data-h]'), function (el) {
    var n = el.dataset.h, f = el.children;
    parts[n] = { el: el, sh: W.querySelector('[data-s="' + n + '"]'), k: +el.dataset.k, a: null, f: f.length ? [f[0], f[1]] : null, at: [-1, -1] };
  });
  function face(p, i, n) { if (p.at[i] !== n) { p.at[i] = n; p.f[i].style.backgroundPosition = n / (p.k - 1) * 100 + '% 0'; } }
  function rotate(name, a, more) {
    var p = parts[name]; if (p.a === a) return;
    p.a = a; p.el.style.transform = 'rotate(' + a.toFixed(3) + 'deg)' + (more || ''); if (p.sh) p.sh.style.transform = 'rotate(' + a.toFixed(3) + 'deg)';
    if (p.f) { // the light stays where it is while the part turns: blend the two nearest pictures
      var u = (a / 360 % 1 + 1) % 1 * p.k, i = Math.floor(u) % p.k, j = (i + 1) % p.k, t = u - Math.floor(u), odd = i % 2;
      face(p, 0, odd ? j : i); face(p, 1, odd ? i : j); p.f[1].style.opacity = (odd ? 1 - t : t).toFixed(2);
    }
  }
  var petals = [0, 1, 2].map(function (i) { return W.querySelector('[data-l="' + i + '"]'); }), bloomed = -1, born = performance.now();
  function flower(left) {
    var o = Math.round((left >= DAY * 1.5 ? .12 : .12 + .88 * Math.pow(1 - left / DAY / 1.5, 1.4)) * 200) / 200; // a bud until December 30 at noon
    if (o === bloomed) return;
    bloomed = o;
    petals.forEach(function (g, i) { g.style.transform = 'rotate(' + f((1 - o) * (i - 1) * 14) + 'deg)scale(' + ([.52, .5, .4][i] + [.66, .4, .16][i] * o).toFixed(3) + ')'; });
  }
  var shown = [0, 0, 0, 0, 0, 0], fly = null; // fly: hands on their way to another reading
  function turn(i, a) {
    if (fly && i < 4) { var k = Math.min(1, (performance.now() - fly.at) / fly.ms), d = ((a - fly.from[i]) % 360 + 540) % 360 - 180; k = 1 - Math.pow(1 - k, 3); a = fly.from[i] + d * k; }
    shown[i] = a; rotate(i, a);
  }
  // depth: the parts shift against each other as the pointer moves, or by themselves, very slowly
  var aim = [0, 0, 0], tilt = [0, 0], leant = ['', ''], B = W.querySelector('.body');
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, 1]; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { aim[2] = 0; });
  function lean(t, dt) {
    var k = 1 - Math.exp(-dt * 3.2), x = aim[2] ? aim[0] : .55 * Math.sin(t / 3100), y = aim[2] ? aim[1] : .45 * Math.sin(t / 4300 + 1);
    tilt[0] += (x - tilt[0]) * k; tilt[1] += (y - tilt[1]) * k;
    x = tilt[0].toFixed(2); y = tilt[1].toFixed(2); // set only when it shows
    if (x !== leant[0]) B.style.setProperty('--x', leant[0] = x);
    if (y !== leant[1]) B.style.setProperty('--y', leant[1] = y);
  }
  var watch = new NilePhysics.Watch(), then = 0;
  watch.start(-(MIDNIGHT - Date.now()) / 200, 2.8); // beats counted towards midnight
  // the wall clock in New York, whatever the visitor's own clock is set to; summer time included
  var city = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }), ahead = 0, asked = -1;
  function newYork(now) { // a time to be read with the getUTC… functions
    var m = Math.floor(now / 6e4);
    if (m !== asked) { var p = {}; city.formatToParts(new Date(m * 6e4)).forEach(function (x) { p[x.type] = +x.value; }); ahead = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - m * 6e4; asked = m; }
    return new Date(now + ahead);
  }
  function hands(now) {
    var left = Math.max(0, MIDNIGHT - now), still = calm.matches;
    if (!open && left) left = still ? Math.ceil(left / 1e3) * 1e3 : Math.max(0, -watch.train * 200); // the hand is geared to the train
    // on arrival the hands sweep from the top to the time
    var k = still ? 1 : Math.min(1, (performance.now() - born - 250) / 2200); k = k < 0 ? 0 : 1 - Math.pow(1 - k, 4);
    var a = [left / DAY / 7, left / 36e5 % 24 / 24, left / 6e4 % 60 / 60, left / 1e3 % 60 / 60];
    if (open) {
      var beat = still ? Math.floor(now / 1e3) * 1e3 : MIDNIGHT + watch.train * 200, t = newYork(beat), day = (t - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 1e3, run = elapsed(beat) / 1e3;
      if (fly && performance.now() - fly.at > fly.ms) fly = null;
      (worn === 'chrono' ? [day % 60 / 60, run / 43200 % 1, run / 3600 % 1, run / 60 % 1] : [t.getUTCDay() / 7, t.getUTCDate() % 31 / 31, t.getUTCMonth() / 12, day % 60 / 60]).concat(day / 43200 % 1, day / 3600 % 1).forEach(function (v, i) { turn(i, +(v * 360 * k).toFixed(3)); });
      write(run);
      return;
    }
    a.forEach(function (v, i) { v = v ? (1 - v % 1) % 1 : 0; turn(i, +(v * 360 * k).toFixed(3)); });
  }
  /* The chronograph. The right pusher starts and stops it, the left one sends it back to zero, also while it runs.
   * It counts in the watch's own fifths of a second. The long hand gives the seconds; the small dials turn over from the
   * calendar to running seconds, hours and minutes. It keeps going while someone looks around the site. */
  var chrono = { on: false, kept: 0, from: 0 }, SAVE = 'ncs-chrono', wrote = '';
  function recall() { try { var c = JSON.parse(localStorage.getItem(SAVE)); if (c && isFinite(c.kept) && isFinite(c.from)) chrono = { on: c.on === true, kept: +c.kept, from: +c.from }; } catch (e) {} }
  function elapsed(beat) { return Math.max(0, chrono.kept + (chrono.on ? beat - chrono.from : 0)); }
  function beatNow() { return Math.round((calm.matches ? Date.now() : MIDNIGHT + watch.train * 200) / 200) * 200; }
  function wear() { return chrono.on || chrono.kept ? 'chrono' : 'clock'; }
  function press(right) {
    if (!open) return;
    var t = beatNow(), was = elapsed(t);
    if (right) chrono = { on: !chrono.on, kept: was, from: t }; else if (chrono.on || was) chrono = { on: chrono.on, kept: 0, from: t }; else return;
    try { localStorage.setItem(SAVE, JSON.stringify(chrono)); } catch (e) {}
    var p = W.querySelector(right ? '.push.r' : '.push.l'); p.classList.add('in'); setTimeout(function () { p.classList.remove('in'); }, 130);
    if (window.NileTick) NileTick.press();
    settle(!right || worn !== 'chrono');
    if (!chrono.on) $('told').textContent = chrono.kept ? 'Stopped at ' + spell(chrono.kept / 1e3) : 'Back to zero';
  }
  function settle(jump) { // after a press, here or in another tab
    if (jump && !calm.matches) fly = { at: performance.now(), ms: worn === wear() ? 260 : 520, from: shown.slice(0, 4) };
    dress(wear());
    $('go').textContent = chrono.on ? 'Stop' : chrono.kept ? 'Resume' : 'Start'; $('zero').textContent = chrono.on ? 'Restart' : 'Reset'; $('zero').disabled = !chrono.on && !chrono.kept;
    hands(Date.now());
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function spell(s) { var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ' hours ' : '') + (m ? m + ' minutes ' : '') + (s % 60).toFixed(1) + ' seconds'; }
  function write(s) {
    s = Math.floor(s * 5 + .01) / 5; var x = Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(Math.floor(s) % 60), d = '.' + Math.round(s * 10) % 10;
    if (x + d !== wrote) { wrote = x + d; $('run').firstChild.textContent = x; $('run').lastChild.textContent = d; }
  }
  $('go').addEventListener('click', function () { press(true); }); $('zero').addEventListener('click', function () { press(false); });
  [['r', true], ['l', false]].forEach(function (p) { W.querySelector('.push.' + p[0]).addEventListener('click', function () { press(p[1]); }); });
  addEventListener('storage', function (e) { if (e.key === SAVE && open) { recall(); settle(true); } });

  function movement() {
    var s = watch.train / 5 % 420, x = watch.x * 360 / TAU, k = watch.busy ? Math.max(-1, Math.min(1, watch.x * watch.dir / watch.lift)) : -1; // seven minutes: every wheel is back where it began
    rotate('fourth', s * 6); rotate('escape', pinion - s * 6 * 100 / 10); rotate('third', mesh(5 * Q, 28) - s * 6 * 100 / 28);
    rotate('lever', -watch.dir * k * 6.5); rotate('balance', x);
    rotate('spring', x * .45, 'scale(' + (1 - x / 3600).toFixed(4) + ')'); // it winds and unwinds
  }
  var seen = true, going = false;
  function frame(t) {
    going = false;
    var now = Date.now(), dt = Math.min(.1, (t - then) / 1e3 || 0); then = t;
    if (!calm.matches) { watch.runTo(-(MIDNIGHT - now) / 200); movement(); lean(t, dt); charms.forEach(function (c) { c.p.run(dt); c.el.style.transform = 'rotate(' + (c.p.x * 360 / TAU).toFixed(2) + 'deg)'; }); if (seen) roll(); }
    hands(now); flower(open ? DAY * .55 : Math.max(0, MIDNIGHT - now));
  }
  function roll() { if (!going) { going = true; requestAnimationFrame(frame); } }
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen) roll(); }).observe(W); // at rest while it is out of sight
  movement();

  /* ---------- words ---------- */
  var open = false, phase = '', me = '', dest = '/', spoken = '', clock = false;
  var NUMS = ['day', 'hour', 'minute', 'second'];
  $('nums').innerHTML = NUMS.map(function () { return '<span><b></b><small></small></span>'; }).join('');
  var cells = $('nums').children;
  function read() {
    var now = Date.now(), s = Math.ceil((MIDNIGHT - now) / 1e3), next = open ? 'open' : s > 0 ? 'count' : 'new';
    if (next !== phase) {
      var watched = phase !== '';
      document.body.dataset.phase = phase = next;
      clock = next === 'open' && !watched; // someone came to see the time, not to wait at the door
      if (next === 'open') { recall(); settle(false); born = performance.now(); $('chrono').hidden = false; $('reach').textContent = 'Have something in mind?'; if (clock) document.title = 'Nile Crafted Studio | New York time'; }
      $('left').hidden = next !== 'count';
      $('title').textContent = next === 'open' ? 'Our doors are open' : next === 'new' ? 'Happy New Year' : 'Counting down to 2027';
      $('sub').textContent = next === 'open' ? 'Come in, and see what we can make for your story.' : next === 'new' ? 'Our doors are about to open. Stay close.' : 'Our doors open with the New Year.';
      if (watched && !calm.matches) { $('bloom').classList.remove('on'); void $('bloom').offsetWidth; $('bloom').classList.add('on'); }
      buttons();
      if (next === 'new') setTimeout(check, 6000); // a moment for the greeting, then the doors open
    }
    if (clock) {
      var t = newYork(now), hm = t.toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' });
      if (hm !== spoken) { $('title').textContent = spoken = hm; $('sub').textContent = t.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }) + ' in New York'; }
    }
    if (next !== 'count') return;
    var v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    cells[0].hidden = !v[0];
    v.forEach(function (n, i) { cells[i].firstChild.textContent = (i && n < 10 ? '0' : '') + n; cells[i].lastChild.textContent = NUMS[i] + (n === 1 ? '' : 's'); });
    var say = (v[0] ? v[0] + (v[0] === 1 ? ' day, ' : ' days, ') : '') + v[1] + (v[1] === 1 ? ' hour and ' : ' hours and ') + v[2] + (v[2] === 1 ? ' minute until' : ' minutes until') + ' midnight in New York';
    if (say !== spoken) $('say').textContent = spoken = say;
  }
  function el(tag, cls, text, on) { var e = document.createElement(tag); e.className = cls; e.textContent = text; if (on) e.addEventListener('click', on); return e; }
  function buttons() {
    var box = $('enter'); box.textContent = ''; box.hidden = !(open || me);
    if (box.hidden) return;
    var a = el('a', 'btn gold', clock ? 'Visit the studio' : open ? 'Come in' : 'Enter the studio'); a.href = dest; box.append(a);
    if (me === 'owner' && !open && window.top === window.self) box.append(el('button', 'btn', 'Open it to everyone', ask));
  }
  function ask() {
    var box = $('enter'); box.textContent = '';
    $('sub').textContent = 'Open the studio to everyone now? It stays open from then on.';
    box.append(el('button', 'btn gold', 'Yes, open the doors', send), el('button', 'btn', 'Not yet', function () { phase = ''; read(); }));
    box.firstChild.focus();
  }
  function send() {
    var url = door.settings.signal, root = url.slice(url.indexOf('/projects/') + 1, url.indexOf('/documents/') + 10);
    $('sub').textContent = 'Opening the doors…'; $('enter').textContent = '';
    fetch(url.slice(0, url.indexOf('/site/door')) + ':commit', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ writes: [
      { update: { name: root + '/cuts/door', fields: { key: { stringValue: door.key() } } }, currentDocument: { exists: false } },
      { update: { name: root + '/site/door', fields: { open: { booleanValue: true } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }
    ] }) }).catch(function () {}).then(check).then(function () { // a refusal can also mean it is already open, so look before saying it failed
      if (open) return;
      $('sub').textContent = 'That didn’t go through. You can open it on GitHub: change false to true, then save.';
      var a = el('a', 'btn gold', 'Open it on GitHub'); a.href = 'https://github.com/BishoySid/nilecraftedstudio-site/edit/main/door.json';
      $('enter').append(a, el('button', 'btn', 'Back', function () { phase = ''; read(); }));
    });
  }

  /* ---------- the door ---------- */
  var m = /^#(\/(?:storybook\.html|countdown\.html)?(?:#[\w-]*)?)$/.exec(location.hash), sent = !!m;
  if (m) dest = m[1];
  function check() {
    return door.everyone(true).then(function (yes) {
      if (yes && !open) {
        if (sent && phase === '') { location.replace(dest); return; } // already open: no need to stop here
        open = true; if (phase) read();
      }
    });
  }
  Promise.all([door.who().then(function (w) { me = w; }), Promise.race([check(), new Promise(function (r) { setTimeout(r, 1200); })])]).then(function () {
    sent = false; read();
    (function tick() { read(); if (calm.matches) { hands(Date.now()); flower(open ? DAY * .55 : Math.max(0, MIDNIGHT - Date.now())); } setTimeout(tick, 1003 - Date.now() % 1e3); })();
  });
  setInterval(function () { if (!open && !document.hidden) check(); }, 3e4);
  document.addEventListener('visibilitychange', function () { if (!open && !document.hidden) check(); });
  roll();
})();
