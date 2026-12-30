/* Nile Crafted Studio: retires the dated holiday bars on their own (nightly optimizer, Dec 17 2026).
 * Runs right after the bars in index.html (not deferred) so a visitor never sees a stale bar flash.
 * - From Dec 26, 2026 (New York): the "Holiday 2026 orders / order early for holiday delivery" bar is hidden.
 * - Until midnight on Dec 31 (New York): the bar is the New Year countdown, days to seconds (nile-countdown.css).
 *   It is the same clock as countdown.html, which it links to.
 * - Jan 1-7: it turns into "Happy New Year 2027" and leads to today's petal (nile-newyear.js).
 * - From Jan 8: a slim line again, "We're open! Happy New Year".
 * - From Feb 1, 2027: the countdown bar is hidden too, and the empty bar area with it.
 */
(function () {
  'use strict';
  var bars = document.querySelector('.promo-bars');
  if (!bars) return;
  var NY = function (iso) { return Date.parse(iso + 'T00:00:00-05:00'); };
  var t = Date.now();
  var holiday = bars.querySelector('.announce'), cd = bars.querySelector('.countdown-link');
  if (holiday && t >= NY('2026-12-26')) holiday.hidden = true;
  if (cd && t >= NY('2027-02-01')) cd.hidden = true;
  else if (cd && t >= NY('2026-12-26')) {
    var slim = cd.innerHTML, phase = '', EVE = NY('2026-12-31'), MIDNIGHT = NY('2027-01-01'), nums = [], units = [], last = '';
    var count = function (n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); };
    var show = function (n) {
      var next = n < EVE ? 'soon' : n < MIDNIGHT ? 'eve' : n < NY('2027-01-08') ? 'new' : n < NY('2027-02-01') ? 'slim' : 'over';
      if (next === phase) return;
      var live = phase === 'eve'; // the page was open at midnight
      phase = next;
      if (phase === 'over') { cd.hidden = true; if (!holiday || holiday.hidden) bars.hidden = true; return; }
      cd.classList.toggle('nye', phase !== 'slim');
      cd.classList.toggle('nye-new', phase === 'new');
      cd.classList.toggle('nye-turn', phase === 'new' && live);
      if (phase === 'slim') {
        cd.removeAttribute('aria-label');
        cd.innerHTML = slim;
        cd.querySelector('.cd-full').textContent = 'We\u2019re open! Happy New Year \u00b7 Revisit our countdown and New Year lotus';
        cd.querySelector('.cd-short').textContent = 'We\u2019re open! Happy New Year';
      } else if (phase === 'new') {
        cd.setAttribute('aria-label', 'Happy New Year 2027. Open today\u2019s petal on our New Year lotus');
        cd.innerHTML = '<span class="nye-say">Happy New Year</span><span class="nye-year">2027</span><span class="nye-go">Open today\u2019s petal <i>\u2192</i></span>';
      } else {
        cd.innerHTML = '<span class="nye-say">Counting down to 2027</span><span class="nye-clock" aria-hidden="true">' +
          ['days', 'hours', 'minutes', 'seconds'].map(function (u) { return '<span class="nye-unit"><b></b><small>' + u + '</small></span>'; }).join('') +
          '</span><span class="nye-go">' + (phase === 'eve' ? 'We\u2019re open. Open the last door' : 'Our last door opens December 31') + ' <i>\u2192</i></span>';
        nums = cd.querySelectorAll('b'); units = cd.querySelectorAll('small');
        nums[0].parentNode.hidden = phase === 'eve';
      }
    };
    var tick = function () {
      var n = Date.now();
      show(n);
      if (n < MIDNIGHT) {
        var s = Math.ceil((MIDNIGHT - n) / 1e3), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
        v.forEach(function (x, i) {
          nums[i].textContent = (x < 10 ? '0' : '') + x;
          units[i].textContent = ['day', 'hour', 'minute', 'second'][i] + (x === 1 ? '' : 's');
        });
        var say = 'New Year countdown: ' + (v[0] ? count(v[0], 'day') + ', ' : '') + count(v[1], 'hour') + ' and ' + count(v[2], 'minute') + ' until midnight in New York. Open our countdown page';
        if (say !== last) cd.setAttribute('aria-label', last = say);
      }
      setTimeout(tick, n < MIDNIGHT ? (MIDNIGHT - n) % 1e3 + 5 : 6e4);
    };
    tick();
  }
  if ((!holiday || holiday.hidden) && (!cd || cd.hidden)) bars.hidden = true;
  else if (holiday && holiday.hidden) bars.setAttribute('aria-label', 'News');
})();
