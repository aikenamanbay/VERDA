// Sign-in for VERDA (Firebase Auth, Email/Password).
import { FirebaseError } from 'firebase/app';
import { signInWithEmailAndPassword, signOut as firebaseSignOut, type User } from 'firebase/auth';

import { translate } from '@/i18n';

import { firebase } from './firebase';

export async function signIn(email: string, password: string): Promise<User> {
  const { auth } = firebase();
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signOut() {
  await firebaseSignOut(firebase().auth);
}

/** Waits until Firebase has restored a saved session, then returns the user or null. */
export async function currentUser(): Promise<User | null> {
  const { auth } = firebase();
  await auth.authStateReady();
  return auth.currentUser;
}

/** Turns Firebase error codes into short messages for the Login form. */
export function signInErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return translate('Wrong email or password. Check both and try again.');
      case 'auth/too-many-requests':
        return translate('Too many attempts. Wait a minute and try again.');
      case 'auth/network-request-failed':
        return translate('No connection to Firebase. Check the internet and try again.');
      case 'auth/invalid-api-key':
      case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
        return translate('The Firebase API key in .env.local is wrong.');
    }
    return translate('Could not log in ({code}).', { code: error.code });
  }
  return error instanceof Error ? error.message : translate('Could not log in.');
}
