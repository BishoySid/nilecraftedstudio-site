/*!
 * Nile Crafted Studio - what visitors do on the home page, for Google Analytics.
 * Does nothing on its own: it only passes events to window.gtag, which exists once nile-analytics.js
 * is live with a real measurement id. Until then nothing is counted, stored or sent.
 *
 * Never put anything a visitor types into an event. Only fixed choices (category, occasion, budget range...) go in.
 *
 * Events: order_form_open, order_request (the one to mark as a key event), order_resend, order_form_leave,
 *   apparel_open, apparel_step, contact_click (method: call / text / email / instagram), storybook_open,
 *   shop_gift_open, timeline_date, timeline_calendar, faq_open (question), wedding_carriage_open (nile-carriage.js).
 */
(function () {
  'use strict';
  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, params || {}); } catch (e) {}
  }

  // from the order forms and the gift timeline
  var opened = false, asked = false;
  document.addEventListener('ncs:track', function (e) {
    var d = e.detail || {};
    if (!d.name) return;
    if (d.name === 'order_form_open') { opened = true; asked = false; }
    if (d.name === 'order_request') asked = true;
    send(d.name, d.params);
  });
  // opened the order form but left the page without sending
  window.addEventListener('pagehide', function () {
    if (opened && !asked) { opened = false; send('order_form_leave', { transport_type: 'beacon' }); }
  });

  function where(el) {
    return el.closest('.mbar') ? 'phone bar' : el.closest('header') ? 'header' : el.closest('footer') ? 'footer' :
      el.closest('.ncq-overlay,#apparel') ? 'order form' : el.closest('#contact') ? 'contact' : 'page';
  }
  // capture phase: some handlers stop the click before it reaches the document
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href],#wnGift');
    if (!a) return;
    if (a.id === 'wnGift') { send('shop_gift_open'); return; }
    var h = a.getAttribute('href');
    var m = /^tel:/.test(h) ? 'call' : /^sms:/.test(h) ? 'text' : /^mailto:/.test(h) ? 'email' : /^https:\/\/www\.instagram\.com\//.test(h) ? 'instagram' : '';
    if (m) send('contact_click', { method: m, place: where(a) });
    else if (h === '#apparel') send('apparel_open', { place: where(a) });
    else if (/^storybook\.html/.test(h)) send('storybook_open');
  }, true);

  Array.prototype.forEach.call(document.querySelectorAll('#faq details'), function (d) {
    d.addEventListener('toggle', function () { if (d.open) send('faq_open', { question: d.querySelector('summary').textContent.trim() }); });
  });
})();
