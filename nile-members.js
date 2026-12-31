/* nile-members.js · the wedding date planner is for signed-in guests (Dec 31 2026).
   The gift timeline itself stays open to everyone; only "your own dates" and the calendar file ask for Apple or Google.
   This is a courtesy lock: the planner's code is still in the public files. Pages that must stay private live in the
   database instead (see storybook.js). Until the Firebase settings are pasted in, the planner is open as before.
   The dialog borrows the soft opening's styles (nile-welcome.css). */
(function () {
  'use strict';
  var cfg = window.NILE_FIREBASE || {}, op = window.NILE_OPENING || {}, plan = document.getElementById('tlPlan');
  var configured = !!(cfg.apiKey && !/^PASTE/.test(cfg.apiKey) && cfg.appId && !/^PASTE/.test(cfg.appId));
  if (!plan || !configured) return;
  function known() { try { return localStorage.getItem('ncs-guest') === 'in'; } catch (e) { return false; } }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }

  var loading = null, dlg = null, marks = window.NileMarks || {};
  function auth() {
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var ok = function () { try { NileAuth.init(cfg); res(NileAuth.ready()); } catch (e) { rej(e); } };
      if (window.NileAuth) { ok(); return; }
      window.addEventListener('nile-auth-ready', ok, { once: true });
      var s = document.createElement('script'); s.type = 'module'; s.src = 'nile-auth.js?v=20261231m'; s.onerror = function () { rej(new Error('load')); };
      document.head.appendChild(s);
      setTimeout(function () { rej(new Error('slow')); }, 12000);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  var lock = el('<div class="tl-plan"><p class="tl-say">Tell us your wedding date and see when to order each piece, with a file for your calendar.</p><button type="button" class="btn">Sign in to plan my dates</button><p class="tl-say">The guide below is open to everyone.</p></div>');
  function open(focus) { lock.remove(); plan.hidden = false; if (focus) document.getElementById('tlDate').focus(); }
  plan.hidden = true;
  if (known()) auth().then(function (u) { if (u) open(); else shut(); }, shut); else shut();
  function shut() { plan.parentNode.insertBefore(lock, plan); }
  lock.querySelector('button').addEventListener('click', function () {
    auth().then(function (u) { if (u) { if (dlg) dlg.close(); open(true); } }, function () { say('Sign-in couldn’t load. Check your connection and try again.'); });
    ask();
  });

  function say(t) { if (dlg) dlg.querySelector('.nw-msg').textContent = t; }
  function ask() {
    if (!dlg) {
      dlg = el('<dialog class="nw" aria-labelledby="nmT"><div class="nw-in"><button type="button" class="nw-x" data-shut aria-label="Close">&times;</button>' +
        '<p class="nw-eye">Wedding date planner</p><h2 id="nmT" tabindex="-1">Sign in to plan your dates</h2><p class="nw-lede">It’s free, and this browser will remember you. Ordering never needs a sign-in.</p>' +
        '<button type="button" class="nw-s nw-a" data-with="apple">' + (marks.apple || '') + 'Continue with Apple</button><button type="button" class="nw-s nw-g" data-with="google">' + (marks.google || '') + 'Continue with Google</button>' +
        '<p class="nw-msg" role="status"></p><button type="button" class="nw-skip" data-shut>Not now</button>' +
        '<p class="nw-fine">We keep your name, email and visit dates. We never see your password. <a href="privacy.html">Privacy note</a></p></div></dialog>');
      if (op.apple === false) dlg.querySelector('.nw-a').remove();
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg || e.target.closest('[data-shut]')) { dlg.close(); return; }
        var b = e.target.closest('[data-with]'); if (b) signIn(b.getAttribute('data-with'));
      });
    }
    say(''); dlg.showModal(); dlg.querySelector('h2').focus({ preventScroll: true });
  }
  function signIn(which) {
    if (!window.NileAuth || !loading) { say('One moment, sign-in is still loading. Please tap again.'); auth().catch(function () {}); return; }
    var box = dlg.querySelector('.nw-in'), name = which === 'apple' ? 'Apple' : 'Google';
    box.classList.add('busy'); say('Opening ' + name + ' sign-in…');
    NileAuth.signIn(which).then(function () {
      try { localStorage.setItem('ncs-guest', 'in'); } catch (e) {}
      box.classList.remove('busy'); dlg.close(); open(true);
    }, function (err) {
      box.classList.remove('busy');
      var c = (err && err.code) || '';
      say(c === 'auth/popup-blocked' ? 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.'
        : /popup/.test(c) ? 'The sign-in window closed before it finished. Try again whenever you’re ready.'
        : c === 'auth/account-exists-with-different-credential' ? 'That email already signed in with the other button. Please use that one.'
        : 'Sign-in didn’t go through. Please try again.');
    });
  }
})();
