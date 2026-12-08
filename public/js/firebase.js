// Firebase: anonymous auth + Firestore scores.
// The SDK is loaded lazily from the CDN, so the game still works offline
// (scores are simply not saved and the leaderboard shows an error).

// Public web-app config. Not a secret: it is sent to every browser anyway.
// Data is protected by firestore.rules.
const firebaseConfig = {
  apiKey: 'AIzaSyCre02f8KQ1w7bLhVTTJ-Wu0EViMeVxMp4',
  authDomain: 'catch-the-fruit-32182.firebaseapp.com',
  projectId: 'catch-the-fruit-32182',
  storageBucket: 'catch-the-fruit-32182.firebasestorage.app',
  messagingSenderId: '601309466379',
  appId: '1:601309466379:web:bf7a120833b0478941dc0e',
};

const SDK = 'https://www.gstatic.com/firebasejs/12.19.0';
const SCORES = 'scores';
const LEADERBOARD_SIZE = 10;
const TIMEOUT_MS = 10000;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 16;

let ready = null; // Promise<{ fs, db, uid }>

/** Local development only: http://localhost:PORT/?emulator uses the Firebase emulators. */
function useEmulators() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  return local && new URLSearchParams(location.search).has('emulator');
}

function withTimeout(promise, ms = TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

/** Connects and signs in anonymously. Safe to call many times. */
export function connect() {
  if (!ready) {
    ready = withTimeout((async () => {
      const [{ initializeApp }, authMod, fs] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      const app = initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      const db = fs.getFirestore(app);
      if (useEmulators()) {
        authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      const cred = await authMod.signInAnonymously(auth);
      return { fs, db, uid: cred.user.uid };
    })(), 15000);
    // Allow a retry after a failure.
    ready.catch(() => { ready = null; });
  }
  return ready;
}

/** Returns the current player's uid, or null if not connected. */
export async function currentUid() {
  try {
    return (await connect()).uid;
  } catch {
    return null;
  }
}

/** Counts characters the way the security rules do (code points, not UTF-16 units). */
export function nicknameLength(s) {
  return [...s].length;
}

/** Trims, collapses whitespace and strips control characters. */
export function cleanNickname(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isValidNickname(nick) {
  const n = nicknameLength(nick);
  return n >= NICKNAME_MIN && n <= NICKNAME_MAX;
}

/** Player's stored personal best (0 if none). */
export async function getPersonalBest() {
  const { fs, db, uid } = await connect();
  const snap = await withTimeout(fs.getDoc(fs.doc(db, SCORES, uid)));
  return snap.exists() ? snap.data().score : 0;
}

/**
 * Saves the score if it beats the stored personal best.
 * @returns {Promise<{saved: boolean, best: number, previousBest: number}>}
 */
export async function saveScore(nickname, score) {
  const { fs, db, uid } = await connect();
  const ref = fs.doc(db, SCORES, uid);
  const snap = await withTimeout(fs.getDoc(ref));
  const previousBest = snap.exists() ? snap.data().score : 0;
  if (!Number.isInteger(score) || score <= previousBest) {
    return { saved: false, best: previousBest, previousBest };
  }
  await withTimeout(fs.setDoc(ref, {
    nickname,
    score,
    updatedAt: fs.serverTimestamp(),
  }));
  return { saved: true, best: score, previousBest };
}

/** Top 10 scores, highest first. */
export async function getLeaderboard() {
  const { fs, db } = await connect();
  const q = fs.query(
    fs.collection(db, SCORES),
    fs.orderBy('score', 'desc'),
    fs.limit(LEADERBOARD_SIZE),
  );
  const snap = await withTimeout(fs.getDocs(q));
  return snap.docs.map((d) => ({
    uid: d.id,
    nickname: String(d.data().nickname ?? ''),
    score: Number(d.data().score) || 0,
  }));
}
