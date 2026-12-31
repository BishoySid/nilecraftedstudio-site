/* Runs the small watch in the header on New York time, the studio's own. The large one is on opening.html. */
(function () {
  'use strict';
  var a = document.querySelector('.nile-clock'); if (!a) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), said = '', turns = ['.h', '.m', '.s'].map(function (c) { return a.querySelector(c); });
  var city = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: 'numeric', minute: 'numeric' }), read = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
  function tick() {
    var now = Date.now(), p = {}, s = Math.floor(now / 1e3) % 60;
    city.formatToParts(now).forEach(function (x) { p[x.type] = +x.value; });
    var m = p.minute + s / 60, h = p.hour % 12 + m / 60, text = read.format(now);
    [h * 30, m * 6, calm.matches ? 0 : s * 6].forEach(function (d, i) { turns[i].setAttribute('transform', 'rotate(' + d.toFixed(1) + ' 50 72)'); });
    if (text !== said) { said = text; a.querySelector('b').textContent = text; a.setAttribute('aria-label', 'Studio time: ' + text + ' in New York. See the watch'); }
    setTimeout(tick, 1003 - Date.now() % 1e3);
  }
  tick();
})();
