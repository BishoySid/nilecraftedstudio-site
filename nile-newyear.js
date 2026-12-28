/* The New Year lotus (countdown.html), December 28, 2026.
 *
 * December 31: the last door opens onto the site, and a lotus bud appears. The clock counts down to midnight.
 * January 1 to 7: one petal a day. Each one opens something the site already has, so there is nothing to keep
 * in stock and no offer to honor. A missed day stays open, so nobody is locked out.
 * From January 8: the lotus is in full bloom and every petal can be opened again.
 *
 * countdown.js owns the date (including the #preview tool) and calls window.NileNewYear.render(time).
 * What a visitor opened, and their wish, stay in their own browser.
 */
(function () {
  'use strict';
  var DAY = 864e5, FIRST = Date.parse('2027-01-01T00:00:00-05:00'), DOORS = Date.parse('2026-12-31T00:00:00-05:00');
  var KEY = 'ncs-petals', WISH = 'ncs-wish';
  var box = document.getElementById('newyear');
  if (!box) return;

  var P = [
    { t: 'Float a lotus wish', p: 'One word for the year ahead. Write it, and send it down the Nile.', wish: true },
    { t: 'The gift box', p: 'Lift the lid and see what is inside the Nile Crafted Studio Shop.', a: 'Open the gift box', h: '/#gift-box' },
    { t: 'Your name, in gold', p: 'Type a name and watch it appear on a sweatshirt, a mug or a sign.', a: 'Try your name', h: '/#gift-order' },
    { t: 'The golden carriage', p: 'The doors are open. Step inside and plan your wedding gifts.', a: 'Step inside', h: '/#weddings-open' },
    { t: 'The storybook', p: 'Turn the pages of Randa’s work, one chapter at a time.', a: 'Open the book', h: '/storybook.html#open' },
    { t: 'Your date, your timeline', p: 'Add your wedding date and see when to order each piece.', a: 'See my timeline', h: '/#wedding-timeline' },
    { t: 'Full bloom', p: 'Seven petals, one lotus. Thank you for opening the year with us. What shall we make together?', a: 'Start a custom order', h: '/#quote' }
  ];
  var LOTUS = '<svg viewBox="-24 -30 48 42" aria-hidden="true"><ellipse cy="6" rx="22" ry="5" fill="#2f7a55"/><path d="M0 2C-6-8-5-18 0-26 5-18 6-8 0 2z" fill="#f4c6cf"/><path d="M0 2C-10-2-16-10-16-18-8-16-3-10 0 2zM0 2C10-2 16-10 16-18 8-16 3-10 0 2z" fill="#e9a3b4"/><path d="M0 2C-4-6-3-14 0-19 3-14 4-6 0 2z" fill="#e9c46a"/></svg>';

  var opened = [], sel = -1, time = 0, drawn = '';
  try { var o = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(o)) opened = o.filter(function (n) { return n >= 0 && n < 7; }); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(opened)); } catch (e) {} }
  function wish(v) { try { if (v != null) localStorage.setItem(WISH, v); return localStorage.getItem(WISH) || ''; } catch (e) { return v || ''; } }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function ready(i) { return time >= FIRST + i * DAY; }
  function state(i) { return !ready(i) ? 'locked' : opened.indexOf(i) > -1 ? 'open' : 'ready'; }

  // the petals are drawn back to front: outside ones first, the middle one last
  function flower() {
    var s = '<svg class="ny-flower" viewBox="0 0 440 262" aria-hidden="true"><defs><linearGradient id="nyP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d3d6"/><stop offset=".6" stop-color="#e2a09b"/><stop offset="1" stop-color="#b46a62"/></linearGradient>' +
      '<linearGradient id="nyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f86c9"/><stop offset="1" stop-color="#27488f"/></linearGradient></defs>';
    [0, 6, 1, 5, 2, 4, 3].forEach(function (i) {
      var st = state(i), a = (i - 3) * 25, k = st === 'open' ? 1 : .8;
      if (st !== 'open') a *= st === 'ready' ? .62 : .42;
      s += '<g class="ny-petal ' + st + (i === sel ? ' sel' : '') + '" data-p="' + i + '" style="transform:rotate(' + a + 'deg) scale(' + k + ')"><path d="M220 232C176 176 184 92 220 34c36 58 44 142 0 198z" fill="url(#' + (st === 'open' ? 'nyP' : 'nyB') + ')"/></g>';
    });
    return s + '<path d="M92 236q128 34 256 0-34 22-128 22T92 236z" fill="#2f7a55"/><circle cx="220" cy="228" r="13" fill="#e9c46a"/></svg>';
  }

  function card() {
    if (sel < 0) {
      if (time < FIRST) return '<small>Opens January 1</small><h3>Seven petals, seven days</h3><p>Come back on New Year’s Day for the first one.</p>';
      var n = [6, 5, 4, 3, 2, 1, 0].filter(function (i) { return state(i) === 'ready'; })[0];
      if (n != null) return '<small>January ' + (n + 1) + '</small><h3>A petal is ready</h3><p>Tap the glowing petal to open it.</p>';
      return '<small>All caught up</small><h3>' + (ready(6) ? 'The lotus is in full bloom' : 'The next petal opens tomorrow') + '</h3><p>Tap any open petal to see it again.</p>';
    }
    var d = P[sel], h = '<small>January ' + (sel + 1) + '</small><h3 tabindex="-1">' + d.t + '</h3><p>' + d.p + '</p>';
    if (!d.wish) return h + '<a class="btn gold" href="' + d.h + '">' + d.a + '</a>';
    var w = wish();
    return h + '<form class="ny-wish"><label>Your word<input name="w" maxlength="18" autocomplete="off" placeholder="e.g. Joy" value="' + esc(w) + '"></label><button class="btn gold" type="submit">Float it</button></form>' +
      '<div class="ny-river" role="status">' + (w ? '<div class="ny-boat">' + esc(w) + LOTUS + '</div>' : '') + '</div><p class="ny-note">Only you can see it. It stays in this browser.</p>';
  }

  function draw() {
    box.querySelector('.ny-lead').textContent = time < FIRST ? 'Behind the last door, a lotus is waiting. One petal opens each day of the new year’s first week.' :
      time < FIRST + 7 * DAY ? 'One petal opens each day this week, and each one holds a small surprise.' : 'Every petal is open. Tap one to see what it holds.';
    box.querySelector('.ny-art').innerHTML = flower();
    box.querySelector('.ny-days').innerHTML = P.map(function (d, i) {
      var st = state(i);
      return '<button type="button" class="ny-day ' + st + '" data-p="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="January ' + (i + 1) + ': ' + (st === 'open' ? d.t : st === 'ready' ? 'ready to open' : 'not open yet') + '">Jan<b>' + (i + 1) + '</b></button>';
    }).join('');
    box.querySelector('.ny-card').innerHTML = card();
  }

  function pick(i, keys) {
    if (!ready(i)) {
      sel = -1; draw();
      box.querySelector('.ny-card').innerHTML = '<small>Not yet</small><h3>This petal opens January ' + (i + 1) + '</h3><p>Come back then to see what it holds.</p>';
    } else {
      var fresh = opened.indexOf(i) < 0;
      sel = i;
      if (fresh) { opened.push(i); save(); }
      draw();
      if (fresh) burst(i === 6 ? 5 : 1);
    }
    var b = box.querySelector('.ny-day[data-p="' + i + '"]');
    if (keys && b) b.focus({ preventScroll: true });
  }

  box.addEventListener('click', function (e) {
    var t = e.target.closest('[data-p]');
    if (t) pick(+t.getAttribute('data-p'), t.tagName === 'BUTTON');
  });
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = f.elements.w.value.trim();
    if (!v) { f.elements.w.focus(); return; }
    wish(v);
    box.querySelector('.ny-river').innerHTML = '<div class="ny-boat go">' + esc(v) + LOTUS + '</div>';
    f.elements.w.blur();   // put the phone keyboard away so the river can be seen
  });

  // gold fireworks: a few at the last door and each new petal, a full sky at midnight
  function burst(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, bits = [], left = n, last = 0;
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
    document.body.appendChild(c);
    function shell() {
      var cx = W * (.2 + Math.random() * .6), cy = H * (.15 + Math.random() * .35), col = ['#e9c46a', '#ffe9b8', '#f4c6cf', '#ff8a7a'][Math.floor(Math.random() * 4)];
      for (var i = 0; i < 46; i++) { var a = i / 46 * 6.283, v = 1.4 + Math.random() * 3; bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: col }); }
    }
    (function step(t) {
      if (left && t - last > 420) { shell(); left--; last = t; }
      x.clearRect(0, 0, W, H);
      bits = bits.filter(function (b) { b.x += b.vx; b.y += b.vy; b.vy += .035; b.vx *= .985; b.l -= .013; if (b.l <= 0) return false; x.globalAlpha = b.l; x.fillStyle = b.c; x.fillRect(b.x, b.y, 2.6, 2.6); return true; });
      if (left || bits.length) requestAnimationFrame(step); else c.remove();
    })(1e3);
  }

  window.NileNewYear = {
    burst: burst,
    render: function (t, show) {
      time = t;
      box.hidden = !show;
      var k = show + '|' + Math.floor((t - DOORS) / DAY);
      if (show && k !== drawn) { sel = -1; draw(); }
      drawn = k;
    }
  };
})();
