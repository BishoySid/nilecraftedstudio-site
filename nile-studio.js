/* nile-studio.js · draws the studio desk (studio.html): visitors, people, messages and replies. Styles: nile-studio.css.
   It gets everything from nile-studio-data.js. Words typed by visitors are only ever set as text, never as HTML. */
(function () {
  'use strict';
  var root = document.getElementById('desk'), TABS = [['visits', 'Visits'], ['people', 'People'], ['messages', 'Messages'], ['replies', 'Replies']];
  var R = window.NILE_REPLIES, who = null, data = null, days = 7, tab = 'visits', draft = { id: 'approve', to: '', vals: {} };

  function el(name, props) {
    var e = document.createElement(name), k;
    for (k in props || {}) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'on') e.addEventListener(name === 'select' ? 'change' : name === 'input' || name === 'textarea' ? 'input' : 'click', props[k]);
      else if (props[k] !== undefined && props[k] !== false) e.setAttribute(k, props[k] === true ? '' : props[k]);
    }
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function put() { root.textContent = ''; for (var i = 0; i < arguments.length; i++) root.appendChild(arguments[i]); }
  function n(x) { return Number(x || 0).toLocaleString('en-US'); }
  function date(ms, time) { return ms ? new Date(ms).toLocaleString('en-US', time ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric', year: 'numeric' }) : ''; }
  function plural(x, one, many) { return n(x) + ' ' + (x === 1 ? one : many); }

  /* ---------- the door ---------- */
  function card(title, say) { return el('main', { class: 'door' }, el('img', { src: 'logo-main-480.webp?v=20261227', alt: 'Nile Crafted Studio', width: 480, height: 137 }), el('h1', { text: title }), say && el('p', { text: say })); }
  function door(signIn, visitor) {
    var msg = el('p', { class: 'msg', role: 'alert' }), c = card('Studio desk', 'For Bishop and Randa. ' + (visitor ? 'You’re signed in as a visitor. Use your Apple Account to come in.' : 'Sign in with your Apple Account to come in.'));
    var b = el('button', { type: 'button', class: 'apple', on: function () {
      b.disabled = true; msg.textContent = '';
      signIn().catch(function (e) {
        b.disabled = false; var code = (e && e.code) || '';
        if (/popup-closed|cancelled/.test(code)) return;
        msg.textContent = /popup-blocked/.test(code) ? 'Your browser blocked Apple’s window. Allow pop-ups for this site, then try again.' : 'Apple didn’t sign you in. Please try again.';
      });
    } }, 'Sign in with Apple');
    c.appendChild(b); c.appendChild(msg); c.appendChild(el('a', { href: './', text: 'Back to the website' })); put(c);
  }
  function stranger(code, leave) {
    var c = card('You’re not on the list yet', 'This page opens only for the studio’s owners. If that’s you, add this code to the owners list in Firebase, then open the page again.');
    c.appendChild(el('code', { text: code }));
    c.appendChild(copyBtn('Copy code', function () { return code; }));
    c.appendChild(el('button', { type: 'button', class: 'plain', on: leave, text: 'Sign out' })); put(c);
  }
  function trouble(again) { var c = card('The desk didn’t open', 'Check your connection, then try again.'); c.appendChild(el('button', { type: 'button', class: 'main', on: again, text: 'Try again' })); put(c); }
  function wait() { put(el('p', { class: 'wait', role: 'status', text: 'Opening…' })); }

  /* ---------- the frame ---------- */
  function open(o) { who = o; refresh(); }
  function refresh() { wait(); who.load().then(function (d) { data = d; draw(); }, function () { trouble(refresh); }); }
  function draw() {
    var hidden = (data.guestbook || []).filter(function (m) { return !m.shown; }).length;
    var nav = el('nav', { 'aria-label': 'Studio desk' }, TABS.map(function (t) {
      return el('button', { type: 'button', 'aria-current': t[0] === tab ? 'page' : undefined, on: function () { go(t[0]); } }, t[1], t[0] === 'messages' && hidden ? el('b', { text: n(hidden), 'aria-label': hidden + ' waiting' }) : null);
    }));
    var main = el('main', { class: 'page', tabindex: '-1' });
    ({ visits: visits, people: people, messages: messages, replies: replies })[tab](main);
    put(el('header', { class: 'bar' }, el('a', { href: './', class: 'logo' }, el('img', { src: 'logo-main-480.webp?v=20261227', alt: 'Nile Crafted Studio, home', width: 480, height: 137 })),
      el('div', { class: 'me' }, who.name ? el('span', { text: 'Hello, ' + who.name }) : null, el('button', { type: 'button', class: 'plain', on: refresh, text: 'Refresh' }), el('button', { type: 'button', class: 'plain', on: who.leave, text: 'Sign out' }))), nav, main);
  }
  function go(t) { tab = t; draw(); window.scrollTo(0, 0); root.querySelector('main').focus({ preventScroll: true }); }
  function section(title, say) { return el('section', {}, el('h2', { text: title }), say ? el('p', { class: 'say', text: say }) : null); }
  function failed(k) { return data.failed.indexOf(k) >= 0; }
  function gone(s) { s.appendChild(el('p', { class: 'none', text: 'This part didn’t load. Tap Refresh to try again.' })); return s; }

  /* ---------- visits (Google Analytics, copied into the database by .github/studio-stats.mjs) ---------- */
  var PAGES = { '/': 'Home', '/index.html': 'Home', '/portfolio.html': 'Portfolio', '/storybook.html': 'Wedding storybook', '/privacy.html': 'Privacy note', '/terms.html': 'Copyright & terms', '/countdown.html': 'Countdown', '/opening.html': 'Opening page' };
  var DEVICES = { mobile: 'Phone', desktop: 'Computer', tablet: 'Tablet', 'smart tv': 'TV' };
  var DID = { order_form_open: 'Opened the order form', order_request: 'Finished an order form', order_form_leave: 'Left the order form early', apparel_open: 'Opened the shirt designer', contact_click: 'Tapped call, text, email or Instagram', storybook_open: 'Opened the storybook', shop_gift_open: 'Opened the gift box', timeline_date: 'Planned a wedding date', timeline_calendar: 'Saved wedding dates to a calendar', faq_open: 'Read a question in the FAQ', wedding_carriage_open: 'Opened the wedding carriage' };
  function source(s) {
    if (s === '(direct)') return 'Direct (typed or from a text)';
    if (/instagram|^ig$/.test(s)) return 'Instagram'; if (/facebook|^fb$/.test(s)) return 'Facebook';
    if (/google/.test(s)) return 'Google'; if (/bing/.test(s)) return 'Bing';
    return /^\(|^$/.test(s) ? 'Unknown' : s;
  }
  function place(s) { var p = s.split('|').filter(function (x) { return x && x !== '(not set)'; }); return p.join(', ') || 'Unknown'; }
  function rows(list, name) { // the same friendly name can come from several raw ones
    var sum = {}; (list || []).forEach(function (r) { var k = name(r[0]); if (k) sum[k] = (sum[k] || 0) + r[1]; });
    return Object.keys(sum).map(function (k) { return [k, sum[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  function bars(title, list, unit) {
    var s = section(title), top = list.length ? list[0][1] : 0;
    if (!list.length) { s.appendChild(el('p', { class: 'none', text: 'Nothing yet.' })); return s; }
    s.appendChild(el('ul', { class: 'bars', 'aria-label': title + ', ' + unit }, list.slice(0, 8).map(function (r) {
      var fill = el('i', { 'aria-hidden': 'true' }); fill.style.width = Math.max(1, r[1] / top * 100) + '%';
      return el('li', {}, el('span', { text: r[0] }), el('b', { text: n(r[1]) }), fill);
    })));
    return s;
  }
  function tile(label, now, before) {
    var diff = before ? Math.round((now - before) / before * 100) : null;
    return el('li', {}, el('span', { text: label }), el('b', { text: n(now) }), el('small', { text: diff === null ? '\u00a0' : (diff > 0 ? 'Up ' + diff + '%' : diff < 0 ? 'Down ' + -diff + '%' : 'Same') + ' from the ' + days + ' days before' }));
  }
  function dayName(s, long) { return new Date(s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6) + 'T12:00:00').toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric' } : { month: 'short', day: 'numeric' }); }
  function daily(list) {
    var s = section('Visitors each day'), top = Math.max.apply(null, list.map(function (d) { return d[1]; }).concat(1)), tip = el('p', { class: 'tip', role: 'status' });
    function rest() { var best = list.reduce(function (a, b) { return b[1] > a[1] ? b : a; }); tip.textContent = best[1] ? 'Busiest: ' + dayName(best[0], true) + ', ' + plural(best[1], 'visitor', 'visitors') : 'No visitors in these days yet.'; }
    var plot = el('div', { class: 'plot', 'aria-hidden': 'true' }, list.map(function (d) {
      var i = el('i'), c = el('div', {}, i); i.style.height = d[1] / top * 100 + '%';
      c.addEventListener('pointerenter', function () { tip.textContent = dayName(d[0], true) + ': ' + plural(d[1], 'visitor', 'visitors'); });
      return c;
    }));
    plot.addEventListener('pointerleave', rest); rest();
    s.appendChild(tip); s.appendChild(el('div', { class: 'chart' }, el('span', { class: 'top', text: n(top), 'aria-hidden': 'true' }), plot));
    s.appendChild(el('p', { class: 'ends', 'aria-hidden': 'true' }, el('span', { text: dayName(list[0][0]) }), el('span', { text: dayName(list[list.length - 1][0]) })));
    s.appendChild(el('details', {}, el('summary', { text: 'Show as a table' }), el('table', {}, el('tbody', {}, list.slice().reverse().map(function (d) { return el('tr', {}, el('th', { scope: 'row', text: dayName(d[0], true) }), el('td', { text: n(d[1]) })); })))));
    return s;
  }
  function visits(m) {
    var st = data.stats, r = st && st.ranges[days];
    m.appendChild(el('div', { class: 'head' }, el('h1', { text: 'Visits' }), el('div', { class: 'pick', role: 'group', 'aria-label': 'Time range' }, [7, 28, 90].map(function (d) {
      return el('button', { type: 'button', 'aria-pressed': String(d === days), on: function () { days = d; draw(); root.querySelector('.pick [aria-pressed=true]').focus(); }, text: d + ' days' });
    }))));
    if (failed('stats')) { gone(m); return; }
    if (!r) { m.appendChild(el('p', { class: 'none', text: 'The first numbers from Google Analytics haven’t arrived yet.' })); return; }
    var old = Date.now() - st.at > 26 * 36e5;
    m.appendChild(el('p', { class: 'say' + (old ? ' old' : ''), text: (old ? 'These numbers have stopped updating. Last update: ' : 'Updated ') + date(st.at, true) + '. Google can take a day to finish counting. Visits from your own browsers are left out.' }));
    var done = (r.events.filter(function (e) { return e[0] === 'order_request'; })[0] || [0, 0])[1];
    m.appendChild(el('ul', { class: 'tiles' }, tile('Visitors', r.now[0], r.before[0]), tile('Visits', r.now[1], r.before[1]), tile('Pages viewed', r.now[2], r.before[2]), tile('Order forms finished', done, r.before[3])));
    m.appendChild(daily(st.daily.slice(-days)));
    m.appendChild(el('div', { class: 'two' },
      bars('Where they came from', rows(r.sources, source), 'visits'), bars('What they looked at', rows(r.pages, function (p) { return PAGES[p] || p; }), 'views'),
      bars('Their city or area', rows(r.places, place), 'visitors'), bars('What they used', rows(r.devices, function (d) { return DEVICES[d] || d; }), 'visitors')));
    m.appendChild(bars('What they did', rows(r.events, function (e) { return DID[e]; }), 'times'));
    m.appendChild(el('p', { class: 'say', text: 'Google counts people without names. Anyone who signed in is under People. A finished order form still has to be sent from the customer’s own email or messages, so trust your inbox for real orders.' }));
  }

  /* ---------- people ---------- */
  function people(m) {
    m.appendChild(el('h1', { text: 'People' }));
    m.appendChild(el('p', { class: 'say', text: 'Everyone who signed in on the website with Apple or Google, newest first. Most visitors never sign in, so they aren’t here.' }));
    if (failed('visitors')) { gone(m); return; }
    if (!data.visitors.length) { m.appendChild(el('p', { class: 'none', text: 'Nobody has signed in yet.' })); return; }
    m.appendChild(el('ul', { class: 'cards' }, data.visitors.map(function (v) {
      var relay = /@privaterelay\.appleid\.com$/.test(v.email || '');
      return el('li', {}, el('h3', { text: v.name || 'No name shared' }), el('p', { text: relay ? 'Private Apple email' : v.email || 'No email shared' }),
        el('small', { text: plural(v.visits, 'visit', 'visits') + ' · last ' + date(v.lastSeen, true) + ' · first ' + date(v.firstSeen) + (v.provider ? ' · ' + v.provider : '') }),
        v.email ? el('button', { type: 'button', class: 'plain', on: function () { reply(v.email, v.name); }, text: 'Write to them' }) : null);
    })));
  }

  /* ---------- messages ---------- */
  function stars(x) { return x ? x + ' of 5 lotuses' : 'No rating'; }
  function reply(to, name) { draft.to = to; draft.vals.name = (name || '').split(' ')[0]; draft.id = 'hello'; draft.text = null; go('replies'); }
  function messages(m) {
    m.appendChild(el('h1', { text: 'Messages' }));
    var g = section('Guest book', 'Nobody sees a message on the website until you show it.');
    if (failed('guestbook')) gone(g);
    else if (!data.guestbook.length) g.appendChild(el('p', { class: 'none', text: 'No messages yet.' }));
    else g.appendChild(el('ul', { class: 'cards' }, data.guestbook.slice().sort(function (a, b) { return a.shown - b.shown || b.at - a.at; }).map(function (x) {
      var msg = el('p', { class: 'msg', role: 'alert' }), b = el('button', { type: 'button', class: x.shown ? 'plain' : 'main', text: x.shown ? 'Hide from the website' : 'Show on the website', on: function () {
        b.disabled = true; msg.textContent = '';
        who.show(x.id, !x.shown).then(function () { x.shown = !x.shown; draw(); }, function () { b.disabled = false; msg.textContent = 'That didn’t save. Please try again.'; });
      } });
      return el('li', {}, el('p', { class: 'words', text: x.message }), el('h3', { text: x.name }), el('small', { text: date(x.at, true) + (x.shown ? ' · showing on the website' : ' · waiting for you') }), b, msg);
    })));
    m.appendChild(g);
    var s = section('Suggestions', 'Only you two can read these.'), all = (data.suggestions || []).map(function (x) { return { stars: x.stars, text: x.text, at: x.at, from: x.contact, name: '' }; })
      .concat((data.feedback || []).map(function (x) { return { stars: x.stars, text: x.text, at: x.at, from: x.email, name: x.name }; })).sort(function (a, b) { return b.at - a.at; });
    if (failed('suggestions') || failed('feedback')) gone(s);
    if (!all.length) { if (!failed('suggestions')) s.appendChild(el('p', { class: 'none', text: 'No suggestions yet.' })); }
    else s.appendChild(el('ul', { class: 'cards' }, all.map(function (x) {
      return el('li', {}, el('p', { class: 'words', text: x.text || 'No words, only a rating.' }), el('small', { text: [stars(x.stars), x.name, x.from, date(x.at, true)].filter(Boolean).join(' · ') }),
        x.from ? el('button', { type: 'button', class: 'plain', on: function () { reply(x.from, x.name); }, text: 'Write back' }) : null);
    })));
    m.appendChild(s);
  }

  /* ---------- replies ---------- */
  function copyBtn(label, get) {
    var b = el('button', { type: 'button', class: 'main', text: label, on: function () {
      function said(t) { b.textContent = t; setTimeout(function () { b.textContent = label; }, 1800); }
      try { navigator.clipboard.writeText(get()).then(function () { said('Copied'); }, function () { said('Couldn’t copy'); }); } catch (e) { said('Couldn’t copy'); }
    } });
    return b;
  }
  function fill(t) { return t.replace(/\{(\w+)\}/g, function (_, k) { return k === 'me' ? who.name || 'Nile Crafted Studio' : (draft.vals[k] || '').trim() || '[' + R.fields[k].toLowerCase() + ']'; }); }
  function replies(m) {
    var t = R.list.filter(function (x) { return x.id === draft.id; })[0];
    m.appendChild(el('h1', { text: 'Replies' }));
    m.appendChild(el('p', { class: 'say', text: 'Pick a reply, fill in the blanks and send it from your own email or phone. Nothing goes out until you press send there.' }));
    var use = el('p', { class: 'say', text: t.use }), subject = el('input', { type: 'text', id: 'rSub' }), body = el('textarea', { id: 'rBody', rows: 16 }), left = el('p', { class: 'msg', role: 'status' });
    var mail = el('a', { class: 'btn' }, 'Email'), gmail = el('a', { class: 'btn', target: '_blank', rel: 'noopener noreferrer' }, 'Gmail'), sms = el('a', { class: 'btn' }, 'Text');
    function links() {
      var to = draft.to.trim(), mailTo = /@/.test(to) ? encodeURIComponent(to).replace('%40', '@') : '', tel = /@/.test(to) ? '' : to.replace(/[^\d+]/g, ''), s = encodeURIComponent(subject.value), b = encodeURIComponent(body.value);
      mail.href = 'mailto:' + mailTo + '?subject=' + s + '&body=' + encodeURIComponent(body.value.replace(/\n/g, '\r\n'));
      gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + mailTo + '&su=' + s + '&body=' + b;
      sms.href = 'sms:' + tel + '?&body=' + b;
      var miss = (subject.value + body.value).match(/\[[^\]\n]+\]/g);
      left.textContent = miss ? 'Still to fill in: ' + miss.filter(function (x, i) { return miss.indexOf(x) === i; }).join(' ') : '';
    }
    function write() { subject.value = fill(t.subject); body.value = fill(t.text); draft.text = null; links(); }
    function field(id, label, input) { input.id = id; return el('label', { for: id }, label, input); }
    var pick = el('select', { on: function () { draft.id = pick.value; draft.text = null; draw(); document.getElementById('rPick').focus(); } }, R.list.map(function (x) { return el('option', { value: x.id, selected: x.id === draft.id, text: x.title }); }));
    var needs = Object.keys(R.fields).filter(function (k) { return (t.subject + t.text).indexOf('{' + k + '}') >= 0; });
    var to = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', on: function () { draft.to = to.value; links(); } }); to.value = draft.to;
    m.appendChild(el('div', { class: 'reply' }, el('div', { class: 'form' }, field('rPick', 'Reply', pick), use, field('rTo', 'Customer’s email or phone', to),
      needs.map(function (k) { var i = el('input', { type: 'text', autocomplete: 'off', on: function () { draft.vals[k] = i.value; write(); } }); i.value = draft.vals[k] || ''; return field('r-' + k, R.fields[k], i); }),
      el('button', { type: 'button', class: 'plain', on: function () { draft.to = ''; draft.vals = {}; draft.text = null; draw(); }, text: 'Clear for the next customer' })),
      el('div', { class: 'form' }, field('rSub', 'Subject', subject), field('rBody', 'Message', body), left, el('div', { class: 'send' }, copyBtn('Copy message', function () { return body.value; }), mail, gmail, sms))));
    // words changed by hand are kept until a blank on the left changes
    var kept = draft.text, had = draft.kept; write();
    if (kept && had && had.id === t.id) { draft.text = kept; subject.value = had.subject; body.value = kept; links(); }
    [subject, body].forEach(function (i) { i.addEventListener('input', function () { draft.text = body.value; draft.kept = { id: t.id, subject: subject.value }; links(); }); });
  }

  window.NileStudio = { door: door, stranger: stranger, trouble: trouble, wait: wait, open: open };
})();
