/* The trim under the timepiece (opening.html), December 30, 2026. Decoration only; it leaves when the doors open. */
(function () {
  'use strict';
  var SHOW = 0; // from the start
  var w = document.getElementById('watch'), main = w.parentNode, t, ready = false;
  function fit() { t.style.setProperty('--d', w.offsetWidth + 'px'); t.style.setProperty('--y', w.offsetTop + 'px'); t.style.setProperty('--x', w.offsetLeft + w.offsetWidth / 2 + 'px'); }
  function build() {
    t = document.createElement('div'); t.className = 'trim'; t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<div class="across"><i class="long"></i><i class="tl"></i><i class="tr"></i><i class="knot"></i></div><div class="side"><i></i><i class="light"></i></div>';
    main.prepend(t);
    var see = new ResizeObserver(fit); see.observe(w); see.observe(main);
    // wait for the pictures, so everything arrives together
    Promise.all(['line', 'knot', 'l', 'r', 'side', 'light'].map(function (n) { return new Promise(function (r) { var i = new Image(); i.onload = i.onerror = r; i.src = '/trim-' + n + '.webp?v=20261230'; }); })).then(function () { ready = true; look(); });
  }
  function look() {
    var on = Date.now() >= SHOW && document.body.dataset.phase !== 'open';
    document.body.classList.toggle('trimmed', on); // keep the room from the first moment, so nothing jumps when the pictures arrive
    if (on && !t) build();
    if (!t || (on && !ready)) return;
    fit(); t.classList.toggle('on', on);
  }
  look(); setInterval(look, 500);
})();
