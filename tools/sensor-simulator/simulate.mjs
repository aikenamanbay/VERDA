// VERDA sensor simulator.
// Pretends to be the greenhouse until real hardware exists:
//  • nudges the readings of zones A–F toward values that fit the time of day in Almaty;
//  • reacts to the devices the app switches (watering raises soil moisture, open vents cool the air,
//    the frost heater warms it);
//  • when the greenhouse is in Auto mode, runs the watering and vent rules itself, so automation
//    keeps working while the app is closed;
//  • saves every run to the history collection for the charts;
//  • on scheduled runs, updates forecast/tonight from Open-Meteo (Almaty) for the Cold Night screen.
// GitHub Actions runs it every 30 minutes (.github/workflows/sensor-simulator.yml).
//
// Usage:
//   FIREBASE_SERVICE_ACCOUNT='<service account JSON>' node simulate.mjs         # one scheduled run
//   FIREBASE_SERVICE_ACCOUNT_FILE=../../key.json node simulate.mjs --watch      # local demo: new readings every 15 s
//   node simulate.mjs --dry-run                                                 # print example, no Firebase
//
// Demo safety: set greenhouses/{id}.simulatorPaused = true (or run `node demo.mjs pause`) and the
// simulator stops changing readings by itself, so a test value such as 45 °C or 20% stays put.
// Device effects (watering, vents) still apply in --watch mode, so the demo shows the response.
//
// The service-account key is a secret: keep it in GitHub Secrets or a local file that is never committed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const GREENHOUSE_ID = process.env.GREENHOUSE_ID || 'verda-demo';
const TIME_ZONE = 'Asia/Almaty';
const WATCH_SECONDS = 15;

// Per-bed character: tomatoes in A run hot, lettuce in C stays cool, cucumbers in B dry out fast.
const zoneProfile = {
  A: { temp: +4, humidity: -4, dryRate: 1 },
  B: { temp: 0, humidity: 0, dryRate: 2 },
  C: { temp: -3, humidity: +3, dryRate: 1 },
  D: { temp: +1, humidity: 0, dryRate: 1 },
  E: { temp: 0, humidity: +2, dryRate: 1 },
  F: { temp: -2, humidity: -1, dryRate: 1 },
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const noise = (size) => (Math.random() * 2 - 1) * size;

/** Hour of day (with minutes as a fraction) in Almaty. */
export function almatyHour(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour').value);
  const minute = Number(parts.find((p) => p.type === 'minute').value);
  return hour + minute / 60;
}

/** What the sensors "should" show at this hour, before per-bed differences. */
export function targetsFor(hour) {
  const daily = Math.cos(((hour - 14) / 24) * 2 * Math.PI); // 1 at 14:00, -1 at 02:00
  const daylight = hour >= 6 && hour <= 20 ? Math.sin((Math.PI * (hour - 6)) / 14) : 0;
  return {
    airTemp: 20.5 + 6.5 * daily, // about 14° at night, 27° in the afternoon
    airHumidity: 70 - 8 * daily, // drier in the afternoon
    light: 45 * daylight, // klx, 0 at night
  };
}

/**
 * Next readings for one zone.
 * scale: 1 for a 30-minute scheduled run, smaller for the 15-second watch loop.
 * drift: false while the simulator is paused (only device effects apply).
 */
export function nextReadings(zoneId, current, hour, devices = {}, { scale = 1, drift = true } = {}) {
  const profile = zoneProfile[zoneId] ?? { temp: 0, humidity: 0, dryRate: 1 };
  const target = targetsFor(hour);
  const step = (from, to, jitter) => (drift ? from + (to - from) * 0.3 * scale + noise(jitter * scale) : from);

  let airTemp = step(current.airTemp, target.airTemp + profile.temp, 0.6);
  let airHumidity = step(current.airHumidity, target.airHumidity + profile.humidity, 1);
  let soil = drift ? current.soilMoisture - profile.dryRate * Math.random() * scale : current.soilMoisture;
  // Emergency hand watering by the gardener if a bed is almost dry. Kept below every app threshold,
  // so a test value of 20% stays for the Auto rule to handle.
  if (drift && scale === 1 && soil < 12) soil = 65 + noise(5);

  if (devices.watering) soil += 12 * scale + 0.5; // watering raises soil moisture
  if (devices.vents) { // open roof vents: air cools toward outside and dries a bit
    // never below the outside air (~18° on a spring day), so cool beds do not get colder
    const drop = Math.max(0.8, (airTemp - 12) * 0.25) * scale + (scale < 1 ? 0.4 : 0);
    if (airTemp > 18) airTemp = Math.max(18, airTemp - drop);
    airHumidity -= 2 * scale;
  }
  if (devices.heater) airTemp += 2 * scale + (scale < 1 ? 0.2 : 0);

  const light = drift ? step(current.light, target.light, 1) : current.light;
  return {
    airTemp: Math.round(clamp(airTemp, -10, 50) * 10) / 10,
    airHumidity: Math.round(clamp(airHumidity, 20, 100)),
    soilMoisture: Math.round(clamp(soil, 0, 100)),
    light: Math.round(clamp(light, 0, 100)),
  };
}

function inWindow(value, hour) {
  const match = /^\s*(\d{1,2}):(\d{2})\s+to\s+(\d{1,2}):(\d{2})\s*$/.exec(value ?? '');
  if (!match) return false;
  const [h1, m1, h2, m2] = match.slice(1).map(Number);
  const start = h1 + m1 / 60;
  const end = h2 + m2 / 60;
  if (start === end) return false;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

/** The app's Auto rules (app/src/data/model.ts), checked here every 30 min while the app is closed. */
export function autoCommands(zones, devices, settings, hour, now = Date.now()) {
  const rules = settings?.rules ?? settings?.cropProfiles?.rules ?? {};
  const schedule = settings?.schedule ?? settings?.cropProfiles?.schedule ?? {};
  const threshold = rules.soilMoistureBelow ?? 30;
  const minutes = rules.waterMinutes ?? 2;
  const wait = rules.waitMinutes ?? 30;
  const selected = rules.zoneIds ?? ['B', 'E'];
  const quiet = inWindow(schedule.noWatering ?? '22:00 to 06:00', hour);
  const profileOf = (zone) => ({ airTempMax: 28, airTempMin: 18, ...settings?.cropProfiles?.[zone.crop] });
  const commands = [];
  for (const zone of zones) {
    const device = devices[`irrigation-${zone.id}`];
    if (!device) continue;
    if (device.isOn) {
      const until = device.runUntil?.toMillis?.() ?? null;
      const finished = until !== null && until <= now;
      if (device.source !== 'auto' || until === null || finished || !selected.includes(zone.id))
        commands.push({ id: device.id, isOn: false, reason: finished ? `Watered Zone ${zone.id} for ${minutes} min` : `Auto ended the previous watering run in Zone ${zone.id}` });
      continue;
    }
    const last = device.lastRunAt?.toMillis?.() ?? 0;
    if (selected.includes(zone.id) && !quiet && zone.soilMoisture < threshold && now - last >= (minutes + wait) * 60_000)
      commands.push({ id: device.id, isOn: true, runMinutes: minutes, reason: `Soil ${zone.soilMoisture}% < ${threshold}% in Zone ${zone.id}` });
  }
  const vents = devices['roof-vents'];
  if (vents && zones.length) {
    const cold = zones.find((zone) => zone.airTemp < profileOf(zone).airTempMin);
    const hot = zones.find((zone) => zone.airTemp > profileOf(zone).airTempMax);
    const cool = zones.every((zone) => zone.airTemp <= profileOf(zone).airTempMax - 2);
    if (!vents.isOn && hot && !cold) commands.push({ id: vents.id, isOn: true, reason: `Zone ${hot.id} reached ${hot.airTemp}°` });
    else if (vents.isOn && (cool || cold)) commands.push({ id: vents.id, isOn: false, reason: cold ? `Zone ${cold.id} is getting cold` : 'All beds are back in range' });
  }
  const lights = devices['grow-lights'];
  const lightsOn = inWindow(schedule.growLights ?? '06:00 to 08:00', hour);
  if (lights && lights.isOn !== lightsOn)
    commands.push({ id: lights.id, isOn: lightsOn, reason: lightsOn ? 'Grow-light schedule started' : 'Grow-light schedule ended' });
  return commands;
}

// An unheated greenhouse stays a few degrees warmer than outside; beds A and D are by the cold wall.
const nightOffset = { A: 4, B: 6, C: 7, D: 4, E: 6, F: 7 };
const FROST_RISK_BELOW = 3;

/** Date (YYYY-MM-DD, Almaty) of the morning that ends the coming night. Before 09:00 that is today. */
export function nightDate(now = new Date()) {
  const day = almatyHour(now) < 9 ? now : new Date(now.getTime() + 24 * 3_600_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(day);
}

/** forecast/tonight document for an outdoor low. */
export function forecastFor(outdoorLow, lowAt, source, now = new Date()) {
  const zoneLows = Object.fromEntries(Object.entries(nightOffset).map(([id, warmer]) => [id, Math.round((outdoorLow + warmer) * 10) / 10]));
  return {
    forecastDate: nightDate(now), outdoorLow, lowAt, source, zoneLows,
    riskZones: Object.keys(zoneLows).filter((id) => zoneLows[id] < FROST_RISK_BELOW),
  };
}

/** Coldest hour from now until 09:00 of the coming morning. hourly.time is local Almaty time, "2026-12-17T04:00". */
export function coldestHour(hourly, now = new Date()) {
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, dateStyle: 'short', timeStyle: 'short' }).format(now).replace(' ', 'T');
  const from = `${local.slice(0, 13)}:00`;
  const until = `${nightDate(now)}T09:00`;
  let low = null;
  hourly.time.forEach((time, index) => {
    const temp = hourly.temperature_2m[index];
    if (time >= from && time <= until && Number.isFinite(temp) && (!low || temp < low.temp)) low = { temp, time };
  });
  return low;
}

async function fetchForecast() {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=43.24&longitude=76.89&hourly=temperature_2m&forecast_days=3&timezone=Asia%2FAlmaty';
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  const low = coldestHour((await response.json()).hourly);
  if (!low) throw new Error('Open-Meteo sent no hours for tonight');
  return forecastFor(low.temp, low.time.slice(11), 'Open-Meteo');
}

function serviceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (process.env.FIREBASE_SERVICE_ACCOUNT_FILE) return JSON.parse(readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_FILE, 'utf8'));
  throw new Error('Set FIREBASE_SERVICE_ACCOUNT (JSON, e.g. a GitHub secret) or FIREBASE_SERVICE_ACCOUNT_FILE (path to a local key file).');
}

export async function connect() {
  const { initializeApp, cert, getApps } = await import('firebase-admin/app');
  const { getFirestore, FieldValue, Timestamp } = await import('firebase-admin/firestore');
  if (!getApps().length) initializeApp({ credential: cert(serviceAccount()) });
  return { db: getFirestore(), FieldValue, Timestamp };
}

const fields = ['airTemp', 'airHumidity', 'soilMoisture', 'light'];

/** One simulator step. scheduled = the 30-minute GitHub run; otherwise the 15-second watch loop. */
async function step({ db, FieldValue, Timestamp }, { scheduled, writeHistory }) {
  const ghRef = db.collection('greenhouses').doc(GREENHOUSE_ID);
  const [ghSnap, zoneSnap, deviceSnap, settingsSnap] = await Promise.all([
    ghRef.get(), ghRef.collection('zones').get(), ghRef.collection('devices').get(), ghRef.collection('settings').doc('main').get(),
  ]);
  if (zoneSnap.empty) throw new Error(`No zones in greenhouses/${GREENHOUSE_ID}/zones`);
  const gh = ghSnap.data() ?? {};
  const paused = gh.simulatorPaused === true;
  const devices = Object.fromEntries(deviceSnap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
  const hour = almatyHour();
  const batch = db.batch();
  const now = new Date();
  const zones = [];
  let changed = 0;

  for (const doc of zoneSnap.docs) {
    const data = doc.data();
    if (!fields.every((key) => typeof data[key] === 'number')) {
      console.warn(`Skipping zone ${doc.id}: a reading is missing or not a number`);
      continue;
    }
    const zoneDevices = {
      watering: devices[`irrigation-${doc.id}`]?.isOn === true,
      vents: devices['roof-vents']?.isOn === true,
      heater: devices['frost-heater']?.isOn === true,
    };
    const active = zoneDevices.watering || zoneDevices.vents || zoneDevices.heater;
    const drift = scheduled && !paused;
    const next = nextReadings(doc.id, data, hour, zoneDevices, { scale: scheduled ? 1 : WATCH_SECONDS / 1800 * 20, drift });
    // --watch sends a reading for every bed each 15 s. Test values stay put apart from ±0.1° of sensor noise.
    if (!scheduled && !paused) next.airTemp = Math.round((next.airTemp + noise(0.1)) * 10) / 10;
    zones.push({ id: doc.id, ...data, ...next });
    batch.update(doc.ref, { ...next, updatedAt: FieldValue.serverTimestamp() });
    changed++;
    console.log(`Zone ${doc.id}: ${fields.map((key) => `${key} ${data[key]}→${next[key]}`).join(', ')}${active ? ` [${Object.keys(zoneDevices).filter((k) => zoneDevices[k]).join(', ')}]` : ''}`);
  }
  if (writeHistory) {
    for (const zone of zones) {
      const id = `sim-${zone.id}-${now.toISOString().slice(0, 16).replace(/[-:]/g, '')}`;
      batch.set(ghRef.collection('history').doc(id), {
        zoneId: zone.id, ts: Timestamp.fromDate(now), airTemp: zone.airTemp, airHumidity: zone.airHumidity,
        soilMoisture: zone.soilMoisture, light: zone.light,
      });
    }
  }
  // Auto mode while the app may be closed: only on the scheduled run, the open app checks every 15 s itself.
  if (scheduled && gh.mode === 'auto') {
    for (const command of autoCommands(zones, devices, settingsSnap.data(), hour, now.getTime())) {
      batch.update(ghRef.collection('devices').doc(command.id), {
        isOn: command.isOn, source: 'auto', updatedAt: FieldValue.serverTimestamp(), updatedBy: 'simulator',
        runUntil: command.isOn && command.runMinutes ? Timestamp.fromMillis(now.getTime() + command.runMinutes * 60_000) : null,
        ...(command.isOn && command.id.startsWith('irrigation') ? { lastRunAt: FieldValue.serverTimestamp() } : {}),
      });
      batch.create(ghRef.collection('activity').doc(), {
        ts: FieldValue.serverTimestamp(), deviceId: command.id, isOn: command.isOn, source: 'auto', actorId: 'simulator', reason: command.reason,
      });
      console.log(`Auto: ${command.id} → ${command.isOn ? 'on' : 'off'} (${command.reason})`);
    }
  }
  if (changed) batch.update(ghRef, { lastUpdate: FieldValue.serverTimestamp() });
  await batch.commit();
  return { paused, changed };
}

async function run() {
  const firebase = await connect();
  const { paused, changed } = await step(firebase, { scheduled: true, writeHistory: true });
  // While paused (a demo is prepared) the forecast stays as it is. A weather failure must not fail the readings.
  if (!paused) {
    try {
      const forecast = await fetchForecast();
      await firebase.db.collection('greenhouses').doc(GREENHOUSE_ID).collection('forecast').doc('tonight').set(forecast);
      console.log(`Forecast for ${forecast.forecastDate}: ${forecast.outdoorLow}° at ${forecast.lowAt}`);
    } catch (error) {
      console.warn(`Forecast not updated: ${error.message}`);
    }
  }
  console.log(`${paused ? 'Paused (only device effects applied). ' : ''}Updated ${changed} zones at Almaty hour ${almatyHour().toFixed(2)}`);
}

async function watch() {
  const firebase = await connect();
  console.log(`Watching greenhouses/${GREENHOUSE_ID} every ${WATCH_SECONDS} s. Ctrl+C to stop.`);
  let lastHistory = 0;
  for (;;) {
    try {
      const writeHistory = Date.now() - lastHistory >= 10 * 60_000;
      await step(firebase, { scheduled: false, writeHistory });
      if (writeHistory) lastHistory = Date.now();
    } catch (error) {
      console.error(error.message);
    }
    await new Promise((resolve) => setTimeout(resolve, WATCH_SECONDS * 1000));
  }
}

function dryRun() {
  const sample = { A: [31, 64, 63, 42], B: [24, 68, 28, 42], C: [21, 70, 70, 40], D: [25, 68, 66, 40], E: [24, 71, 64, 40], F: [22, 66, 65, 40] };
  const hour = almatyHour();
  console.log(`Dry run at Almaty hour ${hour.toFixed(2)}, targets:`, targetsFor(hour));
  for (const [id, [airTemp, airHumidity, soilMoisture, light]] of Object.entries(sample)) {
    console.log(id, nextReadings(id, { airTemp, airHumidity, soilMoisture, light }, hour));
  }
  console.log('B watering + A vents (watch tick):',
    nextReadings('B', { airTemp: 24, airHumidity: 68, soilMoisture: 20, light: 40 }, hour, { watering: true }, { scale: 1 / 6, drift: false }),
    nextReadings('A', { airTemp: 45, airHumidity: 64, soilMoisture: 63, light: 40 }, hour, { vents: true }, { scale: 1 / 6, drift: false }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const main = process.argv.includes('--dry-run') ? async () => dryRun()
    : process.argv.includes('--watch') ? watch : run;
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
