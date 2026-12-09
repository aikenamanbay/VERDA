// Prepares the VERDA test greenhouse for Weeks 4–6. Safe to run more than once.
//  • devices: one watering valve per bed (irrigation-A…F), plus vents, grow lights, frost heater
//  • settings/main: limits per crop, watering rule, schedule, units (moves the Week 3 nested layout)
//  • forecast/tonight: a test frost forecast for tonight (Cold Night)
//  • history: hourly readings for the last 7 days, with a dry spell in Zone B (scenario 4)
// It never deletes documents and never touches readings in zones/ (use demo.mjs for that).
//
//   FIREBASE_SERVICE_ACCOUNT_FILE=../../<key>.json node seed.mjs
//   ... node seed.mjs --dry-run     # show what would be written
import { connect } from './simulate.mjs';

const GREENHOUSE_ID = process.env.GREENHOUSE_ID || 'verda-demo';
const DRY = process.argv.includes('--dry-run');
const zones = ['A', 'B', 'C', 'D', 'E', 'F'];

const limits = (airTempMin, airTempMax, soilMoistureMin, soilMoistureMax, humidityMin = 55, humidityMax = 85) =>
  ({ airTempMin, airTempMax, humidityMin, humidityMax, soilMoistureMin, soilMoistureMax });
const cropProfiles = {
  Tomato: limits(16, 30, 30, 80),
  Cucumber: limits(18, 28, 30, 80),
  Lettuce: limits(10, 24, 35, 85),
  Potato: limits(12, 28, 30, 80),
  Pepper: limits(18, 30, 30, 80),
  Carrot: limits(10, 26, 30, 80),
};

/** YYYY-MM-DD in Almaty. */
function almatyDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty' }).format(date);
}

function historyReading(zone, ts) {
  const hour = (ts.getUTCHours() + 5) % 24; // Almaty is UTC+5
  const daily = Math.cos(((hour - 14) / 24) * 2 * Math.PI);
  const daylight = hour >= 6 && hour <= 20 ? Math.sin((Math.PI * (hour - 6)) / 14) : 0;
  const offset = { A: 4, B: 0, C: -3, D: 1, E: 0, F: -2 }[zone];
  const hoursAgo = (Date.now() - ts.getTime()) / 3_600_000;
  let soil = 62 - ((hoursAgo * 7) % 24) / 2; // slow drying between waterings
  if (zone === 'B') {
    // Scenario 4: Zone B dries out 4–2 days ago (lowest ~19%), then is watered.
    if (hoursAgo <= 120 && hoursAgo > 48) soil = Math.max(19, 44 - (120 - hoursAgo) * 0.4);
    else if (hoursAgo <= 48) soil = 58 - ((48 - hoursAgo) % 24) / 3;
  }
  const r = (value, size) => Math.round((value + (Math.random() * 2 - 1) * size) * 10) / 10;
  return {
    zoneId: zone, ts,
    airTemp: r(20.5 + 6.5 * daily + offset, 0.6),
    airHumidity: Math.round(r(70 - 8 * daily, 1.5)),
    soilMoisture: Math.round(r(soil, 1)),
    light: Math.round(r(45 * daylight, 1.5)),
  };
}

async function main() {
  const { db, Timestamp } = DRY ? { db: null } : await connect();
  const ghRef = db?.collection('greenhouses').doc(GREENHOUSE_ID);
  const writes = [];
  const set = (ref, data, merge = true) => writes.push({ ref, data, merge });

  // Devices: new ones start off; existing ones keep their on/off state.
  const existing = DRY ? new Set() : new Set((await ghRef.collection('devices').get()).docs.map((d) => d.id));
  const device = (id, type, zoneIds) => set(ghRef?.collection('devices').doc(id), {
    type, zoneIds, ...(existing.has(id) ? {} : { isOn: false, source: 'manual', runUntil: null, lastRunAt: null }),
  });
  for (const zone of zones) device(`irrigation-${zone}`, 'irrigation', [zone]);
  device('roof-vents', 'ventilation', zones);
  device('grow-lights', 'growLights', zones);
  device('frost-heater', 'frostHeater', zones);

  // Settings (replaces the Week 3 document that had schedule and rules inside cropProfiles)
  const old = DRY ? {} : (await ghRef.collection('settings').doc('main').get()).data() ?? {};
  const oldRules = old.rules ?? old.cropProfiles?.rules ?? {};
  const oldSchedule = old.schedule ?? old.cropProfiles?.schedule ?? {};
  set(ghRef?.collection('settings').doc('main'), {
    units: old.units === 'Fahrenheit' ? 'Fahrenheit' : 'Celsius',
    cropProfiles,
    schedule: { growLights: oldSchedule.growLights ?? '06:00 to 08:00', noWatering: oldSchedule.noWatering ?? '22:00 to 06:00' },
    rules: {
      soilMoistureBelow: oldRules.soilMoistureBelow ?? 30, waterMinutes: oldRules.waterMinutes ?? 2,
      waitMinutes: oldRules.waitMinutes ?? 30, zoneIds: oldRules.zoneIds ?? ['B', 'E'],
    },
    pushAlerts: old.pushAlerts !== false,
  }, false);

  // Greenhouse: start in Manual with the simulator running
  const gh = DRY ? {} : (await ghRef.get()).data() ?? {};
  set(ghRef, { mode: gh.mode === 'auto' ? 'auto' : 'manual', simulatorPaused: false });

  // Test frost forecast for tonight
  set(ghRef?.collection('forecast').doc('tonight'), {
    forecastDate: almatyDate(), outdoorLow: -2, lowAt: '04:00', riskZones: ['A', 'D'],
    zoneLows: { A: 2, B: 4, C: 5, D: 2, E: 4, F: 5 }, source: 'test forecast',
  }, false);

  // Hourly history for the last 7 days
  const now = Date.now();
  const start = Math.floor(now / 3_600_000) * 3_600_000 - 7 * 24 * 3_600_000;
  let count = 0;
  for (let t = start; t <= now; t += 3_600_000) {
    for (const zone of zones) {
      const ts = new Date(t);
      const reading = historyReading(zone, ts);
      const id = `seed-${zone}-${ts.toISOString().slice(0, 13).replace(/[-:]/g, '')}Z`;
      set(ghRef?.collection('history').doc(id), { ...reading, ts: DRY ? ts : Timestamp.fromDate(ts) }, false);
      count++;
    }
  }

  if (DRY) {
    console.log(`Would write ${writes.length} documents (${count} history). Sample:`, writes.slice(-3).map((w) => w.data));
    const b = writes.filter((w) => w.data.zoneId === 'B').map((w) => w.data.soilMoisture);
    console.log('Zone B soil min', Math.min(...b));
    return;
  }
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch();
    for (const w of writes.slice(i, i + 400)) batch.set(w.ref, w.data, { merge: w.merge });
    await batch.commit();
  }
  console.log(`Wrote ${writes.length} documents to greenhouses/${GREENHOUSE_ID} (${count} history readings).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
