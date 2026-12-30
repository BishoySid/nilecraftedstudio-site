/* nile-count.js · a free, private visitor count (Cloudflare Web Analytics): pages viewed, country, kind of device.
   No cookies, no profiles, nobody is identified. It does nothing until the site token is pasted in below.
   Where to find it: dash.cloudflare.com > Web Analytics > Add a site > nilecraftedstudio.com > the "token" in the snippet. */
(function () {
  var TOKEN = 'PASTE TOKEN HERE';
  if (!/^[a-f0-9]{32}$/.test(TOKEN) || !/(^|\.)nilecraftedstudio\.com$/.test(location.hostname)) return;
  var s = document.createElement('script');
  s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN }));
  document.head.appendChild(s);
})();
