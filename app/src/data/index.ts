// Data layer: screens import from '@/data', never from 'firebase/*' directly.
export { firebaseConfigError, greenhouseId } from './firebase';
export { currentUser, signIn, signInErrorMessage, signOut } from './auth';
export { fetchHomeSummary, fetchZones, readErrorMessage, type HomeSummary, type Zone } from './greenhouse';
export { useHomeSummary } from './use-home-summary';
