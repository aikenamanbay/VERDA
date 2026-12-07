// Helpers for the defense demo and for testing on the VERDA test greenhouse.
//
//   export FIREBASE_SERVICE_ACCOUNT_FILE=../../<key>.json
//   node demo.mjs status                  # readings, devices, mode, pause flag
//   node demo.mjs save                    # remember current readings, devices, settings and mode (demo-backup.json)
//   node demo.mjs pause | resume          # stop / restart the simulator's own drift (device effects still apply)
//   node demo.mjs set B soilMoisture 20   # same as editing the field in Firebase Console
//   node demo.mjs set A airTemp 45
//   node demo.mjs restore                 # put back what `save` remembered, devices as they were, untick new checklists
//
// The same changes can be made by hand in Firebase Console → Firestore Database.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { connect } from './simulate.mjs';

const GREENHOUSE_ID = process.env.GREENHOUSE_ID || 'verda-demo';
const BACKUP = new URL('./demo-backup.json', import.meta.url);
const [command, ...args] = process.argv.slice(2);

const { db, FieldValue } = await connect();
const gh = db.collection('greenhouses').doc(GREENHOUSE_ID);

async function snapshot() {
  const [g, zones, devices, settings, checklist] = await Promise.all([
    gh.get(), gh.collection('zones').get(), gh.collection('devices').get(), gh.collection('settings').doc('main').get(), gh.collection('checklist').get(),
  ]);
  const pick = (d, keys) => Object.fromEntries(keys.filter((k) => k in d).map((k) => [k, d[k]]));
  return {
    mode: g.data()?.mode ?? 'manual',
    simulatorPaused: g.data()?.simulatorPaused === true,
    zones: Object.fromEntries(zones.docs.map((d) => [d.id, pick(d.data(), ['airTemp', 'airHumidity', 'soilMoisture', 'light'])])),
    devices: Object.fromEntries(devices.docs.map((d) => [d.id, d.data().isOn === true])),
    settings: settings.data() ?? null,
    checklists: checklist.docs.map((d) => d.id),
  };
}

switch (command) {
  case 'status': {
    const s = await snapshot();
    console.log(`mode: ${s.mode}   simulatorPaused: ${s.simulatorPaused}`);
    for (const [id, z] of Object.entries(s.zones)) console.log(`  ${id}: ${z.airTemp}°  air ${z.airHumidity}%  soil ${z.soilMoisture}%  light ${z.light}`);
    console.log('  devices on:', Object.entries(s.devices).filter(([, on]) => on).map(([id]) => id).join(', ') || 'none');
    console.log('  rule:', JSON.stringify(s.settings?.rules), ' checklists:', s.checklists.join(', ') || 'none');
    break;
  }
  case 'save': {
    const s = await snapshot();
    writeFileSync(BACKUP, JSON.stringify(s, null, 2));
    console.log('Saved to tools/sensor-simulator/demo-backup.json');
    break;
  }
  case 'pause':
  case 'resume':
    await gh.update({ simulatorPaused: command === 'pause' });
    console.log(command === 'pause' ? 'Simulator paused: readings stay where you put them.' : 'Simulator resumed.');
    break;
  case 'set': {
    const [zone, field, value] = args;
    if (!zone || !['airTemp', 'airHumidity', 'soilMoisture', 'light'].includes(field) || !Number.isFinite(Number(value)))
      throw new Error('Usage: node demo.mjs set <A-F> <airTemp|airHumidity|soilMoisture|light> <number>');
    await gh.collection('zones').doc(zone).update({ [field]: Number(value), updatedAt: FieldValue.serverTimestamp() });
    console.log(`Zone ${zone}: ${field} = ${value}`);
    break;
  }
  case 'restore': {
    if (!existsSync(BACKUP)) throw new Error('Run `node demo.mjs save` first.');
    const s = JSON.parse(readFileSync(BACKUP, 'utf8'));
    const batch = db.batch();
    batch.update(gh, { mode: s.mode, simulatorPaused: s.simulatorPaused });
    for (const [id, z] of Object.entries(s.zones)) batch.update(gh.collection('zones').doc(id), { ...z, updatedAt: FieldValue.serverTimestamp() });
    for (const [id, on] of Object.entries(s.devices)) batch.update(gh.collection('devices').doc(id), { isOn: on, source: 'manual', runUntil: null });
    if (s.settings) batch.set(gh.collection('settings').doc('main'), s.settings);
    // Cold Night checklists ticked during the test are unticked, so the demo can show the flow again.
    for (const d of (await gh.collection('checklist').get()).docs)
      if (!s.checklists.includes(d.id)) batch.update(d.ref, { seedlingsCovered: false, coveredAt: null });
    await batch.commit();
    console.log('Restored readings, devices, settings and mode from demo-backup.json.');
    break;
  }
  default:
    console.log('Commands: status | save | pause | resume | set <zone> <field> <value> | restore');
}
process.exit(0);
