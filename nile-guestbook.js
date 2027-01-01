/* nile-guestbook.js · the guest book (Dec 31 2026). Styles: nile-guestbook.css.
   Like the book at a wedding: guests write a few words and sign. It opens from any [data-guestbook] button and from #guestbook links.
   A message goes to Firestore (guestbook/ID) with shown: false and can't be read by anyone on the website.
   To show it in the book, change shown to true in the Firebase console; to take it down again, change it back.
   No sign-in is needed. If the book can't be reached, the message can go by email or text instead. */
(function () {
  'use strict';
  var cfg = window.NILE_FIREBASE || {}, MAIL = 'nilecraftedstudio@gmail.com', TEL = '+18624140499', MINE = 'ncs-guestbook';
  var MAX = 280, PER = 3, dlg = null, notes = [], page = 0, back = null;
  var RM = matchMedia('(prefers-reduced-motion: reduce)');
  var LOTUS = '<svg viewBox="-24 -26 48 32" aria-hidden="true"><path d="M0 2C-6-8-5-18 0-25 5-18 6-8 0 2zM0 2C-10-2-16-10-16-18-8-16-3-10 0 2zM0 2C10-2 16-10 16-18 8-16 3-10 0 2zM0 2C-12 2-19-3-22-9-13-10-5-5 0 2zM0 2C12 2 19-3 22-9 13-10 5-5 0 2z"/></svg>';
  function $(s) { return dlg.querySelector(s); }
  function tag(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t !== undefined) e.textContent = t; return e; }
  function day(d) { return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
  function mine() { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch (e) { return []; } }
  function keep(m) { try { localStorage.setItem(MINE, JSON.stringify([m].concat(mine()).slice(0, 5))); } catch (e) {} }

  /* ---------- the store ---------- */
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && cfg.testDb;
  var live = local || /(^|\.)nilecraftedstudio\.com$/.test(location.hostname);
  var root = 'projects/' + cfg.projectId + '/databases/(default)/documents';
  function api(what, body) {
    if (cfg.demoNotes) return Promise.resolve([]); // the private preview: nothing is sent
    if (!live || !cfg.projectId) return Promise.reject(new Error('off'));
    return token().then(function (t) { return call(what, body, t); });
  }
  function token() { return cfg.checkKey && !local ? import('/nile-fire.js?v=20261231').then(function (m) { return m.token(); }).catch(function () { return ''; }) : Promise.resolve(''); }
  function call(what, body, pass) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000), h = { 'Content-Type': 'application/json' };
    if (pass) h['X-Firebase-AppCheck'] = pass;
    return fetch((local ? 'http://127.0.0.1:' + cfg.testDb : 'https://firestore.googleapis.com') + '/v1/' + root + what, { method: 'POST', headers: h, body: JSON.stringify(body), signal: c.signal })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function save(id, m) { return send('guestbook/' + id, { name: { stringValue: m.name }, message: { stringValue: m.text }, shown: { booleanValue: false } }); }
  function send(path, fields) {
    return api(':commit', { writes: [{ update: { name: root + '/' + path, fields: fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] });
  }
  function load() { // only messages the studio has chosen to show; ids start with a falling number, so the newest come first
    if (cfg.demoNotes) return Promise.resolve(cfg.demoNotes);
    return api(':runQuery', { structuredQuery: { from: [{ collectionId: 'guestbook' }], where: { fieldFilter: { field: { fieldPath: 'shown' }, op: 'EQUAL', value: { booleanValue: true } } }, orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], limit: 60 } }).then(function (rows) {
      return rows.filter(function (r) { return r.document; }).map(function (r) { var f = r.document.fields; return { id: r.document.name.split('/').pop(), name: f.name.stringValue, text: f.message.stringValue, at: f.at.timestampValue }; });
    });
  }
  function newId() { var r = new Uint32Array(2); crypto.getRandomValues(r); return (9999999999999 - Date.now()) + '-' + r[0].toString(36) + r[1].toString(36); }

  /* ---------- the left page ---------- */
  function read(turned) {
    var box = $('.gb-notes'), all = notes, last = Math.max(0, Math.ceil(all.length / PER) - 1);
    page = Math.max(0, Math.min(page, last)); box.textContent = '';
    if (!all.length) { box.appendChild(tag('p', 'gb-none', 'The first page is waiting for your words.')); return; }
    var ul = tag('ul', 'gb-list' + (turned ? ' turn' : ''));
    all.slice(page * PER, page * PER + PER).forEach(function (m) {
      var li = tag('li'); li.appendChild(tag('p', 'gb-t', m.text)); li.appendChild(tag('p', 'gb-n', m.name));
      li.appendChild(tag('p', 'gb-d', day(m.at) + (m.wait ? ' · only you can see this for now' : ''))); ul.appendChild(li);
    });
    box.appendChild(ul);
    if (!last) return;
    var nav = tag('div', 'gb-turn'), a = tag('button', '', '‹'), b = tag('button', '', '›');
    a.type = b.type = 'button'; a.setAttribute('aria-label', 'Newer messages'); b.setAttribute('aria-label', 'Older messages'); a.disabled = !page; b.disabled = page === last;
    a.onclick = function () { page--; read(true); (dlg.querySelector('.gb-turn button:not(:disabled)') || b).focus(); };
    b.onclick = function () { page++; read(true); (dlg.querySelector('.gb-turn button:last-child:not(:disabled)') || dlg.querySelector('.gb-turn button')).focus(); };
    nav.appendChild(a); nav.appendChild(tag('span', '', 'Page ' + (page + 1) + ' of ' + (last + 1))); nav.appendChild(b); box.appendChild(nav);
  }
  function refresh() {
    load().catch(function () { return []; }).then(function (list) {
      var have = {}; list.forEach(function (m) { have[m.id] = 1; });
      notes = mine().filter(function (m) { return !have[m.id]; }).map(function (m) { m.wait = true; return m; }).concat(list); read();
    });
  }

  /* ---------- the right page ---------- */
  function write() {
    $('.gb-write').innerHTML = '<p class="gb-eye">With love and good wishes</p><h3 tabindex="-1">Leave us a few words</h3>' +
      '<form class="gb-f" novalidate><label style="flex:1;display:flex;flex-direction:column">Your message<textarea name="text" maxlength="' + MAX + '" required placeholder="A wish, a memory, a hello…"></textarea></label>' +
      '<label>Your name<input name="who" maxlength="60" autocomplete="name" autocapitalize="words" required></label>' +
      '<label class="gb-hp" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label>' +
      '<p class="gb-msg" role="alert"></p><button class="gb-go" type="submit">Sign the book</button>' +
      '<p class="gb-fine">The studio reads each message first, and may then show it here with the name you sign. <a href="privacy.html" style="color:#7f6323">Privacy</a>. Checked for spam by reCAPTCHA: Google’s <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" style="color:#7f6323">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener" style="color:#7f6323">Terms</a> apply.</p>' +
      '<button type="button" class="gb-alt gb-swap" data-gb="read">Read what others wrote</button></form>';
    $('.gb-f').addEventListener('submit', sign);
  }
  function sign(e) {
    e.preventDefault();
    var f = e.target, m = { text: f.elements.text.value.replace(/\s+/g, ' ').trim(), name: f.elements.who.value.replace(/\s+/g, ' ').trim(), at: Date.now() }, msg = $('.gb-msg'), b = $('.gb-go');
    var miss = !m.text ? 'text' : !m.name ? 'who' : '';
    if (miss) { msg.textContent = miss === 'text' ? 'Write a few words first.' : 'Sign your name, so we know who to thank.'; f.elements[miss].focus(); return; }
    if (f.elements.site.value) { signed(m); return; } // a robot filled the hidden box: nothing is sent
    b.disabled = true; b.textContent = 'Signing…'; msg.textContent = ''; m.id = f.dataset.id || (f.dataset.id = newId());
    save(m.id, m).then(function () { keep(m); signed(m); refresh(); }, function () {
      b.disabled = false; b.textContent = 'Try again';
      msg.textContent = 'The book didn’t open for us just now. Your words are still here. You can try again or send them another way.';
      if (!$('.gb-two')) {
        var two = tag('div', 'gb-two'); [['email', 'Send by email'], ['text', 'Send by text']].forEach(function (w) {
          var x = tag('button', 'gb-alt', w[1]); x.type = 'button';
          x.onclick = function () { var body = encodeURIComponent('For the guest book:\n\n' + f.elements.text.value.trim() + '\n\n' + f.elements.who.value.trim()); location.href = w[0] === 'email' ? 'mailto:' + MAIL + '?subject=' + encodeURIComponent('For your guest book') + '&body=' + body : 'sms:' + TEL + '?&body=' + body; };
          two.appendChild(x);
        });
        b.after(two);
      }
    });
  }
  function signed(m) {
    var w = $('.gb-write'), box = tag('div', 'gb-done'), t = tag('p', 'gb-t'), words = m.text.split(' '), step = Math.min(0.13, 3.2 / words.length), end = RM.matches ? 0 : 0.3 + words.length * step;
    words.forEach(function (x, i) { var s = tag('span', '', x); s.style.animationDelay = (0.3 + i * step).toFixed(2) + 's'; t.appendChild(s); t.appendChild(document.createTextNode(' ')); });
    var n = tag('p', 'gb-n', m.name), d = tag('p', 'gb-d', day(m.at)), seal = tag('div', 'gb-seal'), after = tag('div', 'gb-after');
    n.style.animationDelay = end + 0.2 + 's'; seal.innerHTML = LOTUS; seal.style.animationDelay = end + 1.7 + 's'; after.style.animationDelay = end + 2.2 + 's';
    var h = tag('h3', '', 'Thank you'); h.tabIndex = -1;
    after.appendChild(h); after.appendChild(tag('p', '', 'Your words are with the studio. Once they’ve been read, they may join the book for everyone.'));
    var again = tag('button', 'gb-alt', 'Read the book'); again.type = 'button'; again.setAttribute('data-gb', 'read'); again.classList.add('gb-swap'); after.appendChild(again);
    [t, n, d, seal, after].forEach(function (x) { box.appendChild(x); });
    w.textContent = ''; w.appendChild(box); h.focus({ preventScroll: true });
  }

  /* ---------- the book ---------- */
  function turnTo(p) {
    dlg.dataset.page = p; var pg = $(p === 'read' ? '.gb-l' : '.gb-r'); pg.classList.remove('flip'); void pg.offsetWidth; pg.classList.add('flip'); dlg.scrollTop = 0;
    if (p === 'write' && $('.gb-done')) write();
    (p === 'read' ? $('.gb-l h2') : $('.gb-write h3')).focus({ preventScroll: true });
  }
  function open() {
    if (dlg && dlg.open) return;
    back = document.activeElement;
    if (!dlg) {
      dlg = tag('dialog', 'gb'); dlg.setAttribute('aria-labelledby', 'gbT');
      dlg.innerHTML = '<button type="button" class="gb-x" aria-label="Close the guest book" data-gb="close">×</button><div class="gb-room"><div class="gb-book">' +
        '<section class="gb-pg gb-l"><div class="gb-cov" aria-hidden="true">' + LOTUS + '<b>Guest Book</b><span>Nile Crafted Studio</span></div>' +
        '<p class="gb-eye">Nile Crafted Studio</p><h2 id="gbT" tabindex="-1">Our Guest Book</h2><div class="gb-notes" style="flex:1;display:flex;flex-direction:column" aria-live="polite"></div><button type="button" class="gb-alt gb-swap" data-gb="write">Write your own</button></section>' +
        '<section class="gb-pg gb-r"><div class="gb-write" style="flex:1;display:flex;flex-direction:column"></div></section></div></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-gb]'), w = b && b.getAttribute('data-gb');
        if (w === 'close' || e.target.classList.contains('gb-room')) { if (w === 'close' || !draft()) dlg.close(); } else if (w) turnTo(w);
      });
      dlg.addEventListener('close', function () { document.documentElement.style.overflow = ''; if (location.hash === '#guestbook') history.replaceState(null, '', location.pathname + location.search); if (back && back.focus) back.focus({ preventScroll: true }); });
    }
    if (!$('.gb-f')) write();
    dlg.dataset.page = 'write'; page = 0; read(); refresh();
    dlg.classList.add('opening'); setTimeout(function () { dlg.classList.remove('opening'); }, 2300);
    document.documentElement.style.overflow = 'hidden'; dlg.showModal(); (matchMedia('(max-width:819px)').matches ? $('.gb-write h3') || $('.gb-x') : $('#gbT')).focus({ preventScroll: true });
  }
  function draft() { var f = $('.gb-f'); return f && f.elements.text.value.trim(); }

  window.NileGuestbook = { open: open, suggest: function (id, f) { // private: the website can never read these back
    return send('suggestions/' + id, { stars: { integerValue: String(f.stars) }, text: { stringValue: f.text }, contact: { stringValue: f.contact } });
  }, id: newId };
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-guestbook]'); if (t) { e.preventDefault(); open(); } });
  function hash() { if (location.hash === '#guestbook' && !window.NileDoorShut) open(); }
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'complete') hash(); else window.addEventListener('load', hash);
})();
