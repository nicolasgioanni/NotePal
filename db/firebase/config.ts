import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  type Auth,
} from "firebase/auth";

// Browser-side Firebase. The browser only *reads* the signed-in user's data
// (firestore.rules enforce that); all writes go through server actions.

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const isBrowser = typeof window !== "undefined";

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

/**
 * Firestore with an IndexedDB cache: listeners answer from the cache
 * straight away (even after a reload, or offline) and sync in the background.
 */
const createDb = () => {
  try {
    return initializeFirestore(app, {
      localCache: isBrowser
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : memoryLocalCache(),
    });
  } catch {
    // Already initialised, e.g. after a hot reload in development.
    return getFirestore(app);
  }
};
const db = createDb();

/**
 * Firebase Auth is only used to prove to Firestore who is reading (see
 * FirebaseAuthSync). Sign-in itself is handled by Auth.js. Initialised with
 * just IndexedDB persistence so the popup/redirect code isn't bundled.
 */
const auth: Auth | null = isBrowser
  ? initializeAuth(app, { persistence: indexedDBLocalPersistence })
  : null;

export { db, app, auth };
