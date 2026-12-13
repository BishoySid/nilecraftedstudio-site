/* nile-book.js · the storybook at the foot of the gold divider (home page).
   The link works on its own (storybook.html#open); this adds the drifting dust and the
   "sits up and opens" moment before the storybook page takes over. Styles: nile-book.css. */
(function () {
  'use strict';
  var nb = document.getElementById('nbBook');
  if (!nb) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // a dozen motes, spread along the page edge; fixed values so every visit looks the same
  var dust = nb.querySelector('.nb-dust');
  var M = [[8,-10,3.4,0,5,1],[18,6,4.1,.6,4,0],[27,-4,3.2,1.3,6,0],[36,12,3.9,.3,4,1],[44,-14,4.4,2.1,5,0],[52,4,3.5,1.7,4,0],
           [60,-6,4,.9,6,1],[68,14,3.3,2.6,4,0],[76,-2,4.2,1.1,5,0],[84,10,3.6,2.9,4,1],[30,18,4.6,3.3,4,0],[64,-18,3.8,3.6,5,0],
           [14,-20,4.8,1.9,3,0],[48,22,4.3,3.0,3,1],[72,-12,3.7,.4,3,0],[90,-8,4.5,2.3,4,0]];
  M.forEach(function (m, k) {
    var i = document.createElement('i');
    if (m[5]) i.className = 'st';
    i.style.cssText = '--x:' + m[0] + '%;--dx:' + m[1] + 'px;--d:' + m[2] + 's;--w:' + (-m[3]) + 's;--s:' + m[4] + 'px;--y:' + (8 + (k * 7) % 40) + 'px;--h:' + (-(70 + (k * 13) % 50)) + 'px';
    dust.appendChild(i);
  });

  // only animate while the book is on screen
  if (!RM && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { nb.classList.toggle('nb-live', es[0].isIntersecting); }, { rootMargin: '80px' }).observe(nb);
  } else if (!RM) nb.classList.add('nb-live');

  var veil = null, busy = false, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function reset() {
    timers.forEach(clearTimeout); timers = []; busy = false;
    nb.classList.remove('nb-go', 'nb-open'); nb.style.transform = '';
    if (veil) { veil.remove(); veil = null; }
    [].forEach.call(document.querySelectorAll('.nb-burst'), function (b) { b.remove(); });
  }
  // coming back with the Back button shows the book closed again
  window.addEventListener('pageshow', function (e) { if (e.persisted) reset(); });

  function burst(x, y, n) {
    if (!Element.prototype.animate) return;
    for (var k = 0; k < n; k++) {
      var p = document.createElement('span'); p.className = 'nb-burst';
      p.style.left = x + 'px'; p.style.top = y + 'px';
      document.body.appendChild(p);
      var a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 120, s = .6 + Math.random() * 1.6;
      var an = p.animate([
        { transform: 'translate(0,0) scale(.3)', opacity: 0 },
        { opacity: 1, offset: .2 },
        { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r * .7 - 50 - Math.random() * 60) + 'px) scale(' + s + ')', opacity: 0 }
      ], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'forwards' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(p);
    }
  }

  nb.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return; // new tab etc.
    if (RM) return;                                                                  // straight to the storybook
    e.preventDefault();
    if (busy) return; busy = true;
    var href = nb.getAttribute('href');
    veil = document.createElement('div'); veil.className = 'nb-veil'; document.body.appendChild(veil);
    void veil.offsetWidth; veil.classList.add('in');

    var r = nb.getBoundingClientRect();
    var dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
    var s = Math.max(.7, Math.min(1.6, innerHeight * .5 / 250, innerWidth * .88 / 380)); // the open spread is 380px wide at scale 1
    nb.classList.add('nb-go');
    nb.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')';
    burst(r.left + r.width / 2, r.top + r.height * .45, 14);

    later(function () { nb.classList.add('nb-open'); burst(innerWidth / 2, innerHeight / 2, 34); }, 900);
    later(function () { veil.classList.add('night'); }, 1500);
    later(function () { window.location.href = href; }, 2150);
  });
})();
