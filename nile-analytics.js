/* nile-analytics.js · visitor statistics with Google Analytics 4 (free tier; property "Nile Crafted Studio").
   A separate file because the site's security policy blocks inline scripts. To switch it off: empty ID below.
   - Counts only on nilecraftedstudio.com, never on copies or previews.
   - Counts nothing while the door is closed, and never the studio's own browsers (they hold a door key).
   - Never sends the part of an address after "#", or unknown "?" parameters: private links live there.
   - No advertising features. In Europe and the UK it stores no cookies. */
(function () {
  'use strict';
  var ID = 'G-YSGMH8YSYP';
  if (!/^G-[A-Z0-9]{6,}$/.test(ID) || !/^(www\.)?nilecraftedstudio\.com$/.test(location.hostname)) return;

  function keyHolder() { try { return !!localStorage.getItem('ncs-door'); } catch (e) { return false; } }

  function start() {
    if (keyHolder()) return;
    var keep = new URLSearchParams();
    new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_(source|medium|campaign|content|term)$/.test(k)) keep.append(k, v); });
    var query = keep.toString();

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    var no = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', Object.assign({ analytics_storage: 'granted' }, no));
    gtag('consent', 'default', Object.assign({ analytics_storage: 'denied', region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'] }, no));
    gtag('js', new Date());
    gtag('config', ID, {
      page_location: location.origin + location.pathname + (query ? '?' + query : ''),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  // The door (nile-door.js) may still be deciding, or about to send this visitor to the opening page.
  var tries = 0;
  (function wait() {
    if (!window.NileDoorShut) return start();
    if (++tries < 40) setTimeout(wait, 500);
  })();
})();
