/* nile-polish.js · persona review fixes · Nov 7, 2026
   Phones: hides the Weddings/Shop switch once the visitor has scrolled past the
   two panels it controls, and brings it back when they scroll up to them. */
(function () {
  'use strict';
  var tabs = document.querySelector('.gl-tabs');
  var first = document.getElementById('glFirst');
  if (!tabs || !first) return;
  var queued = false;
  function update() {
    queued = false;
    tabs.classList.toggle('gl-tabs--away', first.getBoundingClientRect().bottom < 130);
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();

/* Dec 9, 2026: keyboard visitors. When a control reached with the keyboard sits under the floating music
   egg, the egg slides mostly off the screen edge so the control can be seen; it returns when focus moves on
   or the visitor uses the mouse or touch. */
(function () {
  'use strict';
  var mb = document.getElementById('musicBtn');
  if (!mb || !document.addEventListener) return;
  var timer = 0;
  function overlaps(el) {
    var a = el.getBoundingClientRect(), b = mb.getBoundingClientRect();
    return a.width > 0 && a.right > b.left + 8 && a.left < b.right - 8 && a.bottom > b.top + 8 && a.top < b.bottom - 8;
  }
  function check(el) {
    var kb = false;
    try { kb = el.matches(':focus-visible'); } catch (e) { kb = false; }
    mb.classList.toggle('egg-tuck', kb && el.tabIndex >= 0 && el !== mb && !mb.contains(el) && overlaps(el));
  }
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    check(el);
    clearTimeout(timer);
    timer = setTimeout(function () { if (document.activeElement === el) check(el); }, 500); // after smooth scrolling settles
  });
  document.addEventListener('pointerdown', function () { mb.classList.remove('egg-tuck'); }, { passive: true });
})();

/* Dec 25, 2026: the carriage's "Gift Timeline" option closes the doors and jumps to the timeline, but the stage
   shrinks after the jump and left the timeline's heading under the header. Close the doors quickly on that
   option and land on the section again once the stage has settled. */
(function () {
  'use strict';
  var stage = document.getElementById('wcStage');
  if (!stage) return;
  stage.addEventListener('click', function (e) {
    var leave = e.target.closest('[data-wc-leave]');
    if (!leave) return;
    var to = document.getElementById((leave.getAttribute('href') || '').slice(1));
    stage.classList.add('wc-fast');
    setTimeout(function () { if (to) to.scrollIntoView({ block: 'start' }); stage.classList.remove('wc-fast'); }, 450);
  });
})();
