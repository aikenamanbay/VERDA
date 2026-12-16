// VERDA sensor simulator.
// Pretends to be the greenhouse sensors until real hardware exists: every run it nudges
// the readings of zones A–F toward values that fit the time of day in Almaty and sets
// updatedAt to the server time. GitHub Actions runs it on a schedule
// (.github/workflows/sensor-simulator.yml).
//
// Usage:
//   FIREBASE_SERVICE_ACCOUNT='<service account JSON>' node simulate.mjs   # write to Firestore
//   node simulate.mjs --dry-run                                           # print example, no Firebase
//
// The service-account key is a secret: keep it in GitHub Secrets or a local file
// that is never committed. Never paste it into code.

const GREENHOUSE_ID = process.env.GREENHOUSE_ID || 'verda-demo';
const TIME_ZONE = 'Asia/Almaty';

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

/** Next readings for one zone. Moves 30% toward the target each run, so values change smoothly. */
export function nextReadings(zoneId, current, hour) {
  const profile = zoneProfile[zoneId] ?? { temp: 0, humidity: 0, dryRate: 1 };
  const target = targetsFor(hour);
  const step = (from, to, jitter) => from + (to - from) * 0.3 + noise(jitter);

  let soil = current.soilMoisture - profile.dryRate * Math.random();
  if (soil < 25) soil = 70 + noise(5); // simulated watering when a bed gets too dry

  return {
    airTemp: Math.round(clamp(step(current.airTemp, target.airTemp + profile.temp, 0.6), -10, 45)),
    airHumidity: Math.round(clamp(step(current.airHumidity, target.airHumidity + profile.humidity, 1), 20, 100)),
    soilMoisture: Math.round(clamp(soil, 0, 100)),
    light: Math.round(clamp(step(current.light, target.light, 1), 0, 100)),
  };
}

function isWithinSchedule(range, hour) {
  const [start, end] = String(range ?? '').split(' to ');
  const parse = (value) => {
    const match = /^(\\d{2}):(\\d{2})$/.exec(value ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };
  const startMinute = parse(start);
  const endMinute = parse(end);
  if (startMinute === null || endMinute === null) return false;
  const current = hour * 60;
  return startMinute <= endMinute
    ? current >= startMinute && current < endMinute
    : current >= startMinute || current < endMinute;
}

async function run() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set. Add the service-account JSON as a GitHub secret.');
  const serviceAccount = JSON.parse(raw);

  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
  initializeApp({ credential: cert(serviceAccount) });
  const db = getFirestore();

  const hour = almatyHour();
  const greenhouseRef = db.collection('greenhouses').doc(GREENHOUSE_ID);
  const zonesRef = greenhouseRef.collection('zones');
  const zones = await zonesRef.get();
  const settingsSnapshot = await greenhouseRef.collection('settings').doc('preferences').get();
  const settings = settingsSnapshot.exists ? settingsSnapshot.data() : {};
  const deviceSnapshot = await greenhouseRef.collection('devices').get();
  const deviceStates = new Map(deviceSnapshot.docs.map((item) => [item.id, item.data()]));
  const wateringRule = settings.watering ?? { threshold: 30, zones: ['B', 'E'] };
  const profiles = settings.profiles ?? {};
  const slot = Math.floor(Date.now() / (30 * 60 * 1000));
  const quietHours = isWithinSchedule(settings.quiet || '22:00 to 06:00', hour);
  const scheduledLights = isWithinSchedule(settings.lights || '06:00 to 08:00', hour);
  if (zones.empty) throw new Error(`No zones in greenhouses/${GREENHOUSE_ID}/zones`);

  const batch = db.batch();
  for (const doc of zones.docs) {
    const data = doc.data();
    const fields = ['airTemp', 'airHumidity', 'soilMoisture', 'light'];
    if (!fields.every((key) => typeof data[key] === 'number')) {
      console.warn(`Skipping zone ${doc.id}: a reading is missing or not a number`);
      continue;
    }
    const next = nextReadings(doc.id, data, hour);
    const waterOn = deviceStates.get(`${doc.id}_watering`)?.enabled === true;
    const ventsOn = deviceStates.get(`${doc.id}_vents`)?.enabled === true;
    const lightsOn = settings.mode === 'Auto' ? scheduledLights : deviceStates.get(`${doc.id}_growLights`)?.enabled === true;
    const heaterOn = deviceStates.get(`${doc.id}_heater`)?.enabled === true;
    next.soilMoisture = clamp(next.soilMoisture + (waterOn ? 8 : 0), 0, 100);
    next.airTemp = clamp(next.airTemp + (heaterOn ? 2 : 0) - (ventsOn ? 2 : 0), -10, 45);
    next.light = clamp(next.light + (lightsOn ? 5 : 0), 0, 100);
    const updatedAt = FieldValue.serverTimestamp();
    batch.update(doc.ref, { ...next, updatedAt });
    batch.set(greenhouseRef.collection('history').doc(), {
      zoneId: doc.id, ...next, timestamp: updatedAt,
    });

    const profile = profiles[data.crop] ?? { airMin: '18', airMax: '28', humidityMin: '60', humidityMax: '80', soilMin: '30', soilMax: '80' };
    const checks = [
      { type: 'heat', value: next.airTemp, bad: next.airTemp > Number(profile.airMax), title: `Zone ${doc.id} is overheating`, detail: `Air temperature is ${next.airTemp}°; limit is ${profile.airMax}°.` },
      { type: 'dry', value: next.soilMoisture, bad: next.soilMoisture < Number(profile.soilMin), title: `Zone ${doc.id} soil is too dry`, detail: `Soil moisture is ${next.soilMoisture}%; minimum is ${profile.soilMin}%.` },
      { type: 'humidity', value: next.airHumidity, bad: next.airHumidity < Number(profile.humidityMin) || next.airHumidity > Number(profile.humidityMax), title: `Zone ${doc.id} humidity is out of range`, detail: `Air humidity is ${next.airHumidity}%; allowed range is ${profile.humidityMin}–${profile.humidityMax}%.` },
    ];
    for (const check of checks) {
      if (!check.bad) continue;
      const alertId = `sim_${doc.id}_${check.type}_${slot}`;
      batch.set(greenhouseRef.collection('alerts').doc(alertId), {
        zoneId: doc.id, type: check.type, title: check.title, detail: check.detail,
        read: false, createdAt: updatedAt, source: 'sensor-simulator',
      }, { merge: true });
    }

    if (settings.mode === 'Auto') {
      const previousWatering = deviceStates.get(`${doc.id}_watering`);
      const previousVents = deviceStates.get(`${doc.id}_vents`);
      const previousLights = deviceStates.get(`${doc.id}_growLights`);
      const lastChanged = previousWatering?.updatedAt?.toDate?.().getTime?.() ?? 0;
      const cooldownReady = !lastChanged || Date.now() - lastChanged >= Number(wateringRule.wait ?? 30) * 60 * 1000;
      const selectedForWatering = (wateringRule.zones ?? []).includes(doc.id);
      const shouldWater = !quietHours && selectedForWatering
        && next.soilMoisture < Number(profile.soilMin ?? wateringRule.threshold)
        && (previousWatering?.enabled === true || cooldownReady);
      const shouldVent = next.airTemp > Number(profile.airMax);
      const nextDevices = [
        ['watering', shouldWater, previousWatering],
        ['vents', shouldVent, previousVents],
        ['growLights', scheduledLights, previousLights],
      ];
      for (const [device, enabled, previous] of nextDevices) {
        if (previous?.enabled === enabled || (!previous && !enabled)) continue;
        batch.set(greenhouseRef.collection('devices').doc(`${doc.id}_${device}`), {
          zoneId: doc.id, device, enabled, source: 'automation', updatedAt,
        }, { merge: true });
      }
    }
    console.log(`Zone ${doc.id}: ${fields.map((key) => `${key} ${data[key]}→${next[key]}`).join(', ')}`);
  }
  batch.update(greenhouseRef, { lastUpdate: FieldValue.serverTimestamp() });
  await batch.commit();
  console.log(`Updated ${zones.size} zones at Almaty hour ${hour.toFixed(2)}`);
}

function dryRun() {
  const sample = { A: [31, 64, 63, 42], B: [24, 68, 28, 42], C: [21, 70, 70, 40], D: [25, 68, 66, 40], E: [24, 71, 64, 40], F: [22, 66, 65, 40] };
  const hour = almatyHour();
  console.log(`Dry run at Almaty hour ${hour.toFixed(2)}, targets:`, targetsFor(hour));
  for (const [id, [airTemp, airHumidity, soilMoisture, light]] of Object.entries(sample)) {
    console.log(id, nextReadings(id, { airTemp, airHumidity, soilMoisture, light }, hour));
  }
}

if (process.argv.includes('--dry-run')) dryRun();
else run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
