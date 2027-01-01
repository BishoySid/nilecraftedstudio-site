// nile-fire.js · one shared Firebase start for sign-in, the message check and the speed report (all on the free plan).
// Loaded only when one of them is needed. What visitors may read and write is still decided by the Firestore rules.
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';

const cfg = window.NILE_FIREBASE || {}, live = /^(www\.)?nilecraftedstudio\.com$/.test(location.hostname);
let checking = null;

export function app() {
  return getApps()[0] || initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, appId: cfg.appId });
}

// App Check: Google vouches that a message comes from this website and not from a spam script. Visitors see no puzzle.
// One answer lasts a day. The free allowance is 10,000 a month, so it is asked for only when someone opens the guest book,
// sends a message or signs in, never on a plain visit.
function check() {
  if (!cfg.checkKey || !live) return Promise.reject(new Error('off'));
  return checking || (checking = import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js').then((m) => {
    const c = m.initializeAppCheck(app(), { provider: new m.ReCaptchaEnterpriseProvider(cfg.checkKey), isTokenAutoRefreshEnabled: false });
    return { get: () => m.getToken(c).then((r) => r.token) };
  }).catch((e) => { checking = null; throw e; }));
}
const within = (ms, p) => Promise.race([p, new Promise((res) => setTimeout(() => res(''), ms))]);

// resolves with a token, or '' if there is none in time: the message is then sent without it, and the database decides
export function token() { return within(5000, check().then((c) => c.get())).catch(() => ''); }
// for sign-in: the Firebase libraries add the token themselves once this is ready
export function ready() { return within(5000, check()).catch(() => ''); }

// Performance Monitoring: how fast the pages load for real visitors. nile-analytics.js decides who is counted.
export function speed() {
  if (!live) return Promise.resolve();
  return import('https://www.gstatic.com/firebasejs/11.10.0/firebase-performance.js').then((m) => { m.getPerformance(app()); }).catch(() => {});
}
