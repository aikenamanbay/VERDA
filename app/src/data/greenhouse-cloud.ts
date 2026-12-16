import { FirebaseError } from 'firebase/app';
import {
  collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp,
  setDoc, Timestamp, updateDoc,
} from 'firebase/firestore';

import { currentUser } from './auth';
import { firebase, greenhouseId } from './firebase';
import { fetchZones } from './greenhouse';

export type GreenhouseLimits = {
  profiles: Partial<Record<string, { airMin: string; airMax: string; humidityMin: string; humidityMax: string; soilMin: string; soilMax: string }>>;
  lights: string;
  quiet: string;
  unit: 'Celsius' | 'Fahrenheit';
  watering: { threshold: number; minutes: number; wait: number; zones: string[] };
  mode: 'Manual' | 'Auto';
};

export type GreenhouseAlert = {
  id: string;
  title: string;
  detail: string;
  zoneId: string;
  type: string;
  createdAt: Date | null;
  read: boolean;
};

export type HistoryPoint = {
  id: string;
  zoneId: string;
  timestamp: Date;
  airTemp: number;
  airHumidity: number;
  soilMoisture: number;
  light: number;
};

async function ownerDb() {
  const user = await currentUser();
  if (!user) throw new Error('Log in to access greenhouse data.');
  return { user, db: firebase().db };
}

export async function fetchGreenhouseSettings(): Promise<GreenhouseLimits | null> {
  const { db } = await ownerDb();
  const snapshot = await getDoc(doc(db, 'greenhouses', greenhouseId, 'settings', 'preferences'));
  return snapshot.exists() ? snapshot.data() as GreenhouseLimits : null;
}

export async function saveGreenhouseSettings(settings: GreenhouseLimits): Promise<void> {
  const { user, db } = await ownerDb();
  await setDoc(doc(db, 'greenhouses', greenhouseId, 'settings', 'preferences'), {
    ...settings,
    ownerId: user.uid,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function saveDeviceState(zoneId: string, device: string, enabled: boolean): Promise<void> {
  const { user, db } = await ownerDb();
  const safeId = zoneId + '_' + device;
  await setDoc(doc(db, 'greenhouses', greenhouseId, 'devices', safeId), {
    zoneId,
    device,
    enabled,
    source: 'app',
    requestedBy: user.uid,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function fetchDeviceStates(): Promise<Record<string, { zoneId: string; device: string; enabled: boolean }>> {
  const { db } = await ownerDb();
  const snapshot = await getDocs(collection(db, 'greenhouses', greenhouseId, 'devices'));
  return Object.fromEntries(snapshot.docs.map((item) => {
    const data = item.data();
    return [item.id, {
      zoneId: String(data.zoneId ?? ''),
      device: String(data.device ?? ''),
      enabled: data.enabled === true,
    }];
  }));
}

export async function fetchGreenhouseAlerts(): Promise<GreenhouseAlert[]> {
  const { db } = await ownerDb();
  const alertsQuery = query(
    collection(db, 'greenhouses', greenhouseId, 'alerts'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snapshot = await getDocs(alertsQuery);
  return snapshot.docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      title: String(data.title ?? 'Greenhouse alert'),
      detail: String(data.detail ?? ''),
      zoneId: String(data.zoneId ?? ''),
      type: String(data.type ?? 'info'),
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
      read: data.read === true,
    };
  });
}

export async function markGreenhouseAlertRead(alertId: string): Promise<void> {
  const { db } = await ownerDb();
  await updateDoc(doc(db, 'greenhouses', greenhouseId, 'alerts', alertId), { read: true });
}

export async function fetchGreenhouseHistory(period: 'Day' | 'Week' | 'Year', zoneId?: string): Promise<HistoryPoint[]> {
  const { db } = await ownerDb();
  const historyQuery = query(
    collection(db, 'greenhouses', greenhouseId, 'history'),
    orderBy('timestamp', 'desc'),
    limit(5000),
  );
  const snapshot = await getDocs(historyQuery);
  const now = Date.now();
  const duration = period === 'Day' ? 24 * 60 * 60 * 1000
    : period === 'Week' ? 7 * 24 * 60 * 60 * 1000 : 365 * 24 * 60 * 60 * 1000;
  return snapshot.docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      zoneId: String(data.zoneId ?? ''),
      timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(),
      airTemp: Number(data.airTemp),
      airHumidity: Number(data.airHumidity),
      soilMoisture: Number(data.soilMoisture),
      light: Number(data.light),
    };
  }).filter((item) => now - item.timestamp.getTime() <= duration && (!zoneId || zoneId === 'All' || item.zoneId === zoneId))
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

function isWithinSchedule(range: string, date = new Date()): boolean {
  const [start, end] = range.split(' to ');
  const parse = (value: string) => {
    const match = /^(\d{2}):(\d{2})$/.exec(value ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };
  const startMinute = parse(start);
  const endMinute = parse(end);
  if (startMinute === null || endMinute === null) return false;
  const current = date.getHours() * 60 + date.getMinutes();
  return startMinute <= endMinute
    ? current >= startMinute && current < endMinute
    : current >= startMinute || current < endMinute;
}

export async function runGreenhouseAutomation(): Promise<Record<string, { watering: boolean; vents: boolean; growLights: boolean }>> {
  const { user, db } = await ownerDb();
  const [settingsSnapshot, zones, deviceSnapshot] = await Promise.all([
    getDoc(doc(db, 'greenhouses', greenhouseId, 'settings', 'preferences')),
    fetchZones(),
    getDocs(collection(db, 'greenhouses', greenhouseId, 'devices')),
  ]);
  const settings = settingsSnapshot.exists() ? settingsSnapshot.data() as Partial<GreenhouseLimits> : {};
  if (settings.mode !== 'Auto') return {};
  const states: Record<string, { watering: boolean; vents: boolean; growLights: boolean }> = {};
  const watering = settings.watering ?? { threshold: 30, minutes: 2, wait: 30, zones: ['B', 'E'] };
  const profiles = settings.profiles ?? {};
  const deviceStates = new Map(deviceSnapshot.docs.map((item) => [item.id, item.data()]));
  const quiet = isWithinSchedule(settings.quiet ?? '22:00 to 06:00');
  const lightsOn = isWithinSchedule(settings.lights ?? '06:00 to 08:00');
  for (const zone of zones) {
    const profile = profiles[zone.crop] ?? { airMax: '28', soilMin: '30' };
    const previousWatering = deviceStates.get(zone.id + '_watering');
    const lastChanged = previousWatering?.updatedAt instanceof Timestamp ? previousWatering.updatedAt.toDate().getTime() : 0;
    const cooldownReady = !lastChanged || Date.now() - lastChanged >= Number(watering.wait ?? 30) * 60 * 1000;
    const shouldWater = !quiet && watering.zones.includes(zone.id)
      && zone.soilMoisture < Number(profile.soilMin ?? watering.threshold)
      && (previousWatering?.enabled === true || cooldownReady);
    const shouldVent = zone.airTemp > Number(profile.airMax ?? 28);
    states[zone.id] = { watering: shouldWater, vents: shouldVent, growLights: lightsOn };
    const previousVents = deviceStates.get(zone.id + '_vents');
    const previousLights = deviceStates.get(zone.id + '_growLights');
    const writes: Promise<void>[] = [];
    if (previousWatering?.enabled !== shouldWater) writes.push(saveDeviceState(zone.id, 'watering', shouldWater));
    if (previousVents?.enabled !== shouldVent) writes.push(saveDeviceState(zone.id, 'vents', shouldVent));
    if (previousLights?.enabled !== lightsOn) writes.push(saveDeviceState(zone.id, 'growLights', lightsOn));
    await Promise.all(writes);
  }
  await setDoc(doc(db, 'greenhouses', greenhouseId, 'automation', 'last-run'), {
    ownerId: user.uid,
    ranAt: serverTimestamp(),
    zoneCount: zones.length,
  }, { merge: true });
  return states;
}

export function cloudErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) return error.code === 'permission-denied'
    ? 'Firebase access rules do not allow this action. Check the owner account and Firestore rules.'
    : 'Firebase request failed (' + error.code + ').';
  return error instanceof Error ? error.message : 'Could not complete the Firebase request.';
}

export type ColdNightForecast = { temperature: number; time: Date; source: 'Open-Meteo' };

export async function fetchColdNightForecast(): Promise<ColdNightForecast> {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=43.2389&longitude=76.8897&hourly=temperature_2m&forecast_days=2&timezone=Asia%2FAlmaty';
  const response = await fetch(url);
  if (!response.ok) throw new Error('Weather forecast is temporarily unavailable.');
  const payload = await response.json() as {
    hourly?: { time?: string[]; temperature_2m?: number[] };
  };
  const times = payload.hourly?.time ?? [];
  const temperatures = payload.hourly?.temperature_2m ?? [];
  const now = Date.now();
  const future = times.map((time, index) => ({ time: new Date(time), temperature: temperatures[index] }))
    .filter((item): item is { time: Date; temperature: number } => Number.isFinite(item.temperature) && item.time.getTime() >= now
      && item.time.getTime() <= now + 24 * 60 * 60 * 1000);
  if (!future.length) throw new Error('No hourly forecast is available for the next 24 hours.');
  const coldest = future.reduce((lowest, item) => item.temperature < lowest.temperature ? item : lowest);
  return { ...coldest, source: 'Open-Meteo' };
}
