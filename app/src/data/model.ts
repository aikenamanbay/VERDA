// Pure greenhouse logic: data types, limits, alerts and automation decisions.
// No Firebase here, so every rule can be read and checked on its own.

export type ZoneId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export const zoneIds: ZoneId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
export type Crop = 'Tomato' | 'Cucumber' | 'Lettuce' | 'Potato' | 'Pepper' | 'Carrot';
export const crops: Crop[] = ['Tomato', 'Cucumber', 'Lettuce', 'Potato', 'Pepper', 'Carrot'];
export type Mode = 'manual' | 'auto';
export type Unit = 'Celsius' | 'Fahrenheit';

export type Zone = {
  id: ZoneId;
  name: string;
  crop: Crop;
  plantCount: number;
  airTemp: number;
  airHumidity: number;
  soilMoisture: number;
  light: number;
  updatedAt: Date | null;
};

export type Device = {
  id: string;
  type: 'irrigation' | 'ventilation' | 'growLights' | 'frostHeater';
  zoneIds: ZoneId[];
  isOn: boolean;
  updatedAt: Date | null;
  updatedBy: string | null;
  source: 'manual' | 'auto' | null;
  /** Automatic watering stops at this time. */
  runUntil: Date | null;
  /** When the last watering started (for "wait between runs"). */
  lastRunAt: Date | null;
};

/** Limits for one crop. Temperatures are always stored in °C. */
export type Limits = {
  airTempMin: number; airTempMax: number;
  humidityMin: number; humidityMax: number;
  soilMoistureMin: number; soilMoistureMax: number;
};

export type WateringRule = { soilMoistureBelow: number; waterMinutes: number; waitMinutes: number; zoneIds: ZoneId[] };

export type Settings = {
  units: Unit;
  cropProfiles: Record<Crop, Limits>;
  schedule: { growLights: string; noWatering: string };
  rules: WateringRule;
  pushAlerts: boolean;
};

export const defaultLimits: Limits = {
  airTempMin: 18, airTempMax: 28, humidityMin: 60, humidityMax: 80, soilMoistureMin: 30, soilMoistureMax: 80,
};

export const defaultSettings: Settings = {
  units: 'Celsius',
  cropProfiles: Object.fromEntries(crops.map((crop) => [crop, defaultLimits])) as Record<Crop, Limits>,
  schedule: { growLights: '06:00 to 08:00', noWatering: '22:00 to 06:00' },
  rules: { soilMoistureBelow: 30, waterMinutes: 2, waitMinutes: 30, zoneIds: ['B', 'E'] },
  pushAlerts: true,
};

const number = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

/** Reads settings/main. Accepts the Week 3 layout too (schedule and rules nested in cropProfiles). */
export function parseSettings(data: Record<string, any> | undefined): Settings {
  if (!data) return defaultSettings;
  const profiles = (data.cropProfiles ?? {}) as Record<string, any>;
  const schedule = data.schedule ?? profiles.schedule ?? {};
  const rules = data.rules ?? profiles.rules ?? {};
  const cropProfiles = { ...defaultSettings.cropProfiles };
  for (const crop of crops) {
    const saved = profiles[crop];
    if (!saved) continue;
    cropProfiles[crop] = {
      airTempMin: number(saved.airTempMin, defaultLimits.airTempMin),
      airTempMax: number(saved.airTempMax, defaultLimits.airTempMax),
      humidityMin: number(saved.humidityMin, defaultLimits.humidityMin),
      humidityMax: number(saved.humidityMax, defaultLimits.humidityMax),
      soilMoistureMin: number(saved.soilMoistureMin, defaultLimits.soilMoistureMin),
      soilMoistureMax: number(saved.soilMoistureMax, defaultLimits.soilMoistureMax),
    };
  }
  const ruleZones = Array.isArray(rules.zoneIds) ? rules.zoneIds.filter((id: unknown) => zoneIds.includes(id as ZoneId)) : null;
  return {
    units: data.units === 'Fahrenheit' ? 'Fahrenheit' : 'Celsius',
    cropProfiles,
    schedule: {
      growLights: typeof schedule.growLights === 'string' ? schedule.growLights : defaultSettings.schedule.growLights,
      noWatering: typeof schedule.noWatering === 'string' ? schedule.noWatering : defaultSettings.schedule.noWatering,
    },
    rules: {
      soilMoistureBelow: number(rules.soilMoistureBelow, defaultSettings.rules.soilMoistureBelow),
      waterMinutes: number(rules.waterMinutes, defaultSettings.rules.waterMinutes),
      waitMinutes: number(rules.waitMinutes, defaultSettings.rules.waitMinutes),
      zoneIds: ruleZones ?? defaultSettings.rules.zoneIds,
    },
    pushAlerts: data.pushAlerts !== false,
  };
}

/** Returns an error message, or null when the settings can be saved. */
export function validateSettings(settings: Settings): string | null {
  for (const crop of crops) {
    const p = settings.cropProfiles[crop];
    const values = Object.values(p);
    if (!values.every((value) => Number.isFinite(value))) return `${crop}: enter a number in every field.`;
    if (p.airTempMin > p.airTempMax || p.humidityMin > p.humidityMax || p.soilMoistureMin > p.soilMoistureMax)
      return `${crop}: put the minimum first.`;
    if (p.airTempMin < -30 || p.airTempMax > 60) return `${crop}: air temperature must be between −30 °C and 60 °C.`;
    for (const value of [p.humidityMin, p.humidityMax, p.soilMoistureMin, p.soilMoistureMax]) {
      if (value < 0 || value > 100) return `${crop}: percentages must be between 0 and 100.`;
    }
  }
  const r = settings.rules;
  if (!Number.isInteger(r.soilMoistureBelow) || r.soilMoistureBelow < 0 || r.soilMoistureBelow > 100)
    return 'Watering threshold must be a whole number from 0 to 100%.';
  if (!Number.isInteger(r.waterMinutes) || r.waterMinutes < 1 || r.waterMinutes > 60) return 'Water for 1 to 60 minutes.';
  if (!Number.isInteger(r.waitMinutes) || r.waitMinutes < 1 || r.waitMinutes > 1440) return 'Wait 1 to 1440 minutes between runs.';
  if (!r.zoneIds.length) return 'Select at least one zone.';
  for (const [label, value] of [['Grow lights', settings.schedule.growLights], ['No watering', settings.schedule.noWatering]]) {
    if (!parseWindow(value)) return `${label}: use times like 06:00 to 08:00.`;
  }
  return null;
}

// ---------- Units ----------

export const toDisplayTemp = (celsius: number, unit: Unit) =>
  unit === 'Fahrenheit' ? Math.round((celsius * 1.8 + 32) * 10) / 10 : Math.round(celsius * 10) / 10;
export const fromDisplayTemp = (value: number, unit: Unit) =>
  unit === 'Fahrenheit' ? Math.round(((value - 32) / 1.8) * 10) / 10 : value;
export const degree = (unit: Unit) => (unit === 'Fahrenheit' ? '°F' : '°');
export const formatTemp = (celsius: number, unit: Unit) => `${toDisplayTemp(celsius, unit)}${degree(unit)}`;

// ---------- Time windows ("06:00 to 08:00") ----------

export function parseWindow(value: string): { start: number; end: number } | null {
  const match = /^\s*(\d{1,2}):(\d{2})\s+to\s+(\d{1,2}):(\d{2})\s*$/.exec(value);
  if (!match) return null;
  const [h1, m1, h2, m2] = match.slice(1).map(Number);
  if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null;
  return { start: h1 * 60 + m1, end: h2 * 60 + m2 };
}

/** True when the time is inside the window. Windows may cross midnight (22:00 to 06:00). */
export function inWindow(value: string, date: Date): boolean {
  const window = parseWindow(value);
  if (!window || window.start === window.end) return false;
  const minute = date.getHours() * 60 + date.getMinutes();
  return window.start < window.end
    ? minute >= window.start && minute < window.end
    : minute >= window.start || minute < window.end;
}

// ---------- Alerts ----------

export type AlertKind = 'heat' | 'cold' | 'dry' | 'wet' | 'humid' | 'airDry';
export type Alert = {
  id: string; // stable: zone + kind, used to notice new alerts
  zoneId: ZoneId;
  kind: AlertKind;
  title: string;
  detail: string;
  severity: 'danger' | 'warning';
};

export function limitsFor(zone: Zone, settings: Settings): Limits {
  return settings.cropProfiles[zone.crop] ?? defaultLimits;
}

/** Every reading outside its crop's limits becomes one alert. */
export function zoneAlerts(zone: Zone, settings: Settings, vents?: Device): Alert[] {
  const l = limitsFor(zone, settings);
  const u = settings.units;
  const list: Alert[] = [];
  const add = (kind: AlertKind, title: string, detail: string, severity: Alert['severity']) =>
    list.push({ id: `${zone.id}-${kind}`, zoneId: zone.id, kind, title, detail, severity });
  if (zone.airTemp > l.airTempMax)
    add('heat', `Zone ${zone.id} is overheating`, `${formatTemp(zone.airTemp, u)}, limit ${formatTemp(l.airTempMax, u)}. ${vents?.isOn ? 'Vents are open.' : 'Open the vents.'}`, 'danger');
  if (zone.airTemp < l.airTempMin)
    add('cold', `Zone ${zone.id} is too cold`, `${formatTemp(zone.airTemp, u)}, limit ${formatTemp(l.airTempMin, u)}. ${vents?.isOn ? 'Close the vents.' : 'Keep the vents closed.'}`, 'danger');
  if (zone.soilMoisture < l.soilMoistureMin)
    add('dry', `Zone ${zone.id} is dry`, `Soil ${zone.soilMoisture}%, limit ${l.soilMoistureMin}%. Water it.`, 'warning');
  if (zone.soilMoisture > l.soilMoistureMax)
    add('wet', `Zone ${zone.id} is too wet`, `Soil ${zone.soilMoisture}%, limit ${l.soilMoistureMax}%. Skip watering.`, 'warning');
  if (zone.airHumidity > l.humidityMax)
    add('humid', `Zone ${zone.id} air is too humid`, `Humidity ${zone.airHumidity}%, limit ${l.humidityMax}%. Open the vents.`, 'warning');
  if (zone.airHumidity < l.humidityMin)
    add('airDry', `Zone ${zone.id} air is too dry`, `Humidity ${zone.airHumidity}%, limit ${l.humidityMin}%.`, 'warning');
  return list;
}

export function allAlerts(zones: Zone[], settings: Settings, vents?: Device): Alert[] {
  const list = zones.flatMap((zone) => zoneAlerts(zone, settings, vents));
  return list.sort((a, b) => (a.severity === b.severity ? a.zoneId.localeCompare(b.zoneId) : a.severity === 'danger' ? -1 : 1));
}

// ---------- Automation (M4) ----------

export type DeviceCommand = { deviceId: string; isOn: boolean; runMinutes?: number; reason: string };

export const irrigationId = (zone: ZoneId) => `irrigation-${zone}`;
export const VENTS = 'roof-vents';
export const LIGHTS = 'grow-lights';
export const HEATER = 'frost-heater';

/**
 * Decides which devices the rules should switch right now. Runs in the app while it is open
 * (see GreenhouseProvider). Returns commands only for devices whose state must change.
 */
/** Why a dry bed in the watering rule is not being watered right now (shown on Control in Auto). */
export function wateringWaits(zones: Zone[], devices: Record<string, Device>, settings: Settings, now = new Date()): string[] {
  const rule = settings.rules;
  const quiet = parseWindow(settings.schedule.noWatering);
  const notes: string[] = [];
  for (const zone of zones) {
    const device = devices[irrigationId(zone.id)];
    if (!device || device.isOn || !rule.zoneIds.includes(zone.id) || zone.soilMoisture >= rule.soilMoistureBelow) continue;
    if (quiet && inWindow(settings.schedule.noWatering, now)) {
      const end = `${String(Math.floor(quiet.end / 60)).padStart(2, '0')}:${String(quiet.end % 60).padStart(2, '0')}`;
      notes.push(`Zone ${zone.id} is dry (${zone.soilMoisture}%). No-watering hours: it will be watered at ${end}.`);
      continue;
    }
    const next = device.lastRunAt ? device.lastRunAt.getTime() + (rule.waterMinutes + rule.waitMinutes) * 60_000 : 0;
    if (next > now.getTime())
      notes.push(`Zone ${zone.id} is dry (${zone.soilMoisture}%). Waiting after the last run, next at ${new Date(next).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.`);
  }
  return notes;
}

export function automationCommands(zones: Zone[], devices: Record<string, Device>, settings: Settings, now: Date): DeviceCommand[] {
  const commands: DeviceCommand[] = [];
  const rule = settings.rules;
  const quiet = inWindow(settings.schedule.noWatering, now);

  // 1. Watering: soil of a selected zone below the threshold → water for N minutes, then wait.
  for (const zone of zones) {
    const device = devices[irrigationId(zone.id)];
    if (!device) continue;
    const selected = rule.zoneIds.includes(zone.id);
    if (device.isOn) {
      const finished = device.runUntil ? device.runUntil.getTime() <= now.getTime() : false;
      if (device.source === 'auto' && (finished || !selected))
        commands.push({ deviceId: device.id, isOn: false, reason: finished ? `Watered Zone ${zone.id} for ${rule.waterMinutes} min` : `Zone ${zone.id} removed from the rule` });
      continue;
    }
    if (!selected || quiet || zone.soilMoisture >= rule.soilMoistureBelow) continue;
    const waitedEnough = !device.lastRunAt || now.getTime() - device.lastRunAt.getTime() >= (rule.waterMinutes + rule.waitMinutes) * 60_000;
    if (waitedEnough)
      commands.push({ deviceId: device.id, isOn: true, runMinutes: rule.waterMinutes, reason: `Soil ${zone.soilMoisture}% < ${rule.soilMoistureBelow}% in Zone ${zone.id}` });
  }

  // 2. Vents: open when any bed is above its crop's max, close when every bed is 2° below it.
  const vents = devices[VENTS];
  if (vents && zones.length) {
    const hot = zones.find((zone) => zone.airTemp > limitsFor(zone, settings).airTempMax);
    const coolEnough = zones.every((zone) => zone.airTemp <= limitsFor(zone, settings).airTempMax - 2);
    const cold = zones.find((zone) => zone.airTemp < limitsFor(zone, settings).airTempMin);
    if (!vents.isOn && hot)
      commands.push({ deviceId: VENTS, isOn: true, reason: `Zone ${hot.id} reached ${formatTemp(hot.airTemp, settings.units)}` });
    else if (vents.isOn && vents.source === 'auto' && (coolEnough || cold))
      commands.push({ deviceId: VENTS, isOn: false, reason: cold ? `Zone ${cold.id} is getting cold` : 'All beds are back in range' });
  }

  // 3. Grow lights follow the schedule.
  const lights = devices[LIGHTS];
  if (lights) {
    const shouldBeOn = inWindow(settings.schedule.growLights, now);
    if (lights.isOn !== shouldBeOn && (shouldBeOn || lights.source === 'auto'))
      commands.push({ deviceId: LIGHTS, isOn: shouldBeOn, reason: shouldBeOn ? 'Grow-light schedule started' : 'Grow-light schedule ended' });
  }
  return commands;
}

// ---------- Small helpers ----------

/** Local calendar date as YYYY-MM-DD. */
export const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Gives every changed zone an honest update time. The simulator writes updatedAt itself, but a value edited
 * by hand in the Firebase Console does not, so its update time is the moment the app received it.
 */
export function stampChanges(previous: Zone[], next: Zone[], now = new Date()): Zone[] {
  const keys = ['airTemp', 'airHumidity', 'soilMoisture', 'light'] as const;
  return next.map((zone) => {
    const old = previous.find((item) => item.id === zone.id);
    if (!old?.updatedAt || (zone.updatedAt && zone.updatedAt > old.updatedAt)) return zone;
    return { ...zone, updatedAt: keys.some((key) => zone[key] !== old[key]) ? now : old.updatedAt };
  });
}

export function ago(date: Date | null, now = new Date()): string {
  if (!date) return 'never';
  const seconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  if (seconds < 60) return `${seconds} s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
