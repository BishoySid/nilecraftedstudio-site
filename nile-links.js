/*!
 * Nile Crafted Studio — short order links to paste in Instagram DMs, the bio, texts or emails.
 * Each one opens the custom order form with the right collection (and occasion) already picked:
 *   nilecraftedstudio.com/#wedding-order   Bridal & Bridal Party Gifts, Wedding
 *   nilecraftedstudio.com/#birthday-order  Gifts & Keepsakes, Birthday
 *   nilecraftedstudio.com/#gift-order      Gifts & Keepsakes, Just Because
 *   nilecraftedstudio.com/#event-order     Events & Celebrations, Birthday
 *   nilecraftedstudio.com/#business-order  Business & Group Orders, Corporate Event
 *   nilecraftedstudio.com/#gift-box        opens the shop's gift box (used by the New Year lotus)
 * (#quote opens the form as it is, #apparel opens the apparel form.)
 * The address becomes #quote, so closing the form or pressing Back works the same as #quote.
 * Loaded after nile-quote.js; uses its window.NileQuote.open.
 */
(function () {
  'use strict';
  var LINKS = {
    'wedding-order': ['Bridal & Bridal Party Gifts', 'Wedding'],
    'birthday-order': ['Gifts & Keepsakes', 'Birthday'],
    'gift-order': ['Gifts & Keepsakes', 'Just Because'],
    'event-order': ['Events & Celebrations', 'Birthday'],
    'business-order': ['Business & Group Orders', 'Corporate Event']
  };

  function check() {
    var key = location.hash.slice(1).toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(LINKS, key) || !window.NileQuote) return;
    var pick = LINKS[key];
    history.replaceState(null, '', location.pathname + location.search + '#quote');
    // let the form open itself from #quote (so Back and Close clear it), then pick the collection
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    window.NileQuote.open(pick[0], null, pick[1]);
  }

  // on a phone the gift box is on the Shop side, so switch to it first
  function giftBox() {
    var gift = document.getElementById('wnGift'), shop = document.getElementById('glTabR');
    if (location.hash !== '#gift-box' || !gift) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (shop && shop.offsetWidth) shop.click();
    setTimeout(function () { gift.scrollIntoView({ block: 'center' }); gift.click(); }, 700);
  }

  window.addEventListener('hashchange', function () { check(); giftBox(); });
  check();
  if (document.readyState === 'complete') giftBox(); else window.addEventListener('load', giftBox);
})();
