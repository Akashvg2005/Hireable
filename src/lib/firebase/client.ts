'use client';

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';

export interface FirebaseBundle {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
  analytics: Analytics | null;
  isEmulator: boolean;
}

const useEmulator = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true';

export function isFirebaseConfigured(): boolean {
  if (useEmulator) return true;
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
}

let cachedBundle: FirebaseBundle | null = null;
let emulatorsConnected = false;

export function getFirebaseClient(): FirebaseBundle | null {
  if (typeof window === 'undefined') return null;
  if (!isFirebaseConfigured()) return null;
  if (cachedBundle) return cachedBundle;

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'hireable-dev';
  const region = process.env.NEXT_PUBLIC_FIREBASE_REGION || 'asia-south1';

  const firebaseConfig = useEmulator
    ? {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-api-key',
        authDomain: `${projectId}.firebaseapp.com`,
        projectId,
        storageBucket: `${projectId}.appspot.com`,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:000000000:web:hireable',
      }
    : {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
      };

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);
  const functions = getFunctions(app, region);

  if (useEmulator && !emulatorsConnected) {
    const authPort = Number(process.env.NEXT_PUBLIC_EMULATOR_AUTH_PORT || 9099);
    const fsPort = Number(process.env.NEXT_PUBLIC_EMULATOR_FIRESTORE_PORT || 8080);
    const stPort = Number(process.env.NEXT_PUBLIC_EMULATOR_STORAGE_PORT || 9199);
    const fnPort = Number(process.env.NEXT_PUBLIC_EMULATOR_FUNCTIONS_PORT || 5001);
    try {
      connectAuthEmulator(auth, `http://127.0.0.1:${authPort}`, { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', fsPort);
      connectStorageEmulator(storage, '127.0.0.1', stPort);
      connectFunctionsEmulator(functions, '127.0.0.1', fnPort);
      emulatorsConnected = true;
    } catch {
      // Already connected during HMR
    }
  }

  const bundle: FirebaseBundle = {
    app,
    auth,
    db,
    storage,
    functions,
    analytics: null,
    isEmulator: useEmulator,
  };
  if (!useEmulator && process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) {
    void isAnalyticsSupported().then((supported) => {
      if (supported) bundle.analytics = getAnalytics(app);
    });
  }

  cachedBundle = bundle;
  return cachedBundle;
}
