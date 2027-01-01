// nile-auth.js · Apple / Google sign-in, the visitor list and feedback (home page and storybook).
// Firebase itself loads from Google's CDN (www.gstatic.com); this file only wires it up.
// What each signed-in visitor may read and write is decided by the Firestore rules, not by this file.
import { app as start, ready as checked } from './nile-fire.js?v=20261231';
import {
  getAuth, GoogleAuthProvider, OAuthProvider, signInWithPopup, onAuthStateChanged, signOut, connectAuthEmulator
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, addDoc, collection, serverTimestamp, increment, connectFirestoreEmulator
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-lite.js';

let auth, db;

function providerName(user) {
  const p = (user.providerData[0] || {}).providerId || '';
  return p === 'apple.com' ? 'Apple' : p === 'google.com' ? 'Google' : p;
}

async function record(user, appleName) {
  if (!db) return;
  try { if (localStorage.getItem('ncs-owner')) return; } catch (e) {} // Bishop and Randa aren't visitors
  await checked();
  const ref = doc(db, 'visitors', user.uid);
  const name = (user.displayName || appleName || '').slice(0, 120);
  try {
    const snap = await getDoc(ref).catch(() => null);
    const data = { email: user.email || '', provider: providerName(user), lastSeen: serverTimestamp(), visits: increment(1), page: location.pathname.slice(0, 80) };
    if (name) data.name = name;
    if (!snap || !snap.exists()) data.firstSeen = serverTimestamp();
    await setDoc(ref, data, { merge: true });
  } catch (e) { /* the site works the same if saving fails */ }
}

window.NileAuth = {
  init(config) {
    if (auth) return;   // the home page has two callers
    const app = start();
    auth = getAuth(app);
    db = getFirestore(app);
    // only for tests on this computer; the live site never has these two settings
    if (config.testAuth && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      connectAuthEmulator(auth, config.testAuth, { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', config.testDb);
    }
  },
  // resolves once, with the signed-in user or null, when the page loads
  ready() {
    return new Promise((res) => { const off = onAuthStateChanged(auth, (u) => { off(); res(u); }); });
  },
  async signIn(which) {
    let provider;
    if (which === 'apple') {
      provider = new OAuthProvider('apple.com');
      provider.addScope('email'); provider.addScope('name');
    } else {
      provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
    }
    const result = await signInWithPopup(auth, provider);
    // Apple shares the person's name only on their very first sign-in
    let appleName = '';
    try {
      const extra = result._tokenResponse || {};
      appleName = [extra.firstName, extra.lastName].filter(Boolean).join(' ');
    } catch (e) {}
    await record(result.user, appleName);
    return result.user;
  },
  // count a returning visitor once per browser visit, not once per page
  visit(user) {
    try { if (sessionStorage.getItem('ncs-counted')) return Promise.resolve(); sessionStorage.setItem('ncs-counted', '1'); } catch (e) {}
    return record(user, '');
  },
  // true when this person is on the studio's private list of hosts
  async isHost(user) {
    if (!db || !user || !user.email) return false;
    await checked();
    try { const s = await getDoc(doc(db, 'hosts', user.email.toLowerCase())); return s.exists() && s.data().ribbon === true; } catch (e) { return false; }
  },
  // a page kept for signed-in guests; the Firestore rules refuse everyone else
  async member(name) {
    await checked();
    const s = await getDoc(doc(db, 'members', name));
    if (!s.exists()) throw new Error('empty');
    return s.data();
  },
  // throws if it could not be saved, so the form can offer email instead
  async feedback(user, f) {
    await checked();
    await addDoc(collection(db, 'feedback'), { uid: user.uid, email: user.email || '', name: (f.name || user.displayName || '').slice(0, 120), stars: f.stars, text: f.text.slice(0, 2000), page: location.pathname.slice(0, 80), at: serverTimestamp() });
  },
  signOut() { return signOut(auth); }
};
window.dispatchEvent(new Event('nile-auth-ready'));
