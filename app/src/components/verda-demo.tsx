import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export const beds = [
  { id: 'A', crop: 'Tomato', plants: 24, temp: 31, soil: 63, humidity: 64, light: 42, days: 62, night: 17, map: require('../../assets/verda/zones/bed-A.webp'), hero: require('../../assets/verda/zones/zone-A.webp') },
  { id: 'B', crop: 'Cucumber', plants: 18, temp: 24, soil: 28, humidity: 68, light: 42, days: 9, night: 16, map: require('../../assets/verda/zones/bed-B.webp'), hero: require('../../assets/verda/zones/zone-B.webp') },
  { id: 'C', crop: 'Lettuce', plants: 40, temp: 21, soil: 70, humidity: 70, light: 40, days: 5, night: 15, map: require('../../assets/verda/zones/bed-C.webp'), hero: require('../../assets/verda/zones/zone-C.webp') },
  { id: 'D', crop: 'Potato', plants: 20, temp: 25, soil: 66, humidity: 68, light: 40, days: 70, night: 17, map: require('../../assets/verda/zones/bed-D.webp'), hero: require('../../assets/verda/zones/zone-D.webp') },
  { id: 'E', crop: 'Pepper', plants: 18, temp: 24, soil: 64, humidity: 71, light: 40, days: 16, night: 18, map: require('../../assets/verda/zones/bed-E.webp'), hero: require('../../assets/verda/zones/zone-E.webp') },
  { id: 'F', crop: 'Carrot', plants: 36, temp: 22, soil: 65, humidity: 66, light: 40, days: 2, night: 16, map: require('../../assets/verda/zones/bed-F.webp'), hero: require('../../assets/verda/zones/zone-F.webp') },
] as const;

export const defaultLimits = { airMin: '18', airMax: '28', humidityMin: '60', humidityMax: '80', soilMin: '30', soilMax: '80' };
export type Crop = (typeof beds)[number]['crop'];
export type ZoneId = (typeof beds)[number]['id'];
type Device = 'water' | 'vents';
type ZoneDevices = Partial<Record<ZoneId, Partial<Record<Device, boolean>>>>;
type WateringRule = { threshold: number; minutes: number; wait: number; zones: ZoneId[] };
type DemoSettings = {
  profiles: Partial<Record<Crop, typeof defaultLimits>>;
  lights: string;
  quiet: string;
  unit: 'Celsius' | 'Fahrenheit';
};
type DemoState = {
  settings: DemoSettings;
  mode: 'Manual' | 'Auto';
  lights: boolean;
  heater: boolean;
  pushAlerts: boolean;
  rule: WateringRule;
  zoneDevices: ZoneDevices;
  ventsClosed: boolean;
  covered: boolean;
  online: boolean;
};

const STORAGE_KEY = 'verda-demo-state-v2';
const initialSettings: DemoSettings = { profiles: {}, lights: '06:00 to 08:00', quiet: '22:00 to 06:00', unit: 'Celsius' };

export function demoReadings(bed: (typeof beds)[number], devices?: ZoneDevices[ZoneId]) {
  return {
    temp: devices?.vents ? bed.temp - (bed.id === 'A' ? 4 : 2) : bed.temp,
    soil: devices?.water ? Math.min(100, bed.soil + 18) : bed.soil,
    humidity: bed.humidity,
  };
}

const DemoContext = createContext<{
  settings: DemoSettings;
  setSettings: (settings: DemoSettings) => void;
  mode: 'Manual' | 'Auto';
  setMode: (mode: 'Manual' | 'Auto') => void;
  lights: boolean;
  setLights: (value: boolean) => void;
  heater: boolean;
  setHeater: (value: boolean) => void;
  pushAlerts: boolean;
  setPushAlerts: (value: boolean) => void;
  rule: WateringRule;
  setRule: (rule: WateringRule) => void;
  zoneDevices: ZoneDevices;
  setZoneDevice: (zone: ZoneId, device: Device, value: boolean) => void;
  cooling: boolean;
  watering: boolean;
  ventsClosed: boolean;
  covered: boolean;
  online: boolean;
  setOnline: (value: boolean) => void;
  setCooling: (value: boolean) => void;
  setWatering: (value: boolean) => void;
  closeVents: () => void;
  coverSeedlings: () => void;
} | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<DemoSettings>(initialSettings);
  const [mode, setMode] = useState<'Manual' | 'Auto'>('Manual');
  const [lights, setLights] = useState(false);
  const [heater, setHeater] = useState(false);
  const [pushAlerts, setPushAlerts] = useState(true);
  const [rule, setRule] = useState<WateringRule>({ threshold: 30, minutes: 2, wait: 30, zones: ['B', 'E'] });
  const [zoneDevices, setZoneDevices] = useState<ZoneDevices>({});
  const [ventsClosed, setVentsClosed] = useState(false);
  const [covered, setCovered] = useState(false);
  const [online, setOnline] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (!active) return;
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Partial<DemoState>;
          if (saved.settings) setSettings(saved.settings);
          if (saved.mode) setMode(saved.mode);
          if (typeof saved.lights === 'boolean') setLights(saved.lights);
          if (typeof saved.heater === 'boolean') setHeater(saved.heater);
          if (typeof saved.pushAlerts === 'boolean') setPushAlerts(saved.pushAlerts);
          if (saved.rule) setRule(saved.rule);
          if (saved.zoneDevices) setZoneDevices(saved.zoneDevices);
          if (typeof saved.ventsClosed === 'boolean') setVentsClosed(saved.ventsClosed);
          if (typeof saved.covered === 'boolean') setCovered(saved.covered);
          if (typeof saved.online === 'boolean') setOnline(saved.online);
        } catch {
          AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
        }
      }
      setHydrated(true);
    }).catch(() => { if (active) setHydrated(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const state: DemoState = { settings, mode, lights, heater, pushAlerts, rule, zoneDevices, ventsClosed, covered, online };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [hydrated, settings, mode, lights, heater, pushAlerts, rule, zoneDevices, ventsClosed, covered, online]);

  const setZoneDevice = useCallback((zone: ZoneId, device: Device, value: boolean) => {
    setZoneDevices((current) => ({ ...current, [zone]: { ...current[zone], [device]: value } }));
  }, []);

  useEffect(() => {
    if (!hydrated || mode !== 'Auto') return;
    for (const bed of beds) {
      const profile = settings.profiles[bed.crop] ?? defaultLimits;
      const soilLimit = bed.crop === 'Cucumber' ? rule.threshold : Number(profile.soilMin);
      const airLimit = Number(profile.airMax);
      if (rule.zones.includes(bed.id) && bed.soil < soilLimit) setZoneDevice(bed.id, 'water', true);
      if (bed.temp > airLimit) setZoneDevice(bed.id, 'vents', true);
    }
  }, [hydrated, mode, settings, rule, setZoneDevice]);

  const cooling = zoneDevices.A?.vents ?? false;
  const watering = zoneDevices.B?.water ?? false;

  return (
    <DemoContext.Provider value={{ settings, setSettings, mode, setMode, lights, setLights, heater, setHeater, pushAlerts, setPushAlerts, rule, setRule,
      zoneDevices, setZoneDevice, cooling, watering, ventsClosed, covered, online, setOnline,
      setCooling: (value) => setZoneDevice('A', 'vents', value),
      setWatering: (value) => setZoneDevice('B', 'water', value),
      closeVents: () => { setVentsClosed(true); setZoneDevice('A', 'vents', false); setZoneDevice('D', 'vents', false); },
      coverSeedlings: () => setCovered(true) }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useVerdaDemo() {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error('Verda demo state is unavailable');
  return demo;
}
