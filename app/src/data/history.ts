// History charts (M6): reads greenhouses/{id}/history and groups readings into chart points.
// Each history document: { zoneId, ts (Timestamp), airTemp, airHumidity, soilMoisture, light }.
import { collection, getDocs, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from './firebase';
import { firestoreErrorMessage, useGreenhouse } from './live';
import type { ZoneId } from './model';

export type Period = 'Day' | 'Week';
export type Reading = { zoneId: string; ts: Date; airTemp: number; airHumidity: number; soilMoisture: number; light: number };
export type Point = { start: Date; label: string; soil: number | null; air: number | null; humidity: number | null };

const HOUR = 3_600_000;
const periodSpec = {
  Day: { span: 24 * HOUR, bucket: 2 * HOUR }, // 12 points, every 2 hours
  Week: { span: 7 * 24 * HOUR, bucket: 6 * HOUR }, // 28 points, every 6 hours
} as const;

export async function fetchHistory(greenhouseId: string, period: Period, now = new Date()): Promise<Reading[]> {
  const { db } = firebase();
  const from = Timestamp.fromMillis(now.getTime() - periodSpec[period].span);
  const until = Timestamp.fromDate(now);
  const snapshot = await getDocs(query(collection(db, 'greenhouses', greenhouseId, 'history'), where('ts', '>=', from), where('ts', '<=', until), orderBy('ts')));
  return snapshot.docs.flatMap((doc) => {
    const d = doc.data();
    if (!(d.ts instanceof Timestamp) || typeof d.soilMoisture !== 'number' || typeof d.airTemp !== 'number') return [];
    return [{ zoneId: String(d.zoneId), ts: d.ts.toDate(), airTemp: d.airTemp, airHumidity: Number(d.airHumidity ?? NaN),
      soilMoisture: d.soilMoisture, light: Number(d.light ?? 0) }];
  });
}

const avg = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null);
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Averages the readings of one zone (or all zones) into fixed time buckets. Empty buckets stay null. */
export function toPoints(readings: Reading[], zone: ZoneId | 'All', period: Period, now = new Date()): Point[] {
  const { span, bucket } = periodSpec[period];
  const end = now.getTime();
  const start = end - span;
  const count = span / bucket;
  const groups = Array.from({ length: count }, () => [] as Reading[]);
  for (const reading of readings) {
    if (zone !== 'All' && reading.zoneId !== zone) continue;
    const timestamp = reading.ts.getTime();
    if (timestamp < start || timestamp > end) continue;
    const index = Math.min(count - 1, Math.floor((timestamp - start) / bucket));
    groups[index].push(reading);
  }
  return groups.map((group, index) => {
    const at = new Date(start + index * bucket);
    return {
      start: at,
      label: period === 'Day' ? `${String(at.getHours()).padStart(2, '0')}` : days[at.getDay()],
      soil: avg(group.map((r) => r.soilMoisture)),
      air: avg(group.map((r) => r.airTemp)),
      humidity: avg(group.map((r) => r.airHumidity).filter(Number.isFinite)),
    };
  });
}

type HistoryState = { status: 'loading' } | { status: 'ready'; readings: Reading[]; loadedAt: Date } | { status: 'error'; message: string };

export function useHistory(period: Period) {
  const { greenhouseId, online } = useGreenhouse();
  const [result, setResult] = useState<{ key: string; state: HistoryState } | null>(null);
  const [version, setVersion] = useState(0);
  // Reload when the period changes, on retry, and when the connection comes back.
  const key = `${greenhouseId}|${period}|${version}|${online}`;
  useEffect(() => {
    if (!greenhouseId) return;
    let active = true;
    const loadedAt = new Date();
    fetchHistory(greenhouseId, period, loadedAt)
      .then((readings) => active && setResult({ key, state: { status: 'ready', readings, loadedAt } }))
      .catch((error) => active && setResult({ key, state: { status: 'error', message: firestoreErrorMessage(error) } }));
    return () => { active = false; };
  }, [greenhouseId, period, key]);
  const state: HistoryState = result?.key === key ? result.state : { status: 'loading' };
  return { state, reload: () => setVersion((value) => value + 1) };
}

/** The zone and period chosen on History, kept while the app runs so switching tabs does not reset them. */
const historyChoice: { zone: string; period: Period } = { zone: 'B', period: 'Week' };
export const getHistoryChoice = () => ({ ...historyChoice });
export function rememberHistoryChoice(choice: Partial<{ zone: string; period: Period }>) {
  Object.assign(historyChoice, choice);
}
