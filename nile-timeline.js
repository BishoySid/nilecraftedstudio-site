/*!
 * Nile Crafted Studio - gift timeline planner (home page, "See your gift timeline").
 * The visitor types their wedding date and each step of the guide shows its own "order by" dates.
 * They can start an order with that date, or save the dates to their calendar (.ics made in the browser).
 * The weeks come from data-weeks="from,to" on each step in index.html. Nothing is stored or sent.
 */
(function () {
  'use strict';
  var plan = document.getElementById('tlPlan'), input = document.getElementById('tlDate');
  var steps = document.querySelectorAll('.wc-tl li[data-weeks]');
  if (!plan || !input || !steps.length) return;
  var say = document.getElementById('tlSay'), act = document.getElementById('tlAct'), hint = say.textContent;
  var windows = [];

  function pad(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(v) { var p = v.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function back(d, days) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days); }
  function show(d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  function track(name) { try { document.dispatchEvent(new CustomEvent('ncs:track', { detail: { name: name, params: {} } })); } catch (e) {} }

  function clear() {
    windows = [];
    act.hidden = true;
    Array.prototype.forEach.call(steps, function (li) {
      li.classList.remove('tl-late', 'tl-now');
      var w = li.querySelector('.tl-when');
      if (w) w.remove();
    });
  }

  function update() {
    var v = input.value, today = back(new Date(), 0);
    clear();
    if (!v) { say.textContent = hint; return; }
    var day = parse(v);
    if (isNaN(day) || day.getFullYear() > today.getFullYear() + 10) { say.textContent = hint; return; }   // still typing the year
    if (day < today) { say.textContent = 'That date has passed. Choose today or a later date.'; return; }
    var late = 0;
    Array.prototype.forEach.call(steps, function (li) {
      var w = li.getAttribute('data-weeks').split(','), from = back(day, w[0] * 7), to = back(day, w[1] * 7);
      var p = document.createElement('p');
      p.className = 'tl-when';
      if (to < today) { p.textContent = 'Order as soon as you can'; li.classList.add('tl-late'); late++; }
      else {
        p.textContent = (from < to ? show(from) + ' \u2013 ' : 'Around ') + show(to);
        if (from <= today) li.classList.add('tl-now');
        windows.push({ title: li.querySelector('h4').textContent, from: from < today ? today : from, to: to });
      }
      li.querySelector('.eyebrow').insertAdjacentElement('afterend', p);
    });
    say.textContent = late === steps.length ? 'Your day is close. Tell Randa your date and she\u2019ll let you know what\u2019s possible.'
      : late ? 'Some of these are due already. Tell Randa your date and she\u2019ll let you know what\u2019s possible.'
      : 'Here is when to order each piece for ' + show(day) + '.';
    act.hidden = false;
    document.getElementById('tlCal').hidden = !windows.length;
  }

  function icsText(s) { return s.replace(/[\\;,]/g, '\\$&'); }
  function ics() {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var day = function (d) { return iso(d).replace(/-/g, ''); };
    var out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nile Crafted Studio//Gift timeline//EN', 'CALSCALE:GREGORIAN'];
    windows.forEach(function (w, i) {
      out.push('BEGIN:VEVENT', 'UID:' + day(w.to) + '-' + i + '@nilecraftedstudio.com', 'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + day(w.from), 'DTEND;VALUE=DATE:' + day(back(w.to, -1)),
        'SUMMARY:' + icsText('Order: ' + w.title), 'DESCRIPTION:' + icsText('Nile Crafted Studio, (862) 414-0499'),
        'URL:https://www.nilecraftedstudio.com/#wedding-order', 'TRANSP:TRANSPARENT', 'END:VEVENT');
    });
    return out.concat('END:VCALENDAR', '').join('\r\n');
  }

  document.getElementById('tlOrder').addEventListener('click', function () {
    if (window.NileQuote) window.NileQuote.open('Bridal & Bridal Party Gifts', input.value, 'Wedding');
  });
  document.getElementById('tlCal').addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = 'wedding-gift-timeline.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    track('timeline_calendar');
  });
  input.addEventListener('input', update);
  input.addEventListener('change', function () { update(); if (!act.hidden) track('timeline_date'); });
  input.min = iso(new Date());
  plan.hidden = false;
  if (input.value) update();   // some browsers refill the field after Back
})();
