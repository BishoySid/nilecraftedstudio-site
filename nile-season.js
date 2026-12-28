/* Nile Crafted Studio: retires the dated holiday bars on their own (nightly optimizer, Dec 17 2026).
 * Runs right after the bars in index.html (not deferred) so a visitor never sees a stale bar flash.
 * - From Dec 26, 2026 (New York): the "Holiday 2026 orders / order early for holiday delivery" bar is hidden.
 * - Dec 26-30: the countdown bar counts down to the last door, Dec 31 (the launch).
 * - Dec 31: "We're open!" and an invitation to open the last door. Jan 1-7: today's petal (nile-newyear.js).
 * - From Jan 8: "We're open! Happy New Year".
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
    var full = cd.querySelector('.cd-full'), short = cd.querySelector('.cd-short');
    var say = function (f, s) { if (full) full.textContent = f; if (short) short.textContent = s; };
    var update = function () {
      var n = Date.now(), left = NY('2026-12-31') - n;
      if (left > 0) {
        var m = Math.ceil(left / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
        var to = d ? d + (d === 1 ? ' day ' : ' days ') + h + (h === 1 ? ' hour' : ' hours') : h ? h + (h === 1 ? ' hour ' : ' hours ') + m % 60 + ' min' : m + ' min';
        say('Our countdown to New Year\u2019s Eve \u00b7 The last door opens in ' + to, 'The last door opens in ' + to);
      } else if (n < NY('2027-01-01')) say('We\u2019re open! \u00b7 Open the last door and count down to midnight with us', 'We\u2019re open! \u00b7 Open the last door');
      else if (n < NY('2027-01-08')) say('Happy New Year! \u00b7 Open today\u2019s petal on our New Year lotus', 'Happy New Year! \u00b7 Open today\u2019s petal');
      else say('We\u2019re open! Happy New Year \u00b7 Revisit our countdown and New Year lotus', 'We\u2019re open! Happy New Year');
    };
    update();
    setInterval(update, 3e4);
  }
  if ((!holiday || holiday.hidden) && (!cd || cd.hidden)) bars.hidden = true;
  else if (holiday && holiday.hidden) bars.setAttribute('aria-label', 'News');
})();
