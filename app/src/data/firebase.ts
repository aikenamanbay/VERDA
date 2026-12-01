// Firebase setup for VERDA. The only place that creates the Firebase app.
// Values come from app/.env.local (see app/.env.example). They are client
// config, not secrets: access is protected by Firebase Auth + Firestore rules.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Expo inlines EXPO_PUBLIC_* only when written out in full like this.
const config: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const greenhouseId = process.env.EXPO_PUBLIC_GREENHOUSE_ID || 'verda-demo';

const missing = (['apiKey', 'authDomain', 'projectId', 'appId'] as const).filter((key) => !config[key]);
export const firebaseConfigError = missing.length
  ? `Firebase is not set up: ${missing.join(', ')} missing. Copy app/.env.example to app/.env.local, fill it in and restart Expo.`
  : null;

type Services = { auth: Auth; db: Firestore };
let services: Services | null = null;

/** Returns Auth and Firestore, creating them once. Throws a readable error if .env.local is missing. */
export function firebase(): Services {
  if (firebaseConfigError) throw new Error(firebaseConfigError);
  if (services) return services;
  const alreadyCreated = getApps().length > 0;
  const app = alreadyCreated ? getApp() : initializeApp(config);
  // On phones the session is kept in AsyncStorage so the user stays logged in after a reload.
  const auth = Platform.OS === 'web' || alreadyCreated
    ? getAuth(app)
    : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  services = { auth, db: getFirestore(app) };
  return services;
}
