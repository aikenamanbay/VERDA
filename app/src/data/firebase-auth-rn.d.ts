// firebase/auth ships getReactNativePersistence only in its React Native build,
// but its TypeScript types point at the web build. This line tells TypeScript it exists.
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
