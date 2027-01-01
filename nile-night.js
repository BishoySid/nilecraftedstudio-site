/* nile-night.js · Dec 13 2026 refresh (home page). Styles: nile-night.css.
   - Drapes strings of warm lights across the top of the wedding column (#L), and hangs the studio's pieces across from them.
   - The open storybook's dust and golden words are in nile-tale.js. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  // fixed pseudo-random so every visit hangs the same lights
  function rng(seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }

  // the pieces hang on a gold wire across from the lights; phones get them as a row above the two tabs
  var work = document.getElementById('ncsWork'), tabs = document.querySelector('.gl-tabs'), R = document.getElementById('R');
  if (work && tabs && R) {
    var wide = window.matchMedia('(min-width:700px)');
    var move = function () { if (wide.matches) R.insertBefore(work, R.firstChild); else tabs.parentNode.insertBefore(work, tabs); };
    move(); if (wide.addEventListener) wide.addEventListener('change', move);
  }

  var col = document.getElementById('L');
  if (col) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wn-lights');
    svg.setAttribute('aria-hidden', 'true');
    col.insertBefore(svg, col.firstChild);
    var lastW = 0;
    var hang = function () {
      var box = svg.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height) || 170;
      if (!w || w === lastW) return;
      lastW = w;
      var r = rng(29), f = function (n) { return n.toFixed(1); }, out = ['<defs>' +
        '<radialGradient id="wnG"><stop offset="0" stop-color="#fff0c8" stop-opacity=".85"/><stop offset=".25" stop-color="#ffcf80" stop-opacity=".4"/><stop offset="1" stop-color="#ff9f45" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="wnK"><stop offset="0" stop-color="#ffd694" stop-opacity=".75"/><stop offset=".72" stop-color="#ffc173" stop-opacity=".6"/><stop offset=".9" stop-color="#ffb45e" stop-opacity=".2"/><stop offset="1" stop-color="#ffb45e" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="wnB" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fffdf2"/><stop offset=".45" stop-color="#ffe2a0"/><stop offset="1" stop-color="#e9a03f"/></radialGradient></defs>'];
      // lights far behind, out of focus: soft discs of every size
      var n = Math.max(7, Math.round(w / 46)), i;
      for (i = 0; i < n; i++) out.push('<circle cx="' + f((i + r()) * w / n) + '" cy="' + f(h * (0.06 + 0.74 * r())) + '" r="' + f(6 + 24 * r() * r()) + '" fill="url(#wnK)" opacity="' + (0.1 + 0.24 * r()).toFixed(2) + '"/>');
      // a string between two hooks: y follows a parabola, bulbs sit at uneven steps
      var string = function (x0, y0, x1, y1, sag, s, front) {
        var at = function (t) { return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t)]; }, d = 'M' + f(x0) + ' ' + f(y0) + 'Q' + f((x0 + x1) / 2) + ' ' + f((y0 + y1) / 2 + 2 * sag) + ' ' + f(x1) + ' ' + f(y1);
        out.push('<path d="' + d + '" fill="none" stroke="' + (front ? '#9a7747' : '#6d5136') + '" stroke-width="' + (front ? 1.3 : 0.8) + '"/>');
        for (var x = x0 + 14 + r() * 14, k = 0; x < x1 - 8; x += (front ? 31 : 25) * (0.8 + 0.45 * r()), k++) {
          var p = at((x - x0) / (x1 - x0)), z = s * (0.82 + 0.4 * r()), a = f((r() - 0.5) * 16), tw = front && k % 3 === 1;
          if (p[0] < -12 || p[0] > w + 12) continue;
          out.push('<g transform="translate(' + f(p[0]) + ' ' + f(p[1]) + ') rotate(' + a + ') scale(' + z.toFixed(2) + ')" opacity="' + (front ? 1 : 0.62) + '"><g' + (tw ? ' class="b" style="animation-delay:-' + (r() * 5).toFixed(1) + 's"' : '') + '><circle cy="10" r="' + f(17 + 9 * r()) + '" fill="url(#wnG)"/><path d="M0 4.5c3.6 1.6 4.8 5 3.6 8.2C2.8 15 1.2 16.6 0 17.6-1.2 16.6-2.8 15-3.6 12.7-4.8 9.5-3.6 6.1 0 4.5z" fill="url(#wnB)"/></g><path d="M-1.9 0h3.8v4.6h-3.8z" fill="#b8924a"/></g>');
        }
      };
      var small = w < 520, hooks = small ? [-0.08, 0.46, 1.06] : [-0.05, 0.3, 0.68, 1.05], back = small ? [-0.2, 0.24, 0.78, 1.2] : [-0.12, 0.13, 0.48, 0.86, 1.12], sags = [0.34, 0.46, 0.36], bs = [0.24, 0.3, 0.33, 0.22];
      for (i = 0; i < back.length - 1; i++) string(back[i] * w, 2, back[i + 1] * w, 3, h * bs[i], 0.62, false);
      for (i = 0; i < hooks.length - 1; i++) string(hooks[i] * w, 5, hooks[i + 1] * w, 5, h * sags[i], small ? 0.9 : 1.08, true);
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
})();

/* Shop gift box: confetti pop, then a small lookbook dialog */
(function () {
  var gift = document.getElementById('wnGift'), dlg = document.getElementById('wnLook');
  if (!gift || !dlg) return;
  var conf = gift.querySelector('.wg-conf');
  var cols = ['#f6b9b0', '#bfe3f0', '#f9d4a8', '#c8e6b4', '#e7b6d8', '#c6a65a'];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i, el;
  for (i = 0; i < 28; i++) {
    el = document.createElement('i');
    var a = -Math.PI / 2 + (Math.random() - .5) * 2.4, d = 60 + Math.random() * 90;
    el.style.background = cols[i % cols.length];
    el.style.setProperty('--x', Math.cos(a) * d + 'px');
    el.style.setProperty('--y', Math.sin(a) * d + 'px');
    el.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    if (i % 3 === 0) el.style.borderRadius = '50%';
    conf.appendChild(el);
  }
  for (i = 0; i < 5; i++) {
    el = document.createElement('b');
    el.style.background = cols[i];
    el.style.left = (i * 14 - 28) + 'px';
    el.style.animationDelay = (i * .8) + 's';
    el.style.setProperty('--x', (i % 2 ? 14 : -14) + 'px');
    conf.appendChild(el);
  }
  // the lookbook's pictures are on the page only while the box is open
  var grid = dlg.querySelector('.wl-grid'), items = document.getElementById('wnLookItems');
  function open() {
    if (grid && items && !grid.firstElementChild) grid.appendChild(items.content.cloneNode(true));
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  gift.addEventListener('click', function () {
    if (reduce) { open(); return; }
    gift.classList.remove('pop'); void gift.offsetWidth; gift.classList.add('pop');
    setTimeout(open, 620);
  });
  var went = false;
  dlg.addEventListener('close', function () { if (grid && items) grid.textContent = ''; gift.classList.remove('pop'); if (!went) gift.focus({ preventScroll: true }); went = false; });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) { dlg.close(); return; }
    var a = e.target.closest && e.target.closest('[data-look]');
    if (a) { went = true; } if (a) setTimeout(function () { if (dlg.open) dlg.close(); }, 0);
  });
})();
