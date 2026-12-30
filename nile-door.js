/* The closed door, December 30, 2026. First script in the head of index.html, storybook.html and countdown.html.
 *
 * While the studio is closed, visitors are sent to opening.html (the timepiece). It opens for everyone when any one
 * of these is true: door.json says "open": true, the opening signal is on (checked by opening.html), or `latest` passes.
 *
 * To open by hand: change false to true in door.json on GitHub. The site follows in a minute or two.
 *
 * This keeps visitors out of a static site. It is not a lock: the files can still be read by someone who looks for them.
 */
(function () {
  'use strict';
  var D = {
    latest: Date.parse('2027-01-02T00:00:00-05:00'), // open for everyone from here on, whatever else happens
    signal: 'https://firestore.googleapis.com/v1/projects/nile-crafted-studio/databases/(default)/documents/site/door',
    keys: { '75f44c0c806bb939215ad4df68bca62b702cd5306aa845f54b3f89d44efdf6cc': 'guest', '50c26ac08532ec01c926f5ac806605c66e582142237cec043678d46055a5543d': 'owner' }
  };
  var IN = 'ncs-door', page = document.documentElement, atDoor = page.hasAttribute('data-door');
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function hash(key) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)).then(function (b) {
      return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function who(key) { return key ? hash(key).then(function (h) { return D.keys[h] || ''; }).catch(function () { return ''; }) : Promise.resolve(''); }
  function json(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 5000);
    return fetch(url, { cache: 'no-store', signal: c.signal }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { clearTimeout(t); return j; });
  }

  window.NileDoor = {
    settings: D,
    key: function () { return get(IN) || ''; },
    who: function () { return who(get(IN)); },
    // is the studio open to everyone? `far` also asks for the opening signal
    everyone: function (far) {
      if (Date.now() >= D.latest || get(IN + '-open') === '1') return Promise.resolve(true);
      return Promise.all([json('/door.json?t=' + Date.now()), far ? json(D.signal) : null]).then(function (r) {
        var yes = !!(r[0] && r[0].open === true) || !!(r[1] && r[1].fields && r[1].fields.open && r[1].fields.open.booleanValue === true);
        if (yes) put(IN + '-open', '1');
        return yes;
      });
    },
    open: function () { page.style.visibility = ''; }
  };
  if (atDoor || Date.now() >= D.latest) return;

  var link = /^#(open|enter)-([a-z0-9]{6,40})$/.exec(location.hash);
  if (!link && get(IN + '-open') === '1') return;
  page.style.visibility = 'hidden';
  window.NileDoorShut = true;
  who(link ? link[2] : get(IN)).then(function (name) {
    if (!name) return NileDoor.everyone(false);
    if (link) {
      if (name === 'owner' || !get(IN)) put(IN, link[2]);
      if (link[1] === 'enter') history.replaceState(null, '', location.pathname);
    }
    return true;
  }).catch(function () { return false; }).then(function (yes) {
    if (yes) { window.NileDoorShut = false; NileDoor.open(); return; }
    location.replace('/opening.html#' + (location.pathname + (link ? '' : location.hash)).replace(/^\/index\.html/, '/'));
  });
})();
