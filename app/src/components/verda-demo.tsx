import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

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

export function demoReadings(bed: (typeof beds)[number], devices?: ZoneDevices[ZoneId]) {
  return {
    temp: devices?.vents ? bed.temp - (bed.id === 'A' ? 4 : 2) : bed.temp,
    soil: devices?.water ? Math.min(100, bed.soil + 18) : bed.soil,
    humidity: bed.humidity,
  };
}
type DemoSettings = {
  profiles: Partial<Record<Crop, typeof defaultLimits>>;
  lights: string;
  quiet: string;
  unit: 'Celsius' | 'Fahrenheit';
};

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
  setCooling: (value: boolean) => void;
  setWatering: (value: boolean) => void;
  closeVents: () => void;
  coverSeedlings: () => void;
} | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<DemoSettings>({ profiles: {}, lights: '06:00 to 08:00', quiet: '22:00 to 06:00', unit: 'Celsius' });
  const [mode, setMode] = useState<'Manual' | 'Auto'>('Manual');
  const [lights, setLights] = useState(false);
  const [heater, setHeater] = useState(false);
  const [pushAlerts, setPushAlerts] = useState(true);
  const [rule, setRule] = useState<WateringRule>({ threshold: 30, minutes: 2, wait: 30, zones: ['B', 'E'] });
  const [zoneDevices, setZoneDevices] = useState<ZoneDevices>({});
  const setZoneDevice = useCallback((zone: ZoneId, device: Device, value: boolean) => {
    setZoneDevices((current) => ({ ...current, [zone]: { ...current[zone], [device]: value } }));
  }, []);
  const cooling = zoneDevices.A?.vents ?? false;
  const watering = zoneDevices.B?.water ?? false;
  const [ventsClosed, setVentsClosed] = useState(false);
  const [covered, setCovered] = useState(false);
  return (
    <DemoContext.Provider value={{ settings, setSettings, mode, setMode, lights, setLights, heater, setHeater, pushAlerts, setPushAlerts, rule, setRule,
      zoneDevices, setZoneDevice, cooling, watering, ventsClosed, covered,
      setCooling: (value) => setZoneDevice('A', 'vents', value),
      setWatering: (value) => setZoneDevice('B', 'water', value),
      closeVents: () => setVentsClosed(true), coverSeedlings: () => setCovered(true) }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useVerdaDemo() {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error('Verda demo state is unavailable');
  return demo;
}
