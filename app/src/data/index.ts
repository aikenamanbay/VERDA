// Data layer: screens import from '@/data', never from 'firebase/*' directly.
export { firebaseConfigError } from './firebase';
export { currentUser, signIn, signInErrorMessage, signOut } from './auth';
export { firestoreErrorMessage, GreenhouseProvider, useGreenhouse, type Activity, type Checklist, type Forecast } from './live';
export { getHistoryChoice, rememberHistoryChoice, toPoints, useHistory, type Period, type Point } from './history';
export * from './model';
