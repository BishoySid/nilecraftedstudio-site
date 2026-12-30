/* The timepiece on opening.html: a pocket chronograph that counts down to the New Year in New York.
 * Its scales are printed in reverse, so every hand turns clockwise and all of them meet at the top at midnight.
 * nile-door.js decides who may go in; this page asks it every half minute. */
(function () {
  'use strict';
  var MIDNIGHT = Date.parse('2027-01-01T00:00:00-05:00'), DAY = 864e5, TAU = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); }, door = window.NileDoor;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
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
  var SERIF = 'Cormorant Garamond,Georgia,serif', CAPS = 'Cinzel,Georgia,serif';
  var DEFS = '<defs>' +
    '<linearGradient id="g1" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".14" stop-color="#ffdf8e"/><stop offset=".34" stop-color="#d9982f"/><stop offset=".5" stop-color="#8a5210"/><stop offset=".62" stop-color="#f3c25c"/><stop offset=".7" stop-color="#fff0bd"/><stop offset=".84" stop-color="#c07f20"/><stop offset="1" stop-color="#5e3407"/></linearGradient>' +
    '<linearGradient id="g3" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5e3407"/><stop offset=".16" stop-color="#d9982f"/><stop offset=".28" stop-color="#fff6d0"/><stop offset=".42" stop-color="#e5ab42"/><stop offset=".6" stop-color="#96590f"/><stop offset=".8" stop-color="#ffd97f"/><stop offset="1" stop-color="#5e3407"/></linearGradient>' +
    '<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".45" stop-color="#d9982f"/><stop offset="1" stop-color="#7d4a0c"/></linearGradient>' +
    '<radialGradient id="face" cx=".42" cy=".34" r=".78"><stop offset="0" stop-color="#2c4f97"/><stop offset=".5" stop-color="#162e66"/><stop offset="1" stop-color="#081330"/></radialGradient>' +
    '<radialGradient id="small" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#1f3b78"/><stop offset="1" stop-color="#091534"/></radialGradient>' +
    '<radialGradient id="pit" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3a2a14"/><stop offset="1" stop-color="#120b06"/></radialGradient>' +
    '<linearGradient id="glass" x1=".1" y1="0" x2=".6" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="hole"><circle cx="500" cy="500" r="88"/></clipPath></defs>';

  function ring(r, w, c) { return '<circle cx="500" cy="500" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; }
  function knob(a, w, h, top) { // a pusher, or the crown
    var y = 500 - 486 - h, lines = '';
    for (var i = 1; i < 9; i++) lines += '<path d="M' + f(500 - w / 2 + i * w / 9) + ' ' + (y + 3) + 'v' + (h * .62) + '" stroke="#4d3510" stroke-width="2.4" opacity=".7"/>';
    return '<g transform="rotate(' + a + ' 500 500)"><rect x="' + (500 - w * .27) + '" y="' + (y + h * .5) + '" width="' + w * .54 + '" height="' + h * .7 + '" fill="url(#g3)"/><rect x="' + (500 - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h * .7 + '" rx="' + (top ? 12 : 8) + '" fill="url(#g3)" stroke="#4d3510" stroke-width="2"/>' + lines + '</g>';
  }
  function metal(x, y, r, turn) { return '<div class="metal" style="left:' + (x - r) / 10 + '%;top:' + (y - r) / 10 + '%;width:' + r / 5 + '%;height:' + r / 5 + '%;--a:' + turn + 'deg"></div>'; }
  function crown() {
    var s = DEFS;
    s += '<circle cx="500" cy="-84" r="76" fill="none" stroke="#4d3510" stroke-width="27"/><circle cx="500" cy="-84" r="76" fill="none" stroke="url(#g1)" stroke-width="22"/>';
    s += knob(-27, 66, 40) + knob(27, 66, 40) + knob(0, 104, 66, true);
    return s;
  }
  function dial() {
    var s = '', i, a;
    s += ticks(500, 500, 491, 240, 15, 2.2, '#4a2906') + ring(491, 2, '#4a2906') + ring(475, 1.5, '#fff3c4') + ring(461, 3, '#4a2906') + ring(447, 4, '#1f1203');
    // dial, engine-turned rosette
    s += '<circle cx="500" cy="500" r="446" fill="url(#face)"/><g fill="none" stroke="#a9c0f2" stroke-opacity=".13" stroke-width="1.1">';
    for (i = 0; i < 72; i++) { a = i / 72 * TAU; s += '<circle cx="' + f(500 + 150 * Math.cos(a)) + '" cy="' + f(500 + 150 * Math.sin(a)) + '" r="150"/>'; }
    s += '</g>';
    // seconds scale, printed in reverse; a gold lotus stands for zero
    s += '<circle cx="500" cy="500" r="394" fill="none" stroke="#071029" stroke-opacity=".5" stroke-width="96"/>' + ring(346, 1.6, '#e3bf6e') + ring(441, 1.6, '#e3bf6e');
    s += ticks(500, 500, 440, 300, 9, 1.1, '#cbb27a', 5) + ticks(500, 500, 440, 60, 18, 2, '#f0d99a', 5) + ticks(500, 500, 440, 12, 24, 6, '#ffd97f');
    for (i = 1; i < 12; i++) { a = pol(500, 502, 381, i / 12 * TAU).split(' '); s += words(a[0], a[1], 60 - i * 5, 50, SERIF, '#fbe3a4', 'font-weight="600" style="font-variant-numeric:lining-nums"'); }
    s += '<g transform="translate(500 458)scale(1.05)" fill="url(#g1)" stroke="#5b3f13" stroke-width="1"><path d="M0-300C-15-318-13-338 0-352 13-338 15-318 0-300Z"/><path d="M0-300C-24-306-34-322-32-340-16-334-4-320 0-300ZM0-300C24-306 34-322 32-340 16-334 4-320 0-300Z"/><path d="M0-298C-28-296-46-306-52-320-32-324-12-314 0-298ZM0-298C28-296 46-306 52-320 32-324 12-314 0-298Z"/></g>';
    // signatures
    s += '<image href="/logo-main.webp?v=20261213r" x="306" y="222" width="388" height="110.7"/>';
    s += words(500, 370, 'NEW YORK TIME', 17, CAPS, '#d8c08a', 'letter-spacing="5"');
    return s;
  }
  function sub(x, y, n, step, name, fine) { // a small dial: n divisions, a numeral every step
    var s = '<g transform="translate(' + f(x * .08) + ' ' + f(y * .08) + ')scale(.92)"><circle cx="' + x + '" cy="' + y + '" r="108" fill="url(#small)"/><g fill="none" stroke="#a9c0f2" stroke-opacity=".1">', i, p;
    for (i = 12; i < 108; i += 6) s += '<circle cx="' + x + '" cy="' + y + '" r="' + i + '"/>';
    s += '</g><circle cx="' + x + '" cy="' + y + '" r="107" fill="none" stroke="#050c20" stroke-width="2"/>';
    s += ticks(x, y, 104, fine, 8, 1.3, '#d9c084') + ticks(x, y, 104, n / step, 14, 3, '#ffd97f');
    for (i = 1; i < n / step; i++) { p = pol(x, y + 1, 74, i * step / n * TAU).split(' '); s += words(p[0], p[1], n - i * step, 31, SERIF, '#fbe3a4', 'font-weight="600" style="font-variant-numeric:lining-nums"'); }
    s += '<path d="M' + x + ' ' + (y - 90) + 'l7 11-7 11-7-11z" fill="#ffd97f"/>';
    s += '</g><path id="n' + name + '" d="M' + (x - 128) + ' ' + y + 'A128 128 0 0 0 ' + (x + 128) + ' ' + y + '" fill="none"/>'; // named below, clear of the hand
    return s + '<text font-family="' + CAPS + '" font-size="21" letter-spacing="4" fill="#f0d592" text-anchor="middle"><textPath href="#n' + name + '" startOffset="50%">' + name + '</textPath></text>';
  }
  function hand(x, y, len, w) { // a faceted hand with a counterweight
    return '<g><path d="M' + x + ' ' + (y - len) + 'L' + (x - w) + ' ' + y + 'L' + x + ' ' + (y + len * .24) + 'Z" fill="#fff0c4"/><path d="M' + x + ' ' + (y - len) + 'L' + (x + w) + ' ' + y + 'L' + x + ' ' + (y + len * .24) + 'Z" fill="#b98836"/><circle cx="' + x + '" cy="' + y + '" r="' + w * 1.35 + '" fill="url(#g1)" stroke="#4d3510" stroke-width="1.4"/></g>';
  }
  var shade = function (body, dx, dy) { return '<g transform="translate(' + dx + ' ' + dy + ')" opacity=".42">' + body.replace(/fill="[^"]*"/g, 'fill="#02060f"').replace(/stroke="[^"]*"/g, 'stroke="none"') + '</g>'; };

  var W = $('watch'), wheels = [
    ['g', 436, 452, 58, 32, 6, -1], ['g', 562, 446, 46, 26, 5, 1.31], ['g', 566, 548, 40, 20, 5, -1.7]
  ];
  var bal = '<circle cx="500" cy="500" r="54" fill="none" stroke="#5d431a" stroke-width="13"/><circle cx="500" cy="500" r="54" fill="none" stroke="url(#br)" stroke-width="10"/><path d="M446 500h108M500 446v108" stroke="url(#br)" stroke-width="7"/><path d="M446 500h108" stroke="#f6dc97" stroke-width="3"/>' +
    [0, 60, 120, 180, 240, 300].map(function (d) { return '<circle cx="500" cy="439" r="4.5" fill="#f6dc97" stroke="#5d431a" transform="rotate(' + (d + 30) + ' 500 500)"/>'; }).join('');
  var spring = (function () { var d = 'M500 500'; for (var a = 0; a < TAU * 5; a += .3) d += 'L' + pol(500, 500, 5 + a * .95, a); return '<path d="' + d + '" fill="none" stroke="#7fa0e6" stroke-width="1.5"/>'; })();
  var needle = '<path d="M496 500L498.4 74h3.2L504 500Z" fill="#f6dfa3"/><path d="M500 74h1.6L504 500H500Z" fill="#a97b2e"/><path d="M498.4 74h3.2l.6 76h-4.4z" fill="#d9849a"/><path d="M497 500h6l2 84h-10z" fill="url(#g1)"/><path d="M500 640C480 622 480 600 500 580 520 600 520 622 500 640Z" fill="url(#g1)" stroke="#5b3f13"/>';

  W.innerHTML = svg(crown()) + metal(500, 500, 492, 0) + metal(500, 500, 461, 180) + svg(dial()) +
    metal(500, 500, 97, 40) + svg('<circle cx="500" cy="500" r="89" fill="url(#pit)"/><g clip-path="url(#hole)">' + wheels.map(function (w, i) { return '<g data-w="' + i + '">' + gear(w[1], w[2], w[3], w[4], { f: 'url(#br)', s: w[5], h: 7 }) + '</g>'; }).join('') + spring + '<g id="bal">' + bal + '</g><path d="M400 566Q450 520 500 500T606 470" fill="none" stroke="#6b4c1c" stroke-width="19" stroke-linecap="round"/><path d="M400 565Q450 519 500 499T606 469" fill="none" stroke="url(#br)" stroke-width="15" stroke-linecap="round"/><circle cx="500" cy="500" r="9" fill="#b4546a" stroke="#f3dc9e" stroke-width="3"/></g><circle cx="500" cy="500" r="87" fill="none" stroke="#000a" stroke-width="4"/>') +
    metal(292, 500, 106, 20) + metal(708, 500, 106, 70) + metal(500, 708, 106, 120) + svg(sub(292, 500, 7, 1, 'DAYS', 28) + sub(708, 500, 24, 6, 'HOURS', 24) + sub(500, 708, 60, 15, 'MINUTES', 60)) +
    [[292, 500], [708, 500], [500, 708]].map(function (p, i) {
      var h = hand(p[0], p[1], 78, 8);
      return '<div class="hand" data-s="' + i + '" style="transform-origin:' + p[0] / 10 + '% ' + p[1] / 10 + '%">' + svg(shade(h, 3, 4)) + '</div><div class="hand" data-h="' + i + '" style="transform-origin:' + p[0] / 10 + '% ' + p[1] / 10 + '%">' + svg(h) + '</div>';
    }).join('') +
    '<div style="transform:translate(.7%,1.1%);opacity:.4"><div class="hand" data-s="3" style="width:100%;height:100%">' + svg(needle.replace(/fill="[^"]*"/g, 'fill="#02060f"').replace(/stroke="[^"]*"/g, '')) + '</div></div>' +
    '<div class="hand" data-h="3">' + svg(needle) + '</div>' +
    svg('<circle cx="500" cy="500" r="17" fill="url(#g1)" stroke="#4d3510" stroke-width="2"/><circle cx="500" cy="500" r="6" fill="#6b4c1c"/><path d="M500 60A440 440 0 0 0 92 336 700 700 0 0 1 700 108 440 440 0 0 0 500 60Z" fill="url(#glass)"/>') +
    '<div class="bloom" id="bloom"></div>';

  // the great wheels behind the watch
  $('works').innerHTML = [[-12, 62, 74, 48, 260, 1], [78, -22, 62, 40, 215, -1], [84, 66, 40, 26, 140, 1], [30, -18, 30, 20, 105, 1]].map(function (g) {
    return '<svg viewBox="0 0 200 200" style="left:' + g[0] + 'vmax;top:' + g[1] * .6 + 'vmax;width:' + g[2] * .7 + 'vmax;--t:' + g[4] + 's;--r:' + g[5] * 360 + 'deg">' + gear(100, 100, 98, g[3], { f: '#c39a4c', k: '#f0d99a', w: .5, h: 8, s: 6, j: '#0a1530' }) + '</svg>';
  }).join('');

  /* ---------- time ---------- */
  var els = { h: [0, 1, 2, 3].map(function (i) { return W.querySelector('[data-h="' + i + '"]'); }), s: [0, 1, 2, 3].map(function (i) { return W.querySelector('[data-s="' + i + '"]'); }) };
  var teeth = wheels.map(function (w, i) { return W.querySelector('[data-w="' + i + '"]'); }), balance = $('bal'), born = performance.now(), last = {};
  function turn(i, a) {
    if (last[i] === a) return;
    last[i] = a; els.h[i].style.transform = els.s[i].style.transform = 'rotate(' + a + 'deg)';
  }
  function hands(now) {
    var left = Math.max(0, MIDNIGHT - now), still = calm.matches;
    if (!open && left) left = still ? Math.ceil(left / 1e3) * 1e3 : Math.ceil(left / 125) * 125; // eight beats a second
    if (open) left = 0;
    // on arrival the hands sweep from the top to the time
    var k = still ? 1 : Math.min(1, (performance.now() - born - 250) / 2200); k = k < 0 ? 0 : 1 - Math.pow(1 - k, 4);
    var a = [left / DAY / 7, left / 36e5 % 24 / 24, left / 6e4 % 60 / 60, left / 1e3 % 60 / 60];
    a.forEach(function (v, i) { v = v ? (1 - v % 1) % 1 : 0; turn(i, +(v * 360 * k).toFixed(3)); });
  }
  function frame(t) {
    hands(Date.now());
    if (!calm.matches) {
      balance.setAttribute('transform', 'rotate(' + f(Math.sin(t / 1e3 * TAU / 1.1) * 140) + ' 500 500)');
      var beat = Math.floor(t / 550) + Math.min(1, t % 550 / 90);
      teeth.forEach(function (g, i) { var w = wheels[i]; g.setAttribute('transform', 'rotate(' + f(beat * 6 * w[6] % 360) + ' ' + w[1] + ' ' + w[2] + ')'); });
      requestAnimationFrame(frame);
    }
  }

  /* ---------- words ---------- */
  var open = false, phase = '', me = '', dest = '/', spoken = '';
  var NUMS = ['day', 'hour', 'minute', 'second'];
  $('nums').innerHTML = NUMS.map(function () { return '<span><b></b><small></small></span>'; }).join('');
  var cells = $('nums').children;
  function read() {
    var now = Date.now(), s = Math.ceil((MIDNIGHT - now) / 1e3), next = open ? 'open' : s > 0 ? 'count' : 'new';
    if (next !== phase) {
      var watched = phase !== '';
      phase = next;
      $('left').hidden = next !== 'count';
      $('title').textContent = next === 'open' ? 'Our doors are open' : next === 'new' ? 'Happy New Year' : 'Counting down to 2027';
      $('sub').textContent = next === 'open' ? 'Come in, and see what we can make for your story.' : next === 'new' ? 'Our doors are about to open. Stay close.' : 'Our doors open with the New Year.';
      if (watched && !calm.matches) { $('bloom').classList.remove('on'); void $('bloom').offsetWidth; $('bloom').classList.add('on'); }
      buttons();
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
    var a = el('a', 'btn gold', open ? 'Come in' : 'Enter the studio'); a.href = dest; box.append(a);
    if (me === 'owner' && !open) box.append(el('button', 'btn', 'Open it to everyone', ask));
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
    (function tick() { read(); if (calm.matches) hands(Date.now()); setTimeout(tick, 1003 - Date.now() % 1e3); })();
  });
  setInterval(function () { if (!open && !document.hidden) check(); }, 3e4);
  document.addEventListener('visibilitychange', function () { if (!open && !document.hidden) check(); });
  requestAnimationFrame(frame);
})();
