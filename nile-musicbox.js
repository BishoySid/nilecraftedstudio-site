/*!
 * Nile Crafted Studio - music box background tune.
 * Pachelbel's Canon in D (public domain), arranged for a music box with a soft solo violin.
 * Violin notes: VSCO 2 Community Edition (CC0).
 * Plays only when the visitor turns it on with #musicBtn (Bishop's choice, Jan 1, 2027); every page opens silently.
 *
 * The tune is a recording (musicbox-canon.mp3, one minute, looped) in an ordinary audio player. Until Jan 1, 2027 it was worked
 * out note by note with Web Audio, which iPhones can leave silent: after Safari has been in the background, or with the side
 * switch on silent. The file is downloaded at the first press, not before.
 */
(function () {
  'use strict';
  var btn = document.getElementById('musicBtn'), label = document.getElementById('musicLabel');
  if (!btn) return;
  var tune = document.createElement('audio');
  if (!tune.canPlayType || !tune.canPlayType('audio/mpeg')) { btn.style.display = 'none'; return; }
  tune.preload = 'none'; tune.loop = true; tune.src = '/musicbox-canon.mp3?v=20270101';
  // low and subtle on computers; phone speakers are small, so phones play the file as it is (iPhones ignore this setting anyway)
  tune.volume = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 1 : 0.5;

  var wanted = false;        // what the visitor asked for; the player itself also rests while the page is out of sight
  function setUI(on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Music on · stop background music' : 'Music off · play background music');
    if (label) label.textContent = on ? 'Music on' : 'Music off';
  }
  function play() {
    wanted = true; setUI(true); hint();
    if (tune.error) tune.load();                   // the download failed last time: ask for it again
    var p = tune.play();
    if (p && p.catch) p.catch(function (e) { if (wanted && !document.hidden && e.name !== 'AbortError') stop(); });
  }
  function stop() { wanted = false; setUI(false); tune.pause(); }

  // turning it off also quiets the site in any other window or tab
  var others = null;
  try { others = new BroadcastChannel('ncs-music'); others.onmessage = function (e) { if (e.data === 'off') stop(); }; } catch (e) {}

  var lastPress = -1000;
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (e.timeStamp - lastPress < 450) return;     // a double-click counts as one press, or it would turn straight back on
    lastPress = e.timeStamp;
    if (wanted) { stop(); if (others) others.postMessage('off'); } else play();
  });
  // a gold arc circles the button for a few seconds when the music starts, so visitors see where to turn it off
  var hinted = false;
  function hint() {
    if (hinted) return; hinted = true;
    btn.classList.add('hint');
    setTimeout(function () { btn.classList.remove('hint'); }, 7000);
  }

  setUI(false);   // silent until the visitor turns it on
  // stopped from outside the page (a phone call, headphones, the lock screen): show it as off
  tune.addEventListener('pause', function () { if (wanted && !document.hidden) stop(); });
  tune.addEventListener('error', function () { if (wanted) stop(); });   // the download broke off: the next press tries again
  document.addEventListener('visibilitychange', function () {
    if (!wanted) return;
    if (document.hidden) tune.pause(); else play();
  });
})();
