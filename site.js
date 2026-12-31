/*!
 * Nile Crafted Studio - page behaviour (menu, founder reveal, reveal-on-scroll, FAQ).
 * Kept in its own file so the security policy can block all inline scripts.
 */
(function () {
  'use strict';

  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  // Mobile menu
  var burger = document.getElementById('burger'), menu = document.getElementById('menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
  }

  // Founder heading "ink" reveal
  var f = document.getElementById('founder');
  if (f) {
    if (!('IntersectionObserver' in window)) { f.classList.add('is-visible'); }
    else {
      f.classList.add('will-animate');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { f.classList.add('is-visible'); io.disconnect(); } });
      }, { threshold: 0.25 });
      io.observe(f.querySelector('.founder-title') || f);
    }
  }

  // Gentle fade-up for elements marked .reveal
  var rs = document.querySelectorAll('.reveal');
  if (rs.length) {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      rs.forEach(function (r) { r.classList.add('in'); });
    } else {
      document.documentElement.classList.add('js-reveal');
      var ro = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      rs.forEach(function (r) { ro.observe(r); });
    }
  }

  // The working watch (about 900 KB of pictures) waits until the visitor starts to scroll or comes near it,
  // so it never holds up the first screen
  var watch = document.querySelector('.nile-watch iframe[data-src]');
  if (watch) {
    var near = null;
    var loadWatch = function () {
      if (!watch) return;
      var w = watch; watch = null;
      window.removeEventListener('scroll', scrolled);
      if (near) near.disconnect();
      w.src = w.getAttribute('data-src'); w.removeAttribute('data-src');
    };
    var scrolled = function () { if (window.scrollY > 40) loadWatch(); };
    var look = function () {
      if (!watch) return;
      near = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) loadWatch(); }, { rootMargin: '600px 0px' });
      near.observe(watch);
    };
    if ('IntersectionObserver' in window) {
      window.addEventListener('scroll', scrolled, { passive: true });
      // look for it once everything above has settled into place, or it can seem nearer than it is
      if (document.readyState === 'complete') look(); else window.addEventListener('load', look);
    } else loadWatch();
  }

  // FAQ: only one answer open at a time
  var faqs = document.querySelectorAll('.faq details');
  faqs.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) faqs.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
