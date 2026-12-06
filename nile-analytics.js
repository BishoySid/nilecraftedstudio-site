/* Google Analytics 4 for nilecraftedstudio.com (account: nilecraftedstudio@gmail.com).
   Loaded as a separate file because the site's security policy blocks inline scripts.
   Does nothing until MEASUREMENT_ID holds a real "G-..." id. */
(function () {
  var MEASUREMENT_ID = 'G-PENDING';
  if (!/^G-[A-Z0-9]{6,}$/.test(MEASUREMENT_ID) || MEASUREMENT_ID === 'G-PENDING') return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
  document.head.appendChild(s);
})();
