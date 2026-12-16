// Data layer: screens import from '@/data', never from 'firebase/*' directly.
export { firebaseConfigError, greenhouseId } from './firebase';
export { currentUser, signIn, signInErrorMessage, signOut } from './auth';
export { fetchHomeSummary, fetchZones, readErrorMessage, type HomeSummary, type Zone } from './greenhouse';
export {
  cloudErrorMessage,
  fetchColdNightForecast,
  fetchDeviceStates,
  fetchGreenhouseAlerts,
  fetchGreenhouseHistory,
  fetchGreenhouseSettings,
  markGreenhouseAlertRead,
  runGreenhouseAutomation,
  saveDeviceState,
  saveGreenhouseSettings,
  type ColdNightForecast,
  type GreenhouseAlert,
  type GreenhouseLimits,
  type HistoryPoint,
} from './greenhouse-cloud';
export { useHomeSummary } from './use-home-summary';
