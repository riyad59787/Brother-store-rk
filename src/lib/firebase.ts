import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

// Validate connection per skill instructions
if (typeof window !== 'undefined') {
  (async () => {
    try {
      await getDocFromServer(doc(db, '_health', 'probe'));
    } catch {
      // Offline fallback is expected in development/sandbox
    }
  })();
}
