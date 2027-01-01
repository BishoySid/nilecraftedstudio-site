/* portfolio.html · larger view of a picture, clips that play while they are on screen, and the current category. */
(function () {
  'use strict';
  var $ = function (s) { return Array.from(document.querySelectorAll(s)); };
  var look = document.getElementById('look'), img = document.getElementById('lookImg'), cap = document.getElementById('lookCap');
  var pics = $('.pic:not(.clip)'), at = 0;

  function show(i) {
    at = (i + pics.length) % pics.length;
    var p = pics[at].querySelector('img');
    img.width = p.getAttribute('width'); img.height = p.getAttribute('height');
    img.src = p.src; img.alt = p.alt;
    cap.textContent = pics[at].parentNode.querySelector('.cap').textContent;
  }
  pics.forEach(function (b, i) { b.addEventListener('click', function () { show(i); look.showModal(); }); });
  document.getElementById('lookPrev').addEventListener('click', function () { show(at - 1); });
  document.getElementById('lookNext').addEventListener('click', function () { show(at + 1); });
  document.getElementById('lookX').addEventListener('click', function () { look.close(); });
  look.addEventListener('click', function (e) { if (e.target === look) look.close(); });
  look.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  look.addEventListener('close', function () { pics[at].focus(); });

  // Clips: play on screen, rest off screen. A visitor's own pause is kept.
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = 'IntersectionObserver' in window && new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      var v = x.target;
      if (!x.isIntersecting) v.pause(); else if (!calm && !v.dataset.held) v.play().catch(function () {});
    });
  }, { threshold: 0.4 });
  $('.clip').forEach(function (b) {
    var v = b.querySelector('video');
    v.muted = true;
    v.addEventListener('play', function () { b.setAttribute('aria-pressed', 'true'); });
    v.addEventListener('pause', function () { b.setAttribute('aria-pressed', 'false'); });
    b.addEventListener('click', function () { if (v.paused) { delete v.dataset.held; v.play().catch(function () {}); } else { v.dataset.held = '1'; v.pause(); } });
    if (seen) seen.observe(v);
  });

  if (!seen) return;
  var links = $('.cats a'), bar = document.querySelector('.cats');
  var spy = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      var a = links.find(function (l) { return l.hash === '#' + x.target.id; });
      if (!x.isIntersecting) return a.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      bar.scrollLeft = a.offsetLeft - 60;
    });
  }, { rootMargin: '-30% 0px -65% 0px' });
  $('section').forEach(function (s) { spy.observe(s); });
})();
