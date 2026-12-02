// Reações do site (não são a consulta oficial da Câmara).
// Ler as contagens é público. O id anônimo e o reCAPTCHA (App Check) só
// entram quando a pessoa reage pela primeira vez.
import { loadFirebaseConfig, appCheckSiteKey, useEmulators } from './firebase-config.js';

export const EMOJIS = [
  ['joinha', '👍'], ['coracao', '♥'], ['olhos', '👀'],
  ['deslike', '👎'], ['fogo', '🔥'], ['sono', '💤'],
];

let ready = null;
function init() {
  if (ready) return ready;
  ready = (async () => {
    const firebaseConfig = await loadFirebaseConfig();
    const { initializeApp } = await import('./vendor/firebase-app.js');
    const app = initializeApp(firebaseConfig);
    const fs = await import('./vendor/firebase-firestore-lite.js');
    const au = await import('./vendor/firebase-auth.js');
    // Id anônimo e aleatório guardado só neste navegador, para "uma reação por item".
    // Não tem nome, e-mail nem nada ligado à pessoa; apagar os dados do site zera.
    const auth = au.initializeAuth(app, { persistence: au.browserLocalPersistence });
    const db = fs.getFirestore(app);
    if (useEmulators) {
      fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      au.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    }
    return { app, fs, au, auth, db };
  })();
  return ready;
}

let appCheckOn = false;
async function uid() {
  const { app, au, auth } = await init();
  if (!appCheckOn && !useEmulators && appCheckSiteKey) {
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import('./vendor/firebase-app-check.js');
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey), isTokenAutoRefreshEnabled: false });
    appCheckOn = true;
  }
  await auth.authStateReady();
  if (!auth.currentUser) await au.signInAnonymously(auth);
  return auth.currentUser.uid;
}

export async function contagem(item) {
  const { fs, db } = await init();
  const snap = await fs.getDoc(fs.doc(db, 'counts', item));
  const base = Object.fromEntries(EMOJIS.map(([k]) => [k, 0]));
  return snap.exists() ? { ...base, ...snap.data() } : base;
}

// Todas as contagens de uma vez (só existem docs de itens que já receberam reação).
export async function todasContagens() {
  const { fs, db } = await init();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'counts'), fs.limit(500)));
  const out = {};
  snap.forEach(d => { out[d.id] = d.data(); });
  return out;
}

export async function minhaReacao(item) {
  const { fs, db, auth } = await init();
  if (!auth.currentUser) return null;
  const v = await fs.getDoc(fs.doc(db, 'counts', item, 'votes', auth.currentUser.uid));
  return v.exists() ? v.data().e : null;
}

// Reage com `emoji`. Se já havia outra reação, troca (apaga e cria, com 3 s entre um e outro).
export async function reagir(item, emoji) {
  const { fs, db } = await init();
  const me = await uid();
  const voteRef = fs.doc(db, 'counts', item, 'votes', me);
  const countRef = fs.doc(db, 'counts', item);
  const paceRef = fs.doc(db, 'pace', me);
  const now = fs.serverTimestamp();
  const [vote, count] = await Promise.all([fs.getDoc(voteRef), fs.getDoc(countRef)]);
  const b = fs.writeBatch(db);
  if (vote.exists()) {
    const old = vote.data().e;
    b.delete(voteRef);
    b.set(countRef, { ...count.data(), [old]: count.data()[old] - 1 });
    b.set(paceRef, { at: now });
    await b.commit();
    if (old === emoji) return null; // tocar de novo no mesmo emoji desfaz
    await new Promise(r => setTimeout(r, 3200));
    return reagir(item, emoji);
  }
  const base = Object.fromEntries(EMOJIS.map(([k]) => [k, 0]));
  const cur = count.exists() ? { ...base, ...count.data() } : base;
  b.set(voteRef, { e: emoji, at: now });
  b.set(countRef, { ...cur, [emoji]: cur[emoji] + 1 });
  b.set(paceRef, { at: now });
  await b.commit();
  return emoji;
}
