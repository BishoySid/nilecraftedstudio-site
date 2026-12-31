/* The next gift occasion, all through 2027 (December 31, 2026).
 * - Top of the home page: one line for the occasion coming up. A tap opens the custom order form with it picked.
 *   Starts January 8, when the New Year greeting (nile-season.js) is over. No occasion coming up = no line.
 * - Order lists: Valentine's Day, Easter, Mother's Day, Father's Day and Holiday are offered only while they are ahead.
 *
 * To change a date or the words, edit BAR or OFFER. `from` is the first day shown, `day` the occasion itself
 * (the line goes away that morning). Without `on`, no exact date is named. All dates are New York time.
 * Loads right after the bars in index.html, before the page is drawn, so an old line never flashes.
 */
(function () {
  'use strict';
  var BAR = [
    { from: '2027-01-08', day: '2027-02-14', on: true, name: 'Valentine\u2019s Day', pick: 'Valentine\'s Day', ask: 'Start a gift' },
    { from: '2027-02-14', day: '2027-03-08', name: 'Eid', say: 'Eid is in early March', pick: 'Eid', ask: 'Start a gift' },
    { from: '2027-03-08', day: '2027-03-28', on: true, name: 'Easter', pick: 'Easter', ask: 'Start a gift' },
    { from: '2027-03-28', day: '2027-05-09', on: true, name: 'Mother\u2019s Day', pick: 'Mother\'s Day', ask: 'Start a gift' },
    { from: '2027-05-09', day: '2027-06-01', name: 'Graduation', say: 'Graduation is coming up', pick: 'Graduation', ask: 'Start a gift' },
    { from: '2027-06-01', day: '2027-06-20', on: true, name: 'Father\u2019s Day', pick: 'Father\'s Day', ask: 'Start a gift' },
    { from: '2027-10-15', day: '2027-12-12', name: 'Holiday', say: 'The holidays are coming', pick: 'Holiday', ask: 'Start a gift early' }
  ];
  // first and last day (month-day) each one is offered in the order lists
  var OFFER = {
    'Valentine\'s Day': ['12-26', '02-14'],
    'Easter': ['02-15', '03-28'],
    'Mother\'s Day': ['03-01', '05-09'],
    'Father\'s Day': ['05-01', '06-20'],
    'Holiday': ['09-01', '12-31']
  };

  var today; // YYYY-MM-DD in New York
  try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) {}
  if (!/^\d{4}-\d\d-\d\d$/.test(today)) today = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);
  function ahead(name) {
    var o = OFFER[name], d = today.slice(5);
    return !o || (o[0] > o[1] ? d >= o[0] || d <= o[1] : d >= o[0] && d <= o[1]); // a span may cross New Year
  }

  // the order lists: leave out what has passed, add what is coming after "Anniversary"
  window.NileOccasions = {
    offer: function (list) {
      var out = list.filter(ahead), at = out.indexOf('Anniversary') + 1;
      Object.keys(OFFER).filter(function (n) { return ahead(n) && out.indexOf(n) < 0; }).forEach(function (n, i) { out.splice(at + i, 0, n); });
      return out;
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var sel = document.querySelector('[name=qs-occasion]');
    if (!sel) return;
    var was = sel.value, names = Array.prototype.slice.call(sel.options, 1).map(function (o) { return o.text; });
    while (sel.options.length > 1) sel.remove(1);
    window.NileOccasions.offer(names).forEach(function (n) { sel.add(new Option(n, n)); });
    sel.value = was;
    if (sel.selectedIndex < 0) sel.selectedIndex = 0;
  });

  var bars = document.querySelector('.promo-bars');
  if (!bars || today < BAR[0].from) return;
  var old = bars.querySelector('.countdown-link');
  if (old) old.hidden = true; // the New Year line has had its week
  var next = BAR.filter(function (b) { return today >= b.from && today < b.day; })[0];
  bars.hidden = !next;
  if (!next) return;

  var full, short, ask = next.ask;
  if (next.on) {
    var day = new Date(next.day + 'T12:00:00Z'), left = Math.round((day - new Date(today + 'T12:00:00Z')) / 864e5);
    var word = function (o) { o.timeZone = 'UTC'; return day.toLocaleDateString('en-US', o); };
    if (left < 7) { // no promise this close: ask first
      full = short = next.name + ' is ' + (left === 1 ? 'tomorrow' : 'this ' + word({ weekday: 'long' }));
      ask = 'Ask what\u2019s possible';
    } else {
      full = next.name + ' is ' + word({ weekday: 'long', month: 'long', day: 'numeric' });
      short = next.name + ' is ' + word({ month: 'long', day: 'numeric' });
    }
  } else full = short = next.say;

  var a = document.createElement('a');
  a.className = 'countdown-link';
  a.href = '#date-widget';
  a.setAttribute('data-quote', '');
  a.setAttribute('data-category', 'Gifts & Keepsakes');
  a.setAttribute('data-occasion', next.pick);
  [['cd-full', full], ['cd-short', short]].forEach(function (t) {
    var s = document.createElement('span');
    s.className = t[0];
    s.textContent = t[1];
    a.appendChild(s);
  });
  a.appendChild(document.createTextNode(' \u00b7 ' + ask + ' \u2192'));
  bars.appendChild(a);
  bars.setAttribute('aria-label', 'Coming up');
})();
