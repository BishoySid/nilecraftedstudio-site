/* nile-leaf.js · turns a page of the home page book (Jan 1 2027).
   The paper lotus folds itself away, one leaf goes over to show two more of the studio's pieces, and the lotus opens again.
   The frames are pictures of the same 3D book (book-turn-*.webp): candlelight on the weddings half, daylight on the shop half.
   They are fetched only when the book is on screen. Without them (or with reduced motion or data saving) the book is a still picture. */
(function () {
  'use strict';
  var book = document.querySelector('.wn-book'), cv = book && book.querySelector('.wn-leaf'), img = book && book.querySelector('.wn-svg');
  if (!cv || !img || !cv.getContext) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var W = 960, H = 691, N = 34, COLS = 4, FW = 576, FH = 415;   // size of the book at rest, and of each frame of the turn
  var cx = cv.getContext('2d'), sheet = null, open = [], kind = '', busy = false, side = 0, seen = false, auto = 3, timer = 0;
  cv.width = W; cv.height = H;

  function want() { return window.innerWidth < 700 ? 'night' : 'split'; }
  function pic(name) { var s = new Image(); s.src = 'book-' + name + '.webp?v=1'; return s.decode().then(function () { return s; }); }
  function load(then) {
    var k = want(); if (k === kind) return then && sheet && then();
    kind = k; sheet = null;
    Promise.all([pic('turn-' + k), pic(k + '-1'), pic(k + '-2')]).then(function (p) {
      if (k !== kind) return;
      sheet = p[0]; open = [p[1], p[2]]; draw(side ? N - 1 : 0); book.classList.add('wn-turns'); if (then) then();
    }).catch(function () { if (k === kind) { kind = ''; book.classList.remove('wn-turns'); } });
  }
  function draw(f) {
    cx.clearRect(0, 0, W, H);
    if (f === 0 || f === N - 1) cx.drawImage(open[f ? 1 : 0], 0, 0);
    else cx.drawImage(sheet, (f % COLS) * FW, sheet.height / Math.ceil(N / COLS) * Math.floor(f / COLS), FW, FH - 1, 0, 0, W, H);
  }
  function turn() {
    if (busy || !sheet || window.NileRibbonOn || book.classList.contains('wn-go')) return false;
    busy = true; clearTimeout(timer);
    var from = side, t0 = 0, was = -1;
    requestAnimationFrame(function step(now) {
      t0 = t0 || now;
      var i = Math.min(N - 1, Math.floor((now - t0) / 62));
      if (i !== was && sheet) { was = i; draw(from ? N - 1 - i : i); }
      if (i < N - 1) requestAnimationFrame(step); else { side = from ? 0 : 1; busy = false; next(7000); }
    });
    return true;
  }
  // it turns by itself a few times while it is watched, then only for a pointer
  function next(ms) { clearTimeout(timer); if (seen && auto > 0) timer = setTimeout(function () {
    if (turn()) auto--; else if (kind) next(2000);   // pictures still on their way: try again shortly
  }, ms); }
  book.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') load(turn); });
  book.addEventListener('focus', function () { if (book.matches(':focus-visible')) load(turn); });
  window.addEventListener('resize', function () { if (kind && want() !== kind) load(); });
  function watch() {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (seen) { load(); next(8500); } else clearTimeout(timer);   // after the words are written
    }, { threshold: 0.5 }).observe(book);
  }
  if (document.readyState === 'complete') watch(); else window.addEventListener('load', watch);
})();
