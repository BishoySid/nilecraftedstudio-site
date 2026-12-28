/* Nile Crafted Studio: retires the dated holiday bars on their own (nightly optimizer, Dec 17 2026).
 * Runs right after the bars in index.html (not deferred) so a visitor never sees a stale bar flash.
 * - From Dec 26, 2026 (New York): the "Holiday 2026 orders / order early for holiday delivery" bar is hidden.
 * - Dec 26-30 (added Dec 26): the countdown bar stops saying "Christmas countdown · Open today's door" (no door
 *   is dated those days) and points to the last door instead: "The last door opens Dec 31".
 * - From Dec 31, 2026, the launch: the countdown bar says "We're open! Happy New Year" (the countdown page's own words).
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
  else if (cd && t >= NY('2026-12-31')) {
    var full = cd.querySelector('.cd-full'), short = cd.querySelector('.cd-short');
    if (full) full.textContent = 'We\u2019re open! Happy New Year \u00b7 Revisit our countdown doors';
    if (short) short.textContent = 'We\u2019re open! Happy New Year';
  } else if (cd && t >= NY('2026-12-26')) {
    var f2 = cd.querySelector('.cd-full'), s2 = cd.querySelector('.cd-short');
    if (f2) f2.textContent = 'Our countdown to New Year\u2019s Eve \u00b7 The last door opens Dec 31';
    if (s2) s2.textContent = 'The last door opens Dec 31';
  }
  if ((!holiday || holiday.hidden) && (!cd || cd.hidden)) bars.hidden = true;
  else if (holiday && holiday.hidden) bars.setAttribute('aria-label', 'News');
})();
