/* The timepiece on opening.html: a pocket chronograph that counts down to the New Year in New York.
 * Its scales are printed in reverse, so every hand turns clockwise and all of them meet at the top at midnight.
 * nile-door.js decides who may go in; this page asks it every half minute.
 * Once the doors are open it is the studio's clock: the same watch, dressed with an hour dial and a calendar, on New York time. */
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
  var NUM = 'font-weight="600" style="font-variant-numeric:lining-nums"';
  var SERIF = 'Cormorant Garamond,Georgia,serif', CAPS = 'Cinzel,Georgia,serif';
  // the upper plate, cut along the curve of the logo's boat
  var WING = 'M199 330C300 384 400 395 500 395S700 384 801 330A346 346 0 0 0 199 330Z';
  var DEFS = '<defs>' +
    '<linearGradient id="g1" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".14" stop-color="#ffdf8e"/><stop offset=".34" stop-color="#d9982f"/><stop offset=".5" stop-color="#8a5210"/><stop offset=".62" stop-color="#f3c25c"/><stop offset=".7" stop-color="#fff0bd"/><stop offset=".84" stop-color="#c07f20"/><stop offset="1" stop-color="#5e3407"/></linearGradient>' +
    '<linearGradient id="g3" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5e3407"/><stop offset=".16" stop-color="#d9982f"/><stop offset=".28" stop-color="#fff6d0"/><stop offset=".42" stop-color="#e5ab42"/><stop offset=".6" stop-color="#96590f"/><stop offset=".8" stop-color="#ffd97f"/><stop offset="1" stop-color="#5e3407"/></linearGradient>' +
    '<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".45" stop-color="#d9982f"/><stop offset="1" stop-color="#7d4a0c"/></linearGradient>' +
    '<radialGradient id="face" cx=".42" cy=".34" r=".78"><stop offset="0" stop-color="#2c4f97"/><stop offset=".5" stop-color="#162e66"/><stop offset="1" stop-color="#081330"/></radialGradient>' +
    '<radialGradient id="small" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#1f3b78"/><stop offset="1" stop-color="#091534"/></radialGradient>' +
    '<radialGradient id="pit" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3a2a14"/><stop offset="1" stop-color="#120b06"/></radialGradient>' +
    '<linearGradient id="glass" x1=".1" y1="0" x2=".6" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="plate" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#2b509c"/><stop offset=".55" stop-color="#173270"/><stop offset="1" stop-color="#0d1f4b"/></linearGradient>' +
    '<linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f4e9d6"/><stop offset="1" stop-color="#cdb898"/></linearGradient>' +
    '<radialGradient id="silver" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#fffdf6"/><stop offset=".6" stop-color="#f3ebd8"/><stop offset="1" stop-color="#cfc1a0"/></radialGradient>' +
    '<linearGradient id="blued" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#3f6fe0"/><stop offset=".5" stop-color="#1c3f9f"/><stop offset="1" stop-color="#0e2266"/></linearGradient>' +
    '<linearGradient id="num" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff6d2"/><stop offset=".5" stop-color="#f7d17c"/><stop offset="1" stop-color="#d9a040"/></linearGradient>' +
    '<linearGradient id="bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7a550"/><stop offset=".5" stop-color="#a8712a"/><stop offset="1" stop-color="#6c430f"/></linearGradient>' +
    '<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#dfe6f3"/><stop offset="1" stop-color="#aab6cf"/></linearGradient>' +
    '<linearGradient id="flute" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6e3f0a"/><stop offset=".3" stop-color="#fff0bd"/><stop offset=".55" stop-color="#dc9f38"/><stop offset="1" stop-color="#5e3407"/></linearGradient>' +
    '<linearGradient id="round" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2a1402" stop-opacity=".75"/><stop offset=".22" stop-color="#2a1402" stop-opacity="0"/><stop offset=".36" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".74" stop-color="#2a1402" stop-opacity=".12"/><stop offset="1" stop-color="#2a1402" stop-opacity=".8"/></linearGradient>' +
    '<radialGradient id="deep" gradientUnits="userSpaceOnUse" cx="506" cy="512" r="462"><stop offset=".93" stop-color="#01040c" stop-opacity="0"/><stop offset="1" stop-color="#01040c" stop-opacity=".75"/></radialGradient>' +
    '<radialGradient id="well" cx=".53" cy=".55" r=".53"><stop offset=".84" stop-color="#3b2a0c" stop-opacity="0"/><stop offset="1" stop-color="#3b2a0c" stop-opacity=".5"/></radialGradient>' +
    '<radialGradient id="petal" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#8a5210"/><stop offset=".45" stop-color="#f0b94e"/><stop offset="1" stop-color="#fff3c6"/></radialGradient>' +
    '<pattern id="grain" width="26" height="22" patternUnits="userSpaceOnUse"><rect width="26" height="22" fill="#060d24"/><g fill="none" stroke="#7f9fe6" stroke-opacity=".17"><circle cx="13" cy="11" r="12"/><circle cx="13" cy="11" r="8"/><circle cx="13" cy="11" r="4"/><circle cx="0" cy="0" r="12"/><circle cx="26" cy="0" r="12"/><circle cx="0" cy="22" r="12"/><circle cx="26" cy="22" r="12"/></g></pattern>' +
    '<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>' +
    '<clipPath id="lens"><circle cx="500" cy="500" r="456"/></clipPath><clipPath id="up"><path d="' + WING + '"/></clipPath></defs>';

  function ring(r, w, c) { return '<circle cx="500" cy="500" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; }
  function knob(a, w, h, top) { // a pusher, or the crown: fluted, each groove catching its own light
    var y = 500 - 486 - h, x = 500 - w / 2, n = top ? 13 : 9, b = h * .7, s = '', i, u, u1;
    var side = function (v) { return 500 - w / 2 * Math.cos(v / n * Math.PI); }; // grooves crowd together towards the edges, as on a turned knob
    s += '<rect x="' + (500 - w * .25) + '" y="' + (y + b - 2) + '" width="' + w * .5 + '" height="' + h * .55 + '" fill="url(#g3)"/><rect x="' + (500 - w * .33) + '" y="' + (y + b) + '" width="' + w * .66 + '" height="5" rx="2.5" fill="url(#g3)" stroke="#4d3510" stroke-width="1"/>';
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + b + '" rx="' + (top ? 10 : 7) + '" fill="#8a5210" stroke="#3c2204" stroke-width="2.4"/>';
    for (i = 0; i < n; i++) { u = side(i); u1 = side(i + 1); s += '<rect x="' + f(u) + '" y="' + (y + 5) + '" width="' + f(u1 - u) + '" height="' + f(b - 10) + '" rx="' + f((u1 - u) / 2.4) + '" fill="url(#flute)"/>'; }
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + b + '" rx="' + (top ? 10 : 7) + '" fill="url(#round)"/><rect x="' + (x + 5) + '" y="' + (y + 1) + '" width="' + (w - 10) + '" height="3" rx="1.5" fill="#fff3c4" opacity=".85"/>';
    return '<g transform="rotate(' + a + ' 500 500)">' + s + '</g>';
  }
  function metal(x, y, r, turn) { return '<div class="metal" style="left:' + (x - r) / 10 + '%;top:' + (y - r) / 10 + '%;width:' + r / 5 + '%;height:' + r / 5 + '%;--a:' + turn + 'deg"></div>'; }
  function light(name) { return '<div class="light-' + name + '"></div>'; } // light that stays put while the parts turn beneath it
  function crown() {
    var s = DEFS;
    s += '<circle cx="500" cy="-84" r="76" fill="none" stroke="#4d3510" stroke-width="27"/><circle cx="500" cy="-84" r="76" fill="none" stroke="url(#g1)" stroke-width="22"/><circle cx="500" cy="-84" r="84.5" fill="none" stroke="#5e3407" stroke-width="2.5" opacity=".45"/><path d="M' + pol(500, -84, 78, -1.35) + 'A78 78 0 0 1 ' + pol(500, -84, 78, .25) + '" fill="none" stroke="#fffdf0" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M' + pol(500, -84, 72, 1.9) + 'A72 72 0 0 1 ' + pol(500, -84, 72, 2.6) + '" fill="none" stroke="#fff0bd" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>';
    s += knob(-27, 66, 40) + knob(27, 66, 40) + knob(0, 104, 66, true);
    return s;
  }
  function dial() {
    var s = '', i, a;
    s += ticks(500, 500, 491, 240, 12, 2, '#5b3408') + ring(491, 2, '#4a2906') + ring(477, 1.4, '#fff3c4') + ring(470, 2.6, '#4a2906') + ring(457, 4, '#1f1203');
    // soft shadows the plates throw on the movement
    s += '<g filter="url(#soft)" fill="none" stroke="#02060f"><circle cx="503" cy="508" r="352" stroke-width="22" opacity=".85"/><path d="' + WING + '" fill="#02060f" stroke="none" opacity=".8" transform="translate(4 11)"/></g>';
    s += '<g filter="url(#soft)" fill="#02060f" opacity=".75"><circle cx="297" cy="511" r="108"/><circle cx="713" cy="511" r="108"/><circle cx="505" cy="719" r="108"/></g>';
    // numeral ring
    s += '<path fill-rule="evenodd" d="M500 44A456 456 0 1 0 500 956 456 456 0 1 0 500 44ZM500 154A346 346 0 1 1 500 846 346 346 0 1 1 500 154Z" fill="url(#face)"/>';
    return s;
  }
  function scale(clock) {
    var s = '<circle cx="500" cy="500" r="456" fill="none" stroke="url(#deep)" stroke-width="60" clip-path="url(#lens)"/>' + ring(451, 1.6, '#e3bf6e'), i, a;
    // logo plate: polished bevel, Nile waves
    s += '<path d="' + WING + '" fill="url(#plate)"/><g clip-path="url(#up)" fill="none" stroke="#a9c4ff" stroke-opacity=".17" stroke-width="1.3">';
    for (i = 0; i < 17; i++) { s += '<path d="M' + (150 - i % 2 * 23) + ' ' + (166 + i * 14.5); for (a = 0; a < 17; a++) s += 'q11.5-9 23 0t23 0'; s += '"/>'; }
    s += '</g><path d="M199 330C300 384 400 395 500 395S700 384 801 330" fill="none" stroke="#4a2906" stroke-width="9"/><path d="M199 330C300 384 400 395 500 395S700 384 801 330" fill="none" stroke="url(#g1)" stroke-width="6.5"/><path d="M200 328C300 381 400 392 500 392S700 381 800 328" fill="none" stroke="#fff6d0" stroke-width="1.4"/>';
    s += ring(346, 6, '#4a2906') + ring(346, 4, 'url(#g1)');
    // a stitched line, for the embroidery
    s += '<circle cx="501" cy="502" r="355" fill="none" stroke="#02060f" stroke-opacity=".6" stroke-width="3.4" stroke-dasharray="11 7.6" stroke-linecap="round"/><circle cx="500" cy="500" r="355" fill="none" stroke="#f3c869" stroke-width="3" stroke-dasharray="11 7.6" stroke-linecap="round"/><circle cx="499.6" cy="499.2" r="355" fill="none" stroke="#fff0bd" stroke-width=".9" stroke-dasharray="8 10.6" stroke-dashoffset="-1"/>';
    // seconds scale, printed in reverse; a gold lotus stands for zero
    s += ticks(500, 500, 450, 300, 9, 1.1, '#cbb27a', 5) + ticks(500, 500, 450, 60, 17, 2.2, '#f3dfa6', 5);
    for (i = 0; i < 13; i++) s += '<g transform="rotate(' + (i % 12 ? i * 30 : i ? 1.1 : -1.1) + ' 500 500)"><path d="M497 52h9l-1.6 27h-5.6z" fill="#02060f" opacity=".55"/><path d="M495.4 50h9.2l-1.6 26h-6z" fill="url(#num)" stroke="#6b3f0a" stroke-width=".8"/><path d="M500 50h4.6l-1.6 26h-3z" fill="#a86a17" opacity=".55"/></g>'; // applied batons, one side in shade
    for (i = 1; i < 12; i++) { a = pol(500, 502, 393, i / 12 * TAU).split(' '); s += words(+a[0] + 1.6, +a[1] + 2.4, clock ? i : 60 - i * 5, clock ? 60 : 52, SERIF, '#02060f', NUM + ' opacity=".6"') + words(a[0], a[1], clock ? i : 60 - i * 5, clock ? 60 : 52, SERIF, 'url(#num)', NUM); }
    s += '<g transform="translate(500 446)scale(1.05)" fill="url(#g1)" stroke="#5b3f13" stroke-width="1"><path d="M0-300C-15-318-13-338 0-352 13-338 15-318 0-300Z"/><path d="M0-300C-24-306-34-322-32-340-16-334-4-320 0-300ZM0-300C24-306 34-322 32-340 16-334 4-320 0-300Z"/><path d="M0-298C-28-296-46-306-52-320-32-324-12-314 0-298ZM0-298C28-296 46-306 52-320 32-324 12-314 0-298Z"/></g>';
    // signatures
    s += '<image href="/logo-main.webp?v=20261213r" x="306" y="222" width="388" height="110.7"/>';
    s += words(500, 367, 'NEW YORK TIME', 21, CAPS, '#ffe9b4', 'letter-spacing="5"');
    return s;
  }
  function ring2(x, y, r, c, w) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; }
  // small dials after the classical rule: silvered, each zone with its own engine turning, dark numerals, blued hands
  function sub(x, y, n, step, name, fine, say) { // say: the words of a calendar dial, the first one at the top
    var s = '<g transform="translate(' + f(x * .08) + ' ' + f(y * .08) + ')scale(.92)"><circle cx="' + x + '" cy="' + y + '" r="109" fill="url(#silver)"/><g fill="none" stroke="#8d7c58" stroke-opacity=".34" stroke-width=".9">', i, j, p, d;
    if (x < 500) for (i = 0; i < 36; i++) { p = pol(x, y, 24, i / 36 * TAU).split(' '); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="24"/>'; } // rosette
    else if (x > 500) for (i = 0; i < 60; i++) { d = 'M' + pol(x, y, 8, i / 60 * TAU); for (j = 1; j < 9; j++) d += 'L' + pol(x, y, 8 + j * 5, i / 60 * TAU + (j % 2 ? .05 : -.05)); s += '<path d="' + d + '"/>'; } // flame
    else for (j = 8; j < 50; j += 4.2) { d = ''; for (i = 0; i <= 144; i++) d += (i ? 'L' : 'M') + pol(x, y, j + 1.7 * Math.sin(i / 144 * TAU * 18 + j), i / 144 * TAU); s += '<path d="' + d + '"/>'; } // waves
    s += '</g><circle cx="' + x + '" cy="' + y + '" r="51" fill="none" stroke="#a98a4a" stroke-width="1.4"/><circle cx="' + x + '" cy="' + y + '" r="108" fill="none" stroke="#3b2a0c" stroke-opacity=".5" stroke-width="3"/>';
    s += ring2(x, y, 104.5, '#26386b', .9) + (say && n < 31 ? '' : ticks(x, y, 104, fine, 6, 1.3, '#26386b')) + (say ? '' : ticks(x, y, 104, n / step, 9.5, 3, '#16275a'));
    if (say) for (i = 0; i < say.length; i++) { p = say[i] && pol(x, y + 1, n === 31 ? 82 : 86, i / n * TAU).split(' '); if (p) s += words(p[0], p[1], say[i], n === 7 ? 30 : n === 12 ? 24 : 25, SERIF, '#101d4e', NUM.replace('600', '700')); }
    else for (i = 1; i < n / step; i++) { p = pol(x, y + 1, 79.5, i * step / n * TAU).split(' '); s += words(p[0], p[1], n - i * step, 33, SERIF, '#101d4e', NUM.replace('600', '700')); }
    s += (say ? '' : '<path d="M' + x + ' ' + (y - 95) + 'l6.5 10-6.5 10-6.5-10z" fill="#b8741a" stroke="#6b3f0a" stroke-width=".8"/>') + '<circle cx="' + x + '" cy="' + y + '" r="109" fill="url(#well)"/>';
    s += '</g><path id="n' + name + '" d="M' + (x - 129) + ' ' + y + 'A129 129 0 0 0 ' + (x + 129) + ' ' + y + '" fill="none"/>'; // named below, clear of the hand
    return s + '<text font-family="' + CAPS + '" font-size="24" letter-spacing="3.5" fill="#ffe6a8" text-anchor="middle"><textPath href="#n' + name + '" startOffset="' + (x < 500 ? 29 : x > 500 ? 71 : 50) + '%">' + name + '</textPath></text>';
  }
  function hand(x, y, len) { // a blued leaf with a round counterweight
    var L = function (k) { return y - len * k; }, w = 7.2;
    return '<g><path d="M' + x + ' ' + (y - len) + 'C' + (x - w * 1.5) + ' ' + L(.62) + ' ' + (x - w) + ' ' + L(.3) + ' ' + (x - 2.4) + ' ' + y + 'V' + (y + len * .34) + 'H' + (x + 2.4) + 'V' + y + 'C' + (x + w) + ' ' + L(.3) + ' ' + (x + w * 1.5) + ' ' + L(.62) + ' ' + x + ' ' + (y - len) + 'Z" fill="url(#blued)" stroke="#0b1b52" stroke-width=".8"/><path d="M' + x + ' ' + (y - len) + 'C' + (x - w * 1.5) + ' ' + L(.62) + ' ' + (x - w) + ' ' + L(.3) + ' ' + x + ' ' + (y - 8) + 'Z" fill="#7fa6ff" opacity=".75"/><circle cx="' + x + '" cy="' + (y + len * .33) + '" r="5.5" fill="url(#blued)" stroke="#0b1b52" stroke-width=".8"/><circle cx="' + x + '" cy="' + y + '" r="8.5" fill="url(#g1)" stroke="#4d3510" stroke-width="1.3"/></g>';
  }
  // hour and minute hands of the clock: a slim gold stem that opens into a lotus bud
  function long(len, w, b) {
    var y = 500 - len, t = y + len * .3, m = (y + t) / 2, bud = function (k) { return 'M500 ' + f(t + 6 - 8 * k) + 'C' + f(500 - b * k) + ' ' + f(m + 16) + ' ' + f(500 - b * k) + ' ' + f(m - 22) + ' 500 ' + f(y + (1 - k) * 60) + 'C' + f(500 + b * k) + ' ' + f(m - 22) + ' ' + f(500 + b * k) + ' ' + f(m + 16) + ' 500 ' + f(t + 6 - 8 * k) + 'Z'; };
    return '<path d="M' + (500 - w) + ' 500L' + (500 - w * .6) + ' ' + f(t) + 'H' + (500 + w * .6) + 'L' + (500 + w) + ' 500V560H' + (500 - w) + 'Z" fill="url(#num)" stroke="#4a2906" stroke-width="1.6"/><path fill-rule="evenodd" d="' + bud(1) + bud(.52) + '" fill="url(#num)" stroke="#4a2906" stroke-width="1.6"/><path d="M500 500V' + f(t) + '" stroke="#fffbe8" stroke-width="1.4" opacity=".8"/>';
  }
  var shade = function (body, dx, dy) { return '<g transform="translate(' + dx + ' ' + dy + ')" opacity=".42">' + body.replace(/fill="[^"]*"/g, 'fill="#02060f"').replace(/stroke="[^"]*"/g, 'stroke="none"') + '</g>'; };

  /* ---------- the movement ----------
   * opening-physics.js swings the balance and releases the train, five beats a second. Every wheel follows from its
   * teeth: the 100-tooth fourth wheel carries the seconds hand, drives the escape wheel through a 10-tooth pinion and
   * turns a 28-tooth third wheel. The escape wheel has 15 teeth, so each beat lets half a tooth pass the lever. */
  var W = $('watch'), M = 4.546, Q = TAU / 8;
  var at = function (d, a) { return [500 + d * Math.sin(a), 500 - d * Math.cos(a)]; };
  var E = at(250, 3 * Q), T = at(290.9, 5 * Q), P = at(174, 3 * Q); // escape wheel, third wheel, lever
  function mesh(dir, n) { // the starting angle that puts a tooth of an n-tooth wheel into a gap of the 100-tooth one
    var t = TAU / n; return (dir + Math.PI - t * (.78 - (dir / (TAU / 100) - .28))) * 360 / TAU;
  }
  function cog(x, y, n, o) { o.h = 2 * M; o.w = o.w || 1; return gear(x, y, n * M / 2 + .9 * M, n, o); }
  function shine(x, y, r) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="none" stroke="#fff3c6" stroke-width="1.6" opacity=".75"/>'; }
  var fourth = cog(500, 500, 100, { f: 'url(#bronze)', k: '#3c2204', s: 6 }) + shine(500, 500, 206) + ring(213, 1, '#5e3407') + ring(219, .8, '#ffe39a');
  var third = cog(T[0], T[1], 28, { f: 'url(#br)', s: 5 }) + shine(T[0], T[1], 43.5);
  var pinion = mesh(3 * Q, 10), e0 = pinion * TAU / 360;
  var escape = (function () {
    var x = E[0], y = E[1], d = '', t = TAU / 15, lock = 7 * Q - 30 / 360 * TAU - e0, i, a; // a tooth waits at the lever's first stone
    for (i = 0; i < 15; i++) { a = lock + i * t; d += (i ? 'L' : 'M') + pol(x, y, 45, a + t * .62) + 'L' + pol(x, y, 60, a + t * .1) + 'L' + pol(x, y, 65, a) + 'L' + pol(x, y, 60, a - t * .02) + 'L' + pol(x, y, 45, a + t * .14); }
    d += 'Z';
    for (i = 0; i < 4; i++) { a = i * TAU / 4; d += 'M' + pol(x, y, 37, a + .16) + 'A37 37 0 0 1 ' + pol(x, y, 37, a + TAU / 4 - .16) + 'L' + pol(x, y, 14, a + TAU / 4 - .4) + 'A14 14 0 0 0 ' + pol(x, y, 14, a + .4) + 'Z'; }
    return '<path fill-rule="evenodd" d="' + d + '" fill="url(#steel)" stroke="#2c3857" stroke-width="1.2"/><circle cx="' + f(x) + '" cy="' + f(y) + '" r="41" fill="none" stroke="#8d9bb8" stroke-width="1"/>' + gear(x, y, 5 * M + .9 * M, 10, { f: 'url(#br)', h: 2 * M, s: 0, w: 1 });
  })();
  var lever = (function () { // drawn pointing up, then turned towards the balance
    var x = f(P[0]), y = f(P[1]), g = function (dx, dy) { return f(P[0] + dx) + ' ' + f(P[1] + dy); };
    return '<g transform="rotate(-45 ' + x + ' ' + y + ')"><path d="M' + g(-5, 0) + 'L' + g(-4, -82) + 'l-6-11 5 0 5 8 5-8 5 0-6 11L' + g(5, 0) + 'Q' + g(20, -9) + ' ' + g(37, 1) + 'L' + g(32, 11) + 'Q' + g(15, 3) + ' ' + g(0, 8) + 'Q' + g(-17, 6) + ' ' + g(-38, 18) + 'L' + g(-45, 9) + 'Q' + g(-22, -8) + ' ' + g(-5, 0) + 'Z" fill="url(#steel)" stroke="#2c3857" stroke-width="1.2"/>' +
      '<path d="M' + g(23.8, 15.5) + 'L' + g(32.5, 19.7) + 'L' + g(39.4, 6.4) + 'L' + g(30.0, 1.8) + 'ZM' + g(-40.5, 25.1) + 'L' + g(-32.5, 19.7) + 'L' + g(-40.6, 7.1) + 'L' + g(-49.3, 13.0) + 'Z" fill="#c63a5c" stroke="#f3a9b8" stroke-width=".8"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="#c63a5c" stroke="url(#br)" stroke-width="3"/></g>';
  })();
  var bal = '<circle cx="500" cy="500" r="82" fill="none" stroke="#4a2906" stroke-width="14"/><circle cx="500" cy="500" r="82" fill="none" stroke="url(#g1)" stroke-width="11"/><circle cx="500" cy="500" r="79" fill="none" stroke="#fff3c6" stroke-width="1.3" opacity=".8"/><rect x="422" y="494" width="156" height="12" fill="#4a2906"/><rect x="422" y="495.5" width="156" height="9" fill="url(#br)"/><rect x="422" y="497" width="156" height="1.6" fill="#fff3c6" opacity=".7"/>' +
    [30, 60, 120, 150, 210, 240, 300, 330].map(function (d) { return '<circle cx="500" cy="411" r="4.6" fill="#ffe9a6" stroke="#4a2906" transform="rotate(' + (d + 90) + ' 500 500)"/>'; }).join('');
  var spring = (function () { var d = 'M' + pol(500, 500, 12, 0); for (var a = .1; a < TAU * 8; a += .12) d += 'L' + pol(500, 500, 12 + a * 1.12, a); return '<path d="' + d + '" fill="none" stroke="#7ea4f5" stroke-width="1.6"/>'; })();
  // bridges grown like lotus stems: navy steel with a polished gold edge, each holding a jewel in a bud
  function stem(d, x, y, turn) {
    return '<g fill="none" stroke-linecap="round"><path d="' + d + '" stroke="#02060f" stroke-width="18" opacity=".55" transform="translate(3 6)"/><path d="' + d + '" stroke="#4a2906" stroke-width="18"/><path d="' + d + '" stroke="url(#g1)" stroke-width="15.5"/><path d="' + d + '" stroke="#1c3b80" stroke-width="9.5"/><path d="' + d + '" stroke="#5f86d6" stroke-width="1.6" opacity=".7"/></g>' +
      '<g transform="translate(' + f(x) + ' ' + f(y) + ')rotate(' + turn + ')scale(.86)" stroke="#4a2906" stroke-width="1.2" fill="url(#g1)"><path d="M0 14C-22 8-27-8-23-20-10-17-3-6 0 14ZM0 14C22 8 27-8 23-20 10-17 3-6 0 14Z"/><path d="M0 14C-13 2-12-18 0-32 12-18 13 2 0 14Z"/></g><circle cx="' + f(x) + '" cy="' + f(y) + '" r="7.5" fill="#c63a5c" stroke="#ffe39a" stroke-width="3"/><circle cx="' + f(x - 2) + '" cy="' + f(y - 2.5) + '" r="2" fill="#fff" opacity=".8"/>';
  }
  var bridges = stem('M' + pol(500, 500, 350, 3 * Q + .3) + 'Q' + pol(500, 500, 322, 3 * Q + .1) + ' ' + pol(500, 500, 262, 3 * Q + .01), E[0], E[1], -45) + stem('M' + pol(500, 500, 350, 5 * Q - .32) + 'Q' + pol(500, 500, 335, 5 * Q - .12) + ' ' + pol(500, 500, 300, 5 * Q - .01), T[0], T[1], 45);
  // the lotus on the centre opens through the last day of the year
  var PET = '<path d="M500 500C484 484 480 462 500 438 520 462 516 484 500 500Z" fill="url(#petal)" stroke="#6b3f0a" stroke-width="1.1"/><path d="M500 498C487 483 484 462 500 441Z" fill="#fff9e0" opacity=".38"/><path d="M500 494V450" stroke="#7d4a0c" stroke-width=".9" opacity=".6"/>';
  var lotus = [[8, 22.5], [8, 0], [6, 30]].map(function (r, i) { var o = '<g data-l="' + i + '">'; for (var k = 0; k < r[0]; k++) o += '<g transform="rotate(' + (r[1] + k * 360 / r[0]) + ' 500 500)">' + PET + '</g>'; return o + '</g>'; }).join('') + '<circle cx="500" cy="500" r="9" fill="url(#pearl)" stroke="url(#g1)" stroke-width="3"/>';
  var spin = function (name, x, y, body) { return '<div class="hand" data-m="' + name + '" style="transform-origin:' + f(x / 10) + '% ' + f(y / 10) + '%">' + svg(body) + '</div>'; };
  var needle = '<path d="M496.6 500L498.7 66h2.6L503.4 500Z" fill="#fffdf6"/><path d="M500 66h1.3L503.4 500H500Z" fill="#c9b793"/><path d="M498.7 66h2.6l.5 84h-3.6z" fill="#d9849a"/><path d="M497.4 500h5.2l1 52h-7.2z" fill="url(#g1)"/><path d="M500 598C484 584 484 566 500 548 516 566 516 584 500 598Z" fill="url(#g1)" stroke="#5b3f13"/><path d="M500 594C490 583 490 568 500 554Z" fill="#fff3c6" opacity=".55"/>';

  W.innerHTML = svg(crown()) + metal(500, 500, 492, 0) + metal(500, 500, 470, 180) +
    svg('<circle cx="500" cy="500" r="456" fill="url(#grain)"/><circle cx="500" cy="500" r="118" fill="#071027"/>' + ring(118, 3, '#c98a2a')) +
    spin('third', T[0], T[1], third) + spin('fourth', 500, 500, fourth) + svg('<circle cx="500" cy="500" r="104" fill="#071027" stroke="#c98a2a" stroke-width="3"/>') + spin('escape', E[0], E[1], escape) + spin('lever', P[0], P[1], lever) +
    spin('spring', 500, 500, spring) + spin('balance', 500, 500, bal) + light('wheel') + svg(bridges) + svg(dial()) + light('sun') + '<div id="scale"></div>' +
    metal(292, 500, 106, 20) + metal(708, 500, 106, 70) + metal(500, 708, 106, 120) + '<div id="subs"></div>' +
    [[292, 500], [708, 500], [500, 708]].map(function (p, i) {
      var h = hand(p[0], p[1], 63);
      return '<div class="hand" data-s="' + i + '" style="transform-origin:' + p[0] / 10 + '% ' + p[1] / 10 + '%">' + svg(shade(h, 3, 4)) + '</div><div class="hand" data-h="' + i + '" style="transform-origin:' + p[0] / 10 + '% ' + p[1] / 10 + '%">' + svg(h) + '</div>';
    }).join('') +
    [[4, 262, 7, 30], [5, 408, 5.5, 23]].map(function (g) { var h = long(g[1], g[2], g[3]); return '<div class="hand clock" data-s="' + g[0] + '">' + svg(shade(h, 5, 7)) + '</div><div class="hand clock" data-h="' + g[0] + '">' + svg(h) + '</div>'; }).join('') +
    '<div style="transform:translate(.7%,1.1%);opacity:.4"><div class="hand" data-s="3" style="width:100%;height:100%">' + svg(needle.replace(/fill="[^"]*"/g, 'fill="#02060f"').replace(/stroke="[^"]*"/g, '')) + '</div></div>' +
    '<div class="hand" data-h="3">' + svg(needle) + '</div>' +
    svg(lotus) + svg('<path d="M500 56A444 444 0 0 0 88 335 720 720 0 0 1 704 106 444 444 0 0 0 500 56Z" fill="url(#glass)"/><path d="M' + pol(500, 500, 447, 2.15) + 'A447 447 0 0 1 ' + pol(500, 500, 447, 2.75) + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".16"/>') +
    '<div class="bloom" id="bloom"></div>';

  // the countdown's reversed scales, or the clock's hours and calendar
  function dress(clock) {
    $('scale').innerHTML = svg(scale(clock));
    $('subs').innerHTML = svg(clock ? sub(292, 500, 7, 1, 'DAY', 7, 'SMTWTFS'.split('')) + sub(708, 500, 31, 1, 'DATE', 31, Array.from({ length: 31 }, function (x, i) { return i ? i % 5 || i > 25 ? '' : i : 31; })) + sub(500, 708, 12, 1, 'MONTH', 12, 'JFMAMJJASOND'.split('')) :
      sub(292, 500, 7, 1, 'DAYS', 28) + sub(708, 500, 24, 6, 'HOURS', 24) + sub(500, 708, 60, 15, 'MINUTES', 60));
  }
  dress(false);

  // charms beside the watch: the two houses, and a locket
  var charms = [];
  (function () {
    var box = $('charms'), chains = 0, link = function () { var id = 'chain' + ++chains; return '<svg class="chain" aria-hidden="true"><defs><pattern id="' + id + '" width="8" height="13" patternUnits="userSpaceOnUse"><ellipse cx="4" cy="4.2" rx="2.3" ry="3.9" fill="none" stroke="#e9b34a" stroke-width="1.4"/><path d="M4 7.4v5.4" stroke="#fff0bd" stroke-width="1.6"/></pattern></defs><rect width="8" height="100%" fill="url(#' + id + ')"/></svg>'; };
    var gold = '<i class="metal" style="--a:20deg"></i>';
    box.innerHTML = '<div class="charm wed">' + link() + '<div class="disc">' + gold + '<span><img src="/mark-weddings.webp" width="360" height="276" alt="Weddings by Nile Crafted Studio"></span></div></div>' +
      '<div class="charm shop">' + link() + '<div class="disc">' + gold + '<span><img src="/logo-shop-name.webp" width="560" height="275" alt="Nile Crafted Studio Shop"></span></div></div>' +
      '<div class="charm locket">' + link() + '<button type="button" class="disc" aria-expanded="false" aria-label="Open the locket">' + gold + '<span class="face" role="img" aria-label="Portrait of the studio’s founder"></span><span class="lid"><i class="metal" style="--a:200deg"></i><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lidg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".5" stop-color="#d9982f"/><stop offset="1" stop-color="#8a5210"/></linearGradient></defs><circle cx="50" cy="50" r="44" fill="url(#lidg)"/><g fill="none" stroke="#6b3f0a" stroke-width="1.1"><circle cx="50" cy="50" r="39"/><circle cx="50" cy="50" r="36.5" stroke-dasharray="2.4 2"/><path d="M50 68C42 58 43 42 50 32 57 42 58 58 50 68ZM50 68C38 64 32 53 33 42 42 46 48 56 50 68ZM50 68C62 64 68 53 67 42 58 46 52 56 50 68ZM50 68C37 69 28 63 24 54 35 53 45 59 50 68ZM50 68C63 69 72 63 76 54 65 53 55 59 50 68ZM30 75q5-4 10 0t10 0 10 0 10 0"/></g></svg></span></button></div>';
    Array.prototype.forEach.call(box.children, function (el, i) { charms.push({ el: el, p: new NilePhysics.Charm([1.5, 1.9, 1.35][i], i + 1) }); });
    box.querySelector('button').addEventListener('click', function () {
      var on = this.getAttribute('aria-expanded') !== 'true';
      this.setAttribute('aria-expanded', on); this.setAttribute('aria-label', on ? 'Close the locket' : 'Open the locket');
      charms[2].p.v += on ? .35 : -.25;
    });
  })();

  // the great wheels behind the watch
  $('works').innerHTML = [[-12, 62, 74, 48, 260, 1], [78, -22, 62, 40, 215, -1], [84, 66, 40, 26, 140, 1], [30, -18, 30, 20, 105, 1]].map(function (g) {
    return '<svg viewBox="0 0 200 200" style="left:' + g[0] + 'vmax;top:' + g[1] * .6 + 'vmax;width:' + g[2] * .7 + 'vmax;--t:' + g[4] + 's;--r:' + g[5] * 360 + 'deg">' + gear(100, 100, 98, g[3], { f: '#c39a4c', k: '#f0d99a', w: .5, h: 8, s: 6, j: '#0a1530' }) + '</svg>';
  }).join('');

  /* ---------- time ---------- */
  var els = { h: [0, 1, 2, 3, 4, 5].map(function (i) { return W.querySelector('[data-h="' + i + '"]'); }), s: [0, 1, 2, 3, 4, 5].map(function (i) { return W.querySelector('[data-s="' + i + '"]'); }) };
  var part = {}; ['third', 'fourth', 'escape', 'lever', 'spring', 'balance'].forEach(function (n) { part[n] = W.querySelector('[data-m="' + n + '"]'); });
  var petals = [0, 1, 2].map(function (i) { return W.querySelector('[data-l="' + i + '"]'); }), bloomed = -1, born = performance.now(), last = {};
  function set(n, a) { part[n].style.transform = 'rotate(' + a.toFixed(2) + 'deg)'; }
  function flower(left) {
    var o = Math.round((left >= DAY * 1.5 ? .12 : .12 + .88 * Math.pow(1 - left / DAY / 1.5, 1.4)) * 200) / 200; // a bud until December 30 at noon
    if (o === bloomed) return;
    bloomed = o;
    petals.forEach(function (g, i) { g.setAttribute('transform', 'translate(500 500)rotate(' + f((1 - o) * (i - 1) * 14) + ')scale(' + ([.52, .5, .4][i] + [.66, .4, .16][i] * o).toFixed(3) + ')translate(-500 -500)'); });
  }
  function turn(i, a) {
    if (last[i] === a) return;
    last[i] = a; els.h[i].style.transform = els.s[i].style.transform = 'rotate(' + a + 'deg)';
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
      var t = newYork(still ? Math.floor(now / 1e3) * 1e3 : MIDNIGHT + watch.train * 200), day = (t - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 1e3;
      [t.getUTCDay() / 7, t.getUTCDate() % 31 / 31, t.getUTCMonth() / 12, day % 60 / 60, day / 43200 % 1, day / 3600 % 1].forEach(function (v, i) { turn(i, +(v * 360 * k).toFixed(3)); });
      return;
    }
    a.forEach(function (v, i) { v = v ? (1 - v % 1) % 1 : 0; turn(i, +(v * 360 * k).toFixed(3)); });
  }
  function movement() {
    var s = watch.train / 5 % 420, x = watch.x * 360 / TAU, k = watch.busy ? Math.max(-1, Math.min(1, watch.x * watch.dir / watch.lift)) : -1; // seven minutes: every wheel is back where it began
    set('fourth', s * 6); set('escape', pinion - s * 6 * 100 / 10); set('third', mesh(5 * Q, 28) - s * 6 * 100 / 28);
    set('lever', -watch.dir * k * 6.5); set('balance', x);
    part.spring.style.transform = 'rotate(' + (x * .45).toFixed(2) + 'deg)scale(' + (1 - x / 3600).toFixed(4) + ')'; // it winds and unwinds
  }
  function frame(t) {
    var now = Date.now(), dt = Math.min(.1, (t - then) / 1e3 || 0); then = t;
    if (!calm.matches) { watch.runTo(-(MIDNIGHT - now) / 200); movement(); charms.forEach(function (c) { c.p.run(dt); c.el.style.transform = 'rotate(' + (c.p.x * 360 / TAU).toFixed(2) + 'deg)'; }); requestAnimationFrame(frame); }
    hands(now); flower(open ? DAY * .55 : Math.max(0, MIDNIGHT - now));
  }
  movement();

  /* ---------- words ---------- */
  // some computers have no app for texts, so the number shows once the button is pressed there
  $('text').addEventListener('click', function () { if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('reach').textContent = 'No text window? Text us at (862) 414-0499.'; });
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
      if (next === 'open') { dress(true); born = performance.now(); last = {}; $('reach').textContent = 'Have something in mind?'; if (clock) document.title = 'Nile Crafted Studio | New York time'; }
      $('left').hidden = next !== 'count';
      $('title').textContent = next === 'open' ? 'Our doors are open' : next === 'new' ? 'Happy New Year' : 'Counting down to 2027';
      $('sub').textContent = next === 'open' ? 'Come in, and see what we can make for your story.' : next === 'new' ? 'Our doors are about to open. Stay close.' : 'Our doors open with the New Year.';
      if (watched && !calm.matches) { $('bloom').classList.remove('on'); void $('bloom').offsetWidth; $('bloom').classList.add('on'); }
      buttons();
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
  requestAnimationFrame(frame);
})();
