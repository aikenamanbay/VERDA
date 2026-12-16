// Live greenhouse data for the whole app.
// One provider keeps Firestore listeners open (zones, devices, settings, forecast, checklist,
// activity), watches the internet connection, runs the automatic rules while the app is open
// and exposes write actions. Screens read it with useGreenhouse() and never import Firebase.
import NetInfo from '@react-native-community/netinfo';
import { FirebaseError } from 'firebase/app';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  disableNetwork, enableNetwork,
  collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { translate, useLanguage } from '@/i18n';

import { firebase, firebaseConfigError } from './firebase';
import {
  allAlerts, automationCommands, crops, localDate, parseSettings, stampChanges, validateSettings, VENTS, zoneIds,
  type Alert, type Crop, type Device, type Mode, type Settings, type Zone, type ZoneId,
} from './model';

export type Forecast = { outdoorLow: number; lowAt: string; forecastDate: string; riskZones: ZoneId[]; zoneLows: Partial<Record<ZoneId, number>>; source: string };
export type Checklist = { seedlingsCovered: boolean; coveredAt: Date | null };
export type Activity = { id: string; ts: Date | null; deviceId: string; isOn: boolean; source: 'manual' | 'auto'; reason: string };

type Status = 'signedOut' | 'loading' | 'ready' | 'noGreenhouse' | 'error';

type GreenhouseState = {
  status: Status;
  error: string | null;
  user: User | null;
  greenhouseId: string | null;
  greenhouseName: string;
  mode: Mode;
  zones: Zone[];
  devices: Record<string, Device>;
  settings: Settings;
  forecast: Forecast | null;
  checklist: Checklist;
  activity: Activity[];
  alerts: Alert[];
  /** Internet is up and Firestore answers. */
  online: boolean;
  /** When the app last received readings from the server. */
  lastSync: Date | null;
  /** Newest updatedAt among the zones (time the sensors wrote). */
  updatedAt: Date | null;
  /** Newest alert that appeared while the app was open (in-app notification). */
  banner: Alert | null;
  dismissBanner: () => void;
  /** Resolves with the seconds Firestore took to confirm the command. */
  setDevice: (deviceId: string, isOn: boolean) => Promise<number>;
  setMode: (mode: Mode) => Promise<number>;
  saveSettings: (settings: Settings) => Promise<void>;
  setSeedlingsCovered: (covered: boolean) => Promise<number>;
  /** Development only: cut Firestore off the network to test the offline state without turning off Wi-Fi. */
  testOffline: boolean;
  setTestOffline: (offline: boolean) => void;
};

const Context = createContext<GreenhouseState | null>(null);

const date = (value: unknown) => (value instanceof Timestamp ? value.toDate() : null);
const COMMAND_TIMEOUT_MS = 8000;

function parseZone(id: string, data: DocumentData): Zone | null {
  if (!zoneIds.includes(id as ZoneId)) return null;
  const keys = ['airTemp', 'airHumidity', 'soilMoisture', 'light'] as const;
  if (!keys.every((key) => typeof data[key] === 'number')) return null;
  return {
    id: id as ZoneId,
    name: String(data.name ?? `Zone ${id}`),
    crop: (crops.includes(data.crop) ? data.crop : 'Tomato') as Crop,
    plantCount: Number(data.plantCount ?? 0),
    airTemp: data.airTemp,
    airHumidity: data.airHumidity,
    soilMoisture: data.soilMoisture,
    light: data.light,
    updatedAt: date(data.updatedAt),
  };
}

function parseDevice(id: string, data: DocumentData): Device {
  const raw = String(data.type ?? '').toLowerCase();
  const type: Device['type'] = raw.startsWith('irrig') ? 'irrigation' : raw.startsWith('vent') ? 'ventilation'
    : raw.includes('light') ? 'growLights' : 'frostHeater';
  return {
    id, type,
    zoneIds: Array.isArray(data.zoneIds) ? data.zoneIds : [],
    isOn: data.isOn === true,
    updatedAt: date(data.updatedAt),
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : null,
    source: data.source === 'auto' ? 'auto' : data.source === 'manual' ? 'manual' : null,
    runUntil: date(data.runUntil),
    lastRunAt: date(data.lastRunAt),
  };
}

/** Short, user-facing text for a failed read or write. */
export function firestoreErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'permission-denied': return translate('No access. This account cannot see or change this greenhouse.');
      case 'unavailable': return translate('No connection to the greenhouse. Check the internet.');
      case 'unauthenticated': return translate('Your session has ended. Log in again.');
      case 'deadline-exceeded': return translate('The greenhouse did not answer in time. Try again.');
    }
    return translate('Something went wrong ({code}).', { code: error.code });
  }
  return error instanceof Error ? error.message : translate('Something went wrong.');
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(translate('The greenhouse did not confirm in time. Check the internet and try again.'))), COMMAND_TIMEOUT_MS)),
  ]);
}

export function GreenhouseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(firebaseConfigError !== null);
  const [netOnline, setNetOnline] = useState(true);
  const [testOffline, setTestOfflineState] = useState(false);
  const setTestOffline = useCallback((offline: boolean) => {
    setTestOfflineState(offline);
    if (!firebaseConfigError) (offline ? disableNetwork : enableNetwork)(firebase().db).catch(() => undefined);
  }, []);

  // 1. Who is logged in.
  useEffect(() => {
    if (firebaseConfigError) return;
    return onAuthStateChanged(firebase().auth, (next) => {
      setUser(next);
      setAuthReady(true);
    });
  }, []);

  // 2. Internet connection (M8). Firestore reconnects by itself; listeners resume when it does.
  useEffect(() => NetInfo.addEventListener((state) => {
    setNetOnline(state.isConnected !== false && state.isInternetReachable !== false);
  }), []);

  // Everything below is created again for each account (key), so one user never sees another's data.
  return (
    <UserGreenhouse key={user?.uid ?? 'signed-out'} user={user} authReady={authReady} netOnline={netOnline && !testOffline}
      testOffline={testOffline} setTestOffline={setTestOffline}>
      {children}
    </UserGreenhouse>
  );
}

function UserGreenhouse({ user, authReady, netOnline, testOffline, setTestOffline, children }: {
  user: User | null; authReady: boolean; netOnline: boolean; testOffline: boolean; setTestOffline: (offline: boolean) => void; children: ReactNode;
}) {
  const { t } = useLanguage();
  const [greenhouseId, setGreenhouseId] = useState<string | null>(null);
  const [greenhouseName, setGreenhouseName] = useState('Verda Greenhouse');
  const [mode, setModeState] = useState<Mode>('manual');
  const [lookup, setLookup] = useState<'loading' | 'found' | 'none' | 'error'>('loading');
  const [error, setError] = useState<string | null>(firebaseConfigError);
  const [zones, setZones] = useState<Zone[]>([]);
  const [zonesLoaded, setZonesLoaded] = useState(false);
  const [devices, setDevices] = useState<Record<string, Device>>({});
  const [settings, setSettings] = useState<Settings>(parseSettings(undefined));
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [savedChecklist, setChecklist] = useState<Checklist & { date: string | null }>({ date: null, seedlingsCovered: false, coveredAt: null });
  const [activity, setActivity] = useState<Activity[]>([]);
  const [serverOnline, setServerOnline] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [bannerId, setBannerId] = useState<string | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [tick, setTick] = useState(0);

  // 3. Find the greenhouse this user owns. Rules only return greenhouses whose ownerId is the user.
  useEffect(() => {
    if (!user) return;
    const { db } = firebase();
    const q = query(collection(db, 'greenhouses'), where('ownerId', '==', user.uid), limit(1));
    return onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        if (!snapshot.metadata.fromCache) setLookup('none');
        return;
      }
      const greenhouse = snapshot.docs[0];
      const data = greenhouse.data();
      setGreenhouseId(greenhouse.id);
      setGreenhouseName(String(data.name ?? 'Verda Greenhouse'));
      setModeState(data.mode === 'auto' ? 'auto' : 'manual');
      setLookup('found');
      setError(null);
    }, (cause) => { setLookup('error'); setError(firestoreErrorMessage(cause)); });
  }, [user]);

  // 4. Live listeners for everything inside the greenhouse.
  useEffect(() => {
    if (!greenhouseId) return;
    const { db } = firebase();
    const base = ['greenhouses', greenhouseId] as const;
    const fail = (cause: unknown) => setError(firestoreErrorMessage(cause));
    let previousZones: Zone[] = [];
    const unsubscribers = [
      onSnapshot(collection(db, ...base, 'zones'), { includeMetadataChanges: true }, (snapshot) => {
        setServerOnline(!snapshot.metadata.fromCache);
        if (!snapshot.metadata.fromCache) setLastSync(new Date());
        const list = snapshot.docs.map((d) => parseZone(d.id, d.data())).filter((zone): zone is Zone => zone !== null);
        previousZones = stampChanges(previousZones, list.sort((a, b) => a.id.localeCompare(b.id)));
        setZones(previousZones);
        setZonesLoaded(true);
      }, fail),
      onSnapshot(collection(db, ...base, 'devices'), (snapshot) => {
        setDevices(Object.fromEntries(snapshot.docs.map((d) => [d.id, parseDevice(d.id, d.data())])));
      }, fail),
      onSnapshot(doc(db, ...base, 'settings', 'main'), (snapshot) => { setSettings(parseSettings(snapshot.data())); setSettingsLoaded(true); }, fail),
      onSnapshot(doc(db, ...base, 'forecast', 'tonight'), (snapshot) => {
        const data = snapshot.data();
        setForecast(data && typeof data.outdoorLow === 'number' ? {
          outdoorLow: data.outdoorLow,
          lowAt: String(data.lowAt ?? ''),
          forecastDate: String(data.forecastDate ?? ''),
          riskZones: Array.isArray(data.riskZones) ? data.riskZones : [],
          zoneLows: data.zoneLows ?? {},
          source: String(data.source ?? ''),
        } : null);
      }, fail),
      onSnapshot(query(collection(db, ...base, 'activity'), orderBy('ts', 'desc'), limit(20)), (snapshot) => {
        setActivity(snapshot.docs.map((d) => {
          const data = d.data();
          return { id: d.id, ts: date(data.ts), deviceId: String(data.deviceId ?? ''), isOn: data.isOn === true,
            source: data.source === 'auto' ? 'auto' : 'manual', reason: String(data.reason ?? '') };
        }));
      }, () => setActivity([])),
    ];
    return () => unsubscribers.forEach((stop) => stop());
  }, [greenhouseId]);

  // 5. Cold Night checklist for the forecast night.
  const forecastDate = forecast?.forecastDate ?? null;
  useEffect(() => {
    if (!greenhouseId || !forecastDate) return;
    const { db } = firebase();
    return onSnapshot(doc(db, 'greenhouses', greenhouseId, 'checklist', forecastDate), (snapshot) => {
      const data = snapshot.data();
      setChecklist({ date: forecastDate, seedlingsCovered: data?.seedlingsCovered === true, coveredAt: date(data?.coveredAt) });
    }, () => undefined);
  }, [greenhouseId, forecastDate]);

  // A checklist saved for another night does not count for this one.
  const checklist: Checklist = savedChecklist.date === forecastDate
    ? { seedlingsCovered: savedChecklist.seedlingsCovered, coveredAt: savedChecklist.coveredAt }
    : { seedlingsCovered: false, coveredAt: null };
  const online = netOnline && serverOnline;
  const status: Status = !authReady ? 'loading' : !user ? 'signedOut'
    : lookup === 'none' ? 'noGreenhouse' : lookup === 'error' ? 'error'
    : zonesLoaded && settingsLoaded ? 'ready' : 'loading';

  const alerts = useMemo(() => allAlerts(zones, settings, devices[VENTS], t), [zones, settings, devices, t]);
  const updatedAt = useMemo(() => {
    const times = zones.map((zone) => zone.updatedAt?.getTime() ?? 0).filter(Boolean);
    return times.length ? new Date(Math.max(...times)) : null;
  }, [zones]);

  // In-app notification (M5): when a reading leaves its range while the app is open, a banner
  // appears on every screen. It keeps the alert id only, so its text always matches current limits.
  const seenAlerts = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (status !== 'ready' || !settingsLoaded) return;
    const ids = new Set(alerts.map((alert) => alert.id));
    // Alerts present when the app opens are listed on Home and in Alerts; only new ones pop up.
    if (seenAlerts.current) {
      const fresh = alerts.find((alert) => !seenAlerts.current!.has(alert.id));
      if (fresh && settings.pushAlerts) setBannerId(fresh.id);
    }
    seenAlerts.current = ids;
  }, [alerts, status, settingsLoaded, settings.pushAlerts]);
  const banner = alerts.find((alert) => alert.id === bannerId) ?? null;
  const dismissBanner = useCallback(() => setBannerId(null), []);

  /** Runs a write and resolves with how many seconds the server took to confirm it. */
  const write = useCallback(async (run: (uid: string, ghId: string) => Promise<void>): Promise<number> => {
    if (!user) throw new Error(translate('You are not logged in.'));
    if (!greenhouseId) throw new Error(translate('This account has no greenhouse.'));
    if (!netOnline) throw new Error(translate('No internet. The command was not sent. Try again when the connection is back.'));
    const started = Date.now();
    try {
      await withTimeout(run(user.uid, greenhouseId));
    } catch (cause) {
      throw new Error(firestoreErrorMessage(cause));
    }
    return Math.max(1, Math.round((Date.now() - started) / 1000));
  }, [user, greenhouseId, netOnline]);

  const sendCommand = useCallback((deviceId: string, isOn: boolean, source: 'manual' | 'auto', reason: string, runMinutes?: number) =>
    write(async (uid, ghId) => {
      const { db } = firebase();
      const batch = writeBatch(db);
      const now = Date.now();
      batch.update(doc(db, 'greenhouses', ghId, 'devices', deviceId), {
        isOn, source, updatedAt: serverTimestamp(), updatedBy: uid,
        runUntil: isOn && runMinutes ? Timestamp.fromMillis(now + runMinutes * 60_000) : null,
        ...(isOn && deviceId.startsWith('irrigation') ? { lastRunAt: serverTimestamp() } : {}),
      });
      batch.set(doc(collection(db, 'greenhouses', ghId, 'activity')), {
        ts: serverTimestamp(), deviceId, isOn, source, actorId: uid, reason,
      });
      await batch.commit();
    }), [write]);

  const setDevice = useCallback((deviceId: string, isOn: boolean) =>
    sendCommand(deviceId, isOn, 'manual', isOn ? 'Turned on by hand' : 'Turned off by hand'), [sendCommand]);

  const setMode = useCallback((next: Mode) => write(async (_uid, ghId) => {
    await updateDoc(doc(firebase().db, 'greenhouses', ghId), { mode: next });
  }), [write]);

  const saveSettings = useCallback(async (next: Settings) => {
    const problem = validateSettings(next, translate);
    if (problem) throw new Error(problem);
    await write(async (uid, ghId) => {
      await setDoc(doc(firebase().db, 'greenhouses', ghId, 'settings', 'main'), {
        units: next.units, cropProfiles: next.cropProfiles, schedule: next.schedule, rules: next.rules,
        pushAlerts: next.pushAlerts, updatedAt: serverTimestamp(), updatedBy: uid,
      });
    });
  }, [write]);

  const setSeedlingsCovered = useCallback((covered: boolean) => write(async (uid, ghId) => {
    if (!forecastDate) throw new Error(translate('There is no forecast for tonight.'));
    await setDoc(doc(firebase().db, 'greenhouses', ghId, 'checklist', forecastDate), {
      forecastDate, seedlingsCovered: covered, coveredAt: covered ? serverTimestamp() : null, coveredBy: uid,
    });
  }), [write, forecastDate]);

  // Automatic mode (M4): check the rules on every change and every 15 seconds while the app is open.
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 15_000);
    return () => clearInterval(timer);
  }, []);
  const inFlight = useRef(new Set<string>());
  useEffect(() => {
    if (mode !== 'auto' || status !== 'ready' || !online) return;
    for (const command of automationCommands(zones, devices, settings, new Date())) {
      if (inFlight.current.has(command.deviceId)) continue;
      inFlight.current.add(command.deviceId);
      sendCommand(command.deviceId, command.isOn, 'auto', command.reason, command.runMinutes)
        .catch(() => undefined)
        .finally(() => inFlight.current.delete(command.deviceId));
    }
  }, [mode, status, online, zones, devices, settings, sendCommand, tick]);

  const value: GreenhouseState = {
    status, error, user, greenhouseId, greenhouseName: status === 'noGreenhouse' ? t('No greenhouse') : greenhouseName, mode, zones, devices, settings, forecast, checklist, activity,
    alerts, online, lastSync, updatedAt, banner, dismissBanner,
    setDevice, setMode, saveSettings, setSeedlingsCovered, testOffline, setTestOffline,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGreenhouse() {
  const value = useContext(Context);
  if (!value) throw new Error('useGreenhouse must be used inside GreenhouseProvider');
  return value;
}

export const todayKey = () => localDate();
