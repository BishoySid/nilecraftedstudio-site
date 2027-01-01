/* nile-analytics.js · visitor statistics with Google Analytics 4 (free tier; property "Nile Crafted Studio").
   A separate file because the site's security policy blocks inline scripts. To switch it off: empty ID below.
   - Counts only on nilecraftedstudio.com, never on copies or previews.
   - Counts nothing while the door is closed, and never the studio's own browsers (they hold a door key, or signed in at studio.html).
   - Never sends the part of an address after "#", or unknown "?" parameters: private links live there.
   - No advertising features. On a European time zone it stores no cookies. */
(function () {
  'use strict';
  var ID = 'G-YSGMH8YSYP';
  if (!/^G-[A-Z0-9]{6,}$/.test(ID) || !/^(www\.)?nilecraftedstudio\.com$/.test(location.hostname)) return;

  function keyHolder() { try { return !!(localStorage.getItem('ncs-door') || localStorage.getItem('ncs-owner')); } catch (e) { return false; } }

  // By time zone: Google's own per-country consent setting refused cookies everywhere when tested.
  function inEurope() {
    var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return /^(Europe\/|Arctic\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta)/.test(z);
  }

  function start() {
    if (keyHolder()) return;
    var keep = new URLSearchParams();
    new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_(source|medium|campaign|content|term)$/.test(k)) keep.append(k, v); });
    var query = keep.toString();

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    // Set before anything else, or the first page view carries the full address.
    gtag('set', { page_location: location.origin + location.pathname + (query ? '?' + query : '') });
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: inEurope() ? 'denied' : 'granted' });
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
    speed();
  }

  // How fast pages load, with Firebase Performance Monitoring (free). It reports the address including "#", where private links
  // live, so a page with one is never measured. It keeps a random id in the browser, so not in Europe.
  function speed() {
    var fb = window.NILE_FIREBASE;
    if (!fb || !fb.appId || location.hash || inEurope()) return;
    var go = function () { setTimeout(function () { if (!location.hash) import('/nile-fire.js?v=20261231').then(function (m) { return m.speed(); }).catch(function () {}); }, 3000); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  // The door (nile-door.js) may still be deciding, or about to send this visitor to the opening page.
  var tries = 0;
  (function wait() {
    if (!window.NileDoorShut) return start();
    if (++tries < 40) setTimeout(wait, 500);
  })();
})();
