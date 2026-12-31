/* nile-welcome.js · the soft opening on the home page (Dec 30 2026). Styles: nile-welcome.css.
   1. A one-time invitation to sign the guest book with Apple or Google. It can always be skipped.
   2. A slim band above the footer to share feedback, saved for signed-in guests and sent by email or text for everyone else.
   3. The opening moment for the studio's own host: recognized by sign-in (a private list in Firestore) or by a private link.
   Settings: nile-firebase-config.js. Firebase loads only when it is needed. Everything here retires on the "until" date. */
(function () {
  'use strict';
  var cfg = window.NILE_FIREBASE || {}, op = window.NILE_OPENING || {};
  var configured = !!(cfg.apiKey && !/^PASTE/.test(cfg.apiKey) && cfg.appId && !/^PASTE/.test(cfg.appId));
  var now = Date.now(), open = now < Date.parse(op.until || 0), hostTime = now >= Date.parse(op.from || 0);
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = 'ncs-guest', DONE = 'ncs-opened', MAIL = 'nilecraftedstudio@gmail.com', TEL = '+18624140499';
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function first(u) { return ((u && u.displayName) || '').trim().split(/\s+/)[0] || ''; }
  var APPLE = '<svg viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.06 10.62c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.65.8-3.33.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.11 8.79.73 1.06 1.6 2.25 2.75 2.21 1.1-.04 1.52-.71 2.86-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.36-3.55zM11.88 4.16c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.59-2.57 1.32-.56.65-1.06 1.69-.93 2.69.98.08 1.98-.5 2.59-1.23z"/></svg>';
  var GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  window.NileMarks = { apple: APPLE, google: GOOGLE }; // nile-members.js draws the same buttons
  var LOTUS = '<svg viewBox="-24 -26 48 32" aria-hidden="true"><path d="M0 2C-6-8-5-18 0-25 5-18 6-8 0 2zM0 2C-10-2-16-10-16-18-8-16-3-10 0 2zM0 2C10-2 16-10 16-18 8-16 3-10 0 2zM0 2C-12 2-19-3-22-9-13-10-5-5 0 2zM0 2C12 2 19-3 22-9 13-10 5-5 0 2z"/></svg>';

  /* ---------- Firebase, on demand ---------- */
  var user = null, loading = null;
  function auth() {
    if (!configured) return Promise.reject(new Error('off'));
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var ok = function () { try { NileAuth.init(cfg); res(NileAuth.ready().then(function (u) { user = u; return u; })); } catch (e) { rej(e); } };
      if (window.NileAuth) { ok(); return; }
      window.addEventListener('nile-auth-ready', ok, { once: true });
      var s = document.createElement('script'); s.type = 'module'; s.src = 'nile-auth.js?v=20261231m'; s.onerror = function () { rej(new Error('load')); };
      document.head.appendChild(s);
      setTimeout(function () { rej(new Error('slow')); }, 12000);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  /* ---------- the opening moment ---------- */
  /* The cut opens the door for everyone: one public note in Firestore (site/door) that visitors' pages read. The rules accept it
     once, only from the private link or a signed-in host, and only from op.door on. On any other address, or earlier, a cut is
     a rehearsal and nothing is sent. The moment itself never waits for this. */
  function signal(key, u) {
    var pid = cfg.projectId, test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && cfg.testDb;
    if (!pid || !op.door || Date.now() < Date.parse(op.door) || !(test || /(^|\.)nilecraftedstudio\.com$/.test(location.hostname))) return;
    if (key) set('ncs-cut', key); // kept in this browser until the door has heard it
    var root = 'projects/' + pid + '/databases/(default)/documents', w = [];
    if (key) w.push({ update: { name: root + '/cuts/door', fields: { key: { stringValue: key } } }, currentDocument: { exists: false } });
    w.push({ update: { name: root + '/site/door', fields: { open: { booleanValue: true } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } });
    var url = (test ? 'http://127.0.0.1:' + cfg.testDb : 'https://firestore.googleapis.com') + '/v1/' + root + ':commit', n = 0;
    var send = function (token) {
      var h = { 'Content-Type': 'application/json' }; if (token) h.Authorization = 'Bearer ' + token;
      fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ writes: w }), keepalive: true }).then(function (r) { if (r.ok || r.status === 409) { set('ncs-cut', ''); return; } throw r.status; }).catch(function () { if (++n < 6) setTimeout(function () { send(token); }, 1500 * n * n); });
    };
    if (!key && u && u.getIdToken) u.getIdToken().then(send, function () {}); else send();
  }
  function ceremony(key, u) {
    if (window.NileDoor && NileDoor.open) { try { NileDoor.open(); } catch (e) {} } // the closed door, if there is one, steps aside
    if (!document.querySelector('link[href^="nile-ribbon.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'nile-ribbon.css?v=20261230b'; document.head.appendChild(l); }
    var start = function () { window.NileRibbon.start({ done: function () { set(DONE, '1'); try { signal(key, u); } catch (e) {} } }); };
    if (window.NileRibbon) { start(); return; }
    var s = document.createElement('script'); s.src = 'nile-ribbon.js?v=20261230b'; s.onload = start; document.head.appendChild(s);
  }
  function hostCheck(u) {
    if (!u || !hostTime || get(DONE)) return Promise.resolve(false);
    return NileAuth.isHost(u).then(function (yes) { if (yes) { close(); setTimeout(function () { ceremony('', u); }, 350); } return yes; });
  }
  function link() { // a private link: only its fingerprint is in the settings
    var m = /^#open-([a-z0-9]{6,40})$/.exec(location.hash);
    if (!m || !op.key || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    history.replaceState(null, '', location.pathname + location.search);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1])).then(function (b) {
      var hex = Array.prototype.map.call(new Uint8Array(b), function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
      if (hex !== op.key) return false;
      ceremony(m[1]); return true;
    });
  }

  /* ---------- dialogs ---------- */
  var dlg = null;
  function close() { if (dlg && dlg.open) dlg.close(); }
  function show(html, label) {
    if (!dlg) {
      dlg = el('<dialog class="nw"></dialog>'); document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-x]')) close(); });
    }
    dlg.setAttribute('aria-labelledby', label);
    dlg.innerHTML = '<div class="nw-in"><button type="button" class="nw-x" data-x aria-label="Close">&times;</button>' + html + '</div>';
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    var h = dlg.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
    dlg.scrollTop = 0;
  }
  function say(t) { var m = dlg.querySelector('.nw-msg'); if (m) m.textContent = t; }
  var WHY = {
    'auth/popup-closed-by-user': 'The sign-in window closed before it finished. Try again whenever you’re ready.',
    'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
    'auth/account-exists-with-different-credential': 'That email already signed in with the other button. Please use that one.',
    'auth/operation-not-allowed': 'That one isn’t switched on yet. Please try the other button, or just look around.'
  };
  WHY['auth/cancelled-popup-request'] = WHY['auth/popup-closed-by-user'];

  function invite() {
    show('<span class="nw-mark">' + LOTUS + '</span><p class="nw-eye">Our soft opening</p><h2 id="nwT">Welcome. You’re one of our first guests.</h2>' +
      '<p class="nw-lede">Sign the guest book so Randa knows who stopped by, and tell us what you think while we’re putting on the finishing touches.</p>' +
      (op.apple === false ? '' : '<button type="button" class="nw-s nw-a" data-in="apple">' + APPLE + 'Continue with Apple</button>') +
      '<button type="button" class="nw-s nw-g" data-in="google">' + GOOGLE + 'Continue with Google</button>' +
      '<p class="nw-msg" role="status"></p><button type="button" class="nw-skip" data-x>Skip and look around</button>' +
      '<p class="nw-fine">We keep your name, email and visit dates. We never see your password. <a href="privacy.html">Privacy note</a></p>', 'nwT');
    set(K, 'later');   // asked once; signing in changes this to "in"
    auth().catch(function () { if (dlg.open) say('Sign-in couldn’t load. You can skip it and look around.'); });
  }
  function thanks() {
    var n = first(user);
    show('<span class="nw-mark">' + LOTUS + '</span><p class="nw-eye">Guest book signed</p><h2 id="nwT"></h2><p class="nw-lede">We’re so glad you came. Look around, open the storybook, and if anything delights or confuses you, tell us.</p>' +
      '<button type="button" class="nw-go" data-x>Look around</button><button type="button" class="nw-skip" data-fb>Share your thoughts now</button>', 'nwT');
    dlg.querySelector('h2').textContent = n ? 'Thank you, ' + n + '.' : 'Thank you.';
  }
  function feedback() {
    var saved = !!user;
    show('<p class="nw-eye">Soft opening</p><h2 id="nwT">How was your visit?</h2>' +
      '<form class="nw-f" novalidate><fieldset><legend>Tap a lotus, from one to five</legend><div class="nw-stars">' +
      [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" name="stars" id="nw' + n + '" value="' + n + '"><label for="nw' + n + '" title="' + n + ' of 5">' + LOTUS + '<span>' + n + ' of 5</span></label>'; }).join('') + '</div></fieldset>' +
      '<label class="nw-l" for="nwText">What did you love? What was confusing?</label><textarea id="nwText" name="text" rows="4" maxlength="1500"></textarea>' +
      '<p class="nw-msg" role="status"></p>' +
      (saved ? '<button type="submit" class="nw-go" data-via="save">Send to the studio</button>' : '<div class="nw-two"><button type="submit" class="nw-go" data-via="email">Send by email</button><button type="submit" class="nw-go" data-via="text">Send by text</button></div>') +
      '</form>' + (!saved && configured ? '<button type="button" class="nw-skip" data-sign>Sign in instead, and send it from here</button>' : ''), 'nwT');
    if (!saved && configured && get(K) === 'in') auth().then(function (u) { if (u && dlg.open && dlg.querySelector('form') && !dlg.querySelector('textarea').value) feedback(); }, function () {});
  }
  function compose(via, stars, text) {
    var body = 'My visit to nilecraftedstudio.com' + (stars ? ': ' + stars + ' of 5' : '') + '\n\n' + text;
    location.href = via === 'email' ? 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Website feedback') + '&body=' + encodeURIComponent(body)
      : 'sms:' + TEL + (/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(body);
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.classList || !f.classList.contains('nw-f')) return;
    e.preventDefault();
    var via = (e.submitter && e.submitter.getAttribute('data-via')) || (user ? 'save' : 'email');
    var s = f.querySelector('input:checked'), stars = s ? +s.value : 0, text = f.elements.text.value.trim();
    if (!stars && !text) { say('Tap a lotus or write a few words first.'); f.elements.text.focus(); return; }
    if (via !== 'save') { compose(via, stars, text); say('Your ' + (via === 'email' ? 'email' : 'messages') + ' app has it filled in. Press send there to finish.'); return; }
    var b = e.submitter || f.querySelector('.nw-go'); b.disabled = true; say('Sending…');
    NileAuth.feedback(user, { stars: stars, text: text }).then(function () {
      show('<span class="nw-mark">' + LOTUS + '</span><h2 id="nwT">Thank you. We read every word.</h2><p class="nw-lede">Your thoughts are with the studio.</p><button type="button" class="nw-go" data-x>Back to the site</button>', 'nwT');
    }, function () {
      b.disabled = false; say('That didn’t go through. You can send it by email instead.');
      if (!f.querySelector('[data-via=email]')) b.insertAdjacentHTML('afterend', '<button type="submit" class="nw-skip" data-via="email">Send by email</button>');
    });
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-in],[data-fb],[data-sign]'); if (!t) return;
    if (t.hasAttribute('data-fb')) { e.preventDefault(); feedback(); return; }
    if (t.hasAttribute('data-sign')) { invite(); return; }
    if (!window.NileAuth || !loading) { say('One moment, sign-in is still loading. Please tap again.'); auth().catch(function () {}); return; }
    var which = t.getAttribute('data-in'), box = dlg.querySelector('.nw-in');
    box.classList.add('busy'); say('Opening ' + (which === 'apple' ? 'Apple' : 'Google') + ' sign-in…');
    NileAuth.signIn(which).then(function (u) {
      user = u; set(K, 'in'); try { sessionStorage.setItem('ncs-counted', '1'); } catch (x) {}
      return hostCheck(u).then(function (host) { if (!host) thanks(); });
    }, function (err) {
      box.classList.remove('busy'); say(WHY[(err && err.code) || ''] || 'Sign-in didn’t go through. Try again, or skip it and look around.');
    });
  });

  /* ---------- the band above the footer ---------- */
  function band() {
    var foot = document.querySelector('footer'); if (!foot) return;
    var b = el('<aside class="nw-band" aria-label="Soft opening"><span class="nw-mark">' + LOTUS + '</span><p><b>We’re in our soft opening.</b> Tell us what you love and what we can make clearer.</p><button type="button" class="nw-go" data-fb>Share your thoughts</button></aside>');
    foot.parentNode.insertBefore(b, foot);
  }

  /* ---------- begin ---------- */
  if (get('ncs-cut')) try { signal(get('ncs-cut')); } catch (e) {} // the last try didn't get through
  if (open) band();
  window.addEventListener('hashchange', link);
  link().then(function (host) {
    if (host || !open) return;
    if (!configured) return;
    if (get(K) === 'in') { auth().then(function (u) { if (!u) return; NileAuth.visit(u); hostCheck(u); }, function () {}); return; }
    // ask once, on a plain visit to the page: never over an order form, the gift box or a section someone asked for
    if (get(K) || location.hash) return;
    var ask = function () { if (window.NileDoorShut || location.hash || document.querySelector('dialog[open],.ncq-overlay:not([hidden])')) return; invite(); };
    var wait = RM ? 600 : 1600;
    if (document.readyState === 'complete') setTimeout(ask, wait); else window.addEventListener('load', function () { setTimeout(ask, wait); });
  }, function () {});
})();
