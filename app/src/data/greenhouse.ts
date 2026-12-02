// Reads greenhouse readings from Cloud Firestore.
// Path: greenhouses/{greenhouseId}/zones/{A..F}
// Fields: name, crop, plantCount, airTemp, airHumidity, soilMoisture, light (klx), updatedAt (Timestamp)
import { FirebaseError } from 'firebase/app';
import { collection, getDocsFromServer, Timestamp } from 'firebase/firestore';

import { currentUser } from './auth';
import { firebase, greenhouseId } from './firebase';

export type Zone = {
  id: string;
  name: string;
  crop: string;
  plantCount: number;
  airTemp: number;
  airHumidity: number;
  soilMoisture: number;
  light: number;
  updatedAt: Date | null;
};

export type HomeSummary = {
  bedCount: number;
  readings: { airTemp: number; airHumidity: number; soilMoisture: number; light: number };
  /** Newest updatedAt among the zones. */
  updatedAt: Date | null;
  /** When the app received this data. */
  fetchedAt: Date;
};

const readingKeys = ['airTemp', 'airHumidity', 'soilMoisture', 'light'] as const;

export async function fetchZones(): Promise<Zone[]> {
  const user = await currentUser();
  if (!user) throw new Error('You are not logged in. Log in to see live data.');
  const { db } = firebase();
  // FromServer: always ask Firestore, never show an old cached copy as fresh data.
  const snapshot = await getDocsFromServer(collection(db, 'greenhouses', greenhouseId, 'zones'));
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    for (const key of readingKeys) {
      if (typeof data[key] !== 'number') throw new Error(`Zone ${doc.id}: field "${key}" is missing or not a number.`);
    }
    return {
      id: doc.id,
      name: String(data.name ?? doc.id),
      crop: String(data.crop ?? ''),
      plantCount: Number(data.plantCount ?? 0),
      airTemp: data.airTemp,
      airHumidity: data.airHumidity,
      soilMoisture: data.soilMoisture,
      light: data.light,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
    };
  });
}

const average = (zones: Zone[], key: (typeof readingKeys)[number]) =>
  Math.round((zones.reduce((sum, zone) => sum + zone[key], 0) / zones.length) * 10) / 10;

/** Average of all beds for the four Home cards. */
export async function fetchHomeSummary(): Promise<HomeSummary> {
  const zones = await fetchZones();
  if (zones.length === 0) throw new Error(`No beds found in greenhouses/${greenhouseId}/zones.`);
  const times = zones.map((zone) => zone.updatedAt?.getTime() ?? 0).filter(Boolean);
  return {
    bedCount: zones.length,
    readings: {
      airTemp: average(zones, 'airTemp'),
      airHumidity: average(zones, 'airHumidity'),
      soilMoisture: average(zones, 'soilMoisture'),
      light: average(zones, 'light'),
    },
    updatedAt: times.length ? new Date(Math.max(...times)) : null,
    fetchedAt: new Date(),
  };
}

/** Short, user-facing text for a failed read. */
export function readErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'permission-denied':
        return 'No access to this greenhouse. Log in with the owner account.';
      case 'unavailable':
        return 'No connection to Firebase. Check the internet and refresh.';
      case 'unauthenticated':
        return 'Your session has ended. Log in again.';
    }
    return `Could not load data (${error.code}).`;
  }
  return error instanceof Error ? error.message : 'Could not load data.';
}
