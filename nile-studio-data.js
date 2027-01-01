// nile-studio-data.js · the studio desk's sign-in and database (page: studio.html, drawing: nile-studio.js).
// Apple only. Who may read anything is decided by the Firestore rules: the signed-in person's own code must be
// listed in the "owners" collection, which only the Firebase console can change. Nothing in this file is a secret.
import { app as start, ready as checked } from './nile-fire.js?v=20261231';
import { getAuth, OAuthProvider, signInWithPopup, onAuthStateChanged, signOut, connectAuthEmulator }
  from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, getDoc, getDocs, updateDoc, collection, query, orderBy, limit, connectFirestoreEmulator }
  from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-lite.js';

const cfg = window.NILE_FIREBASE || {}, ui = window.NileStudio, app = start(), auth = getAuth(app), db = getFirestore(app);
// only for tests on this computer; the live site never has these two settings
if (cfg.testAuth && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  connectAuthEmulator(auth, cfg.testAuth, { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', cfg.testDb);
}

const when = (t) => (t && t.toMillis ? t.toMillis() : 0);
// one list that fails must not take the others down with it
async function list(name, by, max) {
  const s = await getDocs(query(collection(db, name), orderBy(by, 'desc'), limit(max)));
  return s.docs.map((d) => { const v = d.data(); return Object.assign(v, { id: d.id, at: when(v.at), firstSeen: when(v.firstSeen), lastSeen: when(v.lastSeen) }); });
}
async function load() {
  const jobs = {
    stats: getDoc(doc(db, 'stats', 'site')).then((s) => (s.exists() ? JSON.parse(s.data().data) : null)),
    visitors: list('visitors', 'lastSeen', 200),
    guestbook: list('guestbook', 'at', 200),
    suggestions: list('suggestions', 'at', 200),
    feedback: list('feedback', 'at', 200)
  };
  const keys = Object.keys(jobs), got = await Promise.allSettled(Object.values(jobs)), out = { failed: [] };
  keys.forEach((k, i) => { if (got[i].status === 'fulfilled') out[k] = got[i].value; else out.failed.push(k); });
  return out;
}

async function enter(user) {
  ui.wait();
  await checked();
  let me;
  try { me = await getDoc(doc(db, 'owners', user.uid)); } catch (e) { ui.trouble(() => enter(user)); return; }
  if (!me.exists()) { ui.stranger(user.uid, () => signOut(auth)); return; }
  // this browser belongs to the studio: its visits are left out of the numbers
  try { localStorage.setItem('ncs-owner', '1'); } catch (e) {}
  ui.open({
    name: me.data().name || '',
    load,
    show: (id, shown) => updateDoc(doc(db, 'guestbook', id), { shown }),
    leave: () => signOut(auth)
  });
}

function signIn() {
  const p = new OAuthProvider('apple.com');
  p.addScope('email'); p.addScope('name');
  return signInWithPopup(auth, p); // onAuthStateChanged takes it from here
}
onAuthStateChanged(auth, (u) => {
  if (u && u.providerData.some((p) => p.providerId === 'apple.com')) enter(u);
  else ui.door(signIn, !!u); // a visitor's Google sign-in doesn't count here
});
