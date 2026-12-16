// Checks the greenhouse rules without Firebase: npm test
// (Node 22.18+ runs the TypeScript model file directly.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  allAlerts, automationCommands, defaultSettings, inWindow, parseSettings, stampChanges, validateSettings,
} from '../src/data/model.ts';

const zone = (id, crop, values = {}) => ({
  id, name: `Zone ${id}`, crop, plantCount: 10, airTemp: 22, airHumidity: 70, soilMoisture: 60, light: 30, updatedAt: null, ...values,
});
const device = (id, type, values = {}) => ({
  id, type, zoneIds: [], isOn: false, updatedAt: null, updatedBy: null, source: null, runUntil: null, lastRunAt: null, ...values,
});
const devices = (extra = {}) => ({
  'irrigation-B': device('irrigation-B', 'irrigation'),
  'irrigation-E': device('irrigation-E', 'irrigation'),
  'irrigation-A': device('irrigation-A', 'irrigation'),
  'roof-vents': device('roof-vents', 'ventilation'),
  ...extra,
});
const noon = new Date(2026, 11, 8, 12, 0);

test('20% soil in a rule zone at a 30% threshold starts watering for the rule minutes', () => {
  const commands = automationCommands([zone('B', 'Cucumber', { soilMoisture: 20 })], devices(), defaultSettings, noon);
  assert.deepEqual(commands.map((c) => [c.deviceId, c.isOn, c.runMinutes]), [['irrigation-B', true, 2]]);
});

test('a zone that is not in the rule is not watered', () => {
  assert.equal(automationCommands([zone('A', 'Tomato', { soilMoisture: 20 })], devices(), defaultSettings, noon).length, 0);
});

test('watering stops when its time is over, and waits before the next run', () => {
  const running = devices({ 'irrigation-B': device('irrigation-B', 'irrigation', { isOn: true, source: 'auto', runUntil: new Date(noon.getTime() - 1000), lastRunAt: new Date(noon.getTime() - 120_000) }) });
  const stop = automationCommands([zone('B', 'Cucumber', { soilMoisture: 25 })], running, defaultSettings, noon);
  assert.deepEqual(stop.map((c) => [c.deviceId, c.isOn]), [['irrigation-B', false]]);
  const justRan = devices({ 'irrigation-B': device('irrigation-B', 'irrigation', { lastRunAt: new Date(noon.getTime() - 10 * 60_000) }) });
  assert.equal(automationCommands([zone('B', 'Cucumber', { soilMoisture: 25 })], justRan, defaultSettings, noon).length, 0, 'waits 30 min');
  const later = devices({ 'irrigation-B': device('irrigation-B', 'irrigation', { lastRunAt: new Date(noon.getTime() - 33 * 60_000) }) });
  assert.equal(automationCommands([zone('B', 'Cucumber', { soilMoisture: 25 })], later, defaultSettings, noon)[0].isOn, true, 'runs again after 2 + 30 min');
});

test('no watering in the quiet hours (22:00 to 06:00)', () => {
  const night = new Date(2026, 11, 8, 23, 30);
  assert.equal(automationCommands([zone('B', 'Cucumber', { soilMoisture: 20 })], devices(), defaultSettings, night).length, 0);
});

test('a new threshold from Settings is used at once', () => {
  const settings = { ...defaultSettings, rules: { ...defaultSettings.rules, soilMoistureBelow: 15 } };
  assert.equal(automationCommands([zone('B', 'Cucumber', { soilMoisture: 20 })], devices(), settings, noon).length, 0);
});

test('45 °C opens the vents and raises a heat alert with the right zone', () => {
  const zones = [zone('A', 'Tomato', { airTemp: 45 }), zone('B', 'Cucumber')];
  const commands = automationCommands(zones, devices(), defaultSettings, noon);
  assert.deepEqual(commands.map((c) => [c.deviceId, c.isOn]), [['roof-vents', true]]);
  const alerts = allAlerts(zones, defaultSettings);
  assert.equal(alerts[0].zoneId, 'A');
  assert.equal(alerts[0].kind, 'heat');
  assert.match(alerts[0].detail, /45°, limit 28°/);
});

test('vents opened by the rule close when every bed is 2° under its limit', () => {
  const open = devices({ 'roof-vents': device('roof-vents', 'ventilation', { isOn: true, source: 'auto' }) });
  assert.deepEqual(automationCommands([zone('A', 'Tomato', { airTemp: 25 })], open, defaultSettings, noon).map((c) => c.isOn), [false]);
  assert.equal(automationCommands([zone('A', 'Tomato', { airTemp: 27 })], open, defaultSettings, noon).length, 0);
});

test('values inside the limits give no alerts', () => {
  assert.equal(allAlerts([zone('C', 'Lettuce')], defaultSettings).length, 0);
});

test('a −50% threshold is rejected', () => {
  const bad = { ...defaultSettings, rules: { ...defaultSettings.rules, soilMoistureBelow: -50 } };
  assert.match(validateSettings(bad), /0 to 100/);
  const badLimit = parseSettings({ cropProfiles: { Cucumber: { soilMoistureMin: -50 } } });
  assert.match(validateSettings(badLimit), /between 0 and 100/);
  assert.equal(validateSettings(defaultSettings), null);
});

test('schedule windows can cross midnight', () => {
  assert.equal(inWindow('22:00 to 06:00', new Date(2026, 0, 1, 23, 0)), true);
  assert.equal(inWindow('22:00 to 06:00', new Date(2026, 0, 1, 12, 0)), false);
  assert.equal(validateSettings({ ...defaultSettings, schedule: { growLights: '6 am', noWatering: '22:00 to 06:00' } }) !== null, true);
});

test('the Week 3 settings layout is still read', () => {
  const s = parseSettings({ units: 'Celsius', cropProfiles: { Cucumber: { airTempMax: 28 }, rules: { soilMoistureBelow: 25, zoneIds: ['B'] }, schedule: { growLights: '07:00 to 09:00' } } });
  assert.equal(s.rules.soilMoistureBelow, 25);
  assert.equal(s.schedule.growLights, '07:00 to 09:00');
});

test('a value edited by hand in the console gets a fresh update time; the simulator time is kept', () => {
  const [noon, later] = [new Date('2026-12-10T12:00:00Z'), new Date('2026-12-10T12:05:00Z')];
  const now = new Date('2026-12-10T15:00:00Z');
  const before = [zone('A', 'Tomato', { updatedAt: noon })];
  const edited = stampChanges(before, [zone('A', 'Tomato', { airTemp: 40, updatedAt: noon })], now);
  assert.equal(edited[0].updatedAt, now);
  // the next snapshot without changes keeps that time
  assert.equal(stampChanges(edited, [zone('A', 'Tomato', { airTemp: 40, updatedAt: noon })], later)[0].updatedAt, now);
  // a simulator write brings its own newer time
  assert.equal(stampChanges(before, [zone('A', 'Tomato', { airTemp: 23, updatedAt: later })], now)[0].updatedAt, later);
  // nothing changed: the time stays
  assert.equal(stampChanges(before, [zone('A', 'Tomato', { updatedAt: noon })], now)[0].updatedAt, noon);
});

test('a shared vent stays closed while another bed is too cold', () => {
  const zones = [zone('A', 'Tomato', { airTemp: 45 }), zone('C', 'Lettuce', { airTemp: 5 })];
  assert.equal(automationCommands(zones, devices(), defaultSettings, noon).length, 0);
});
