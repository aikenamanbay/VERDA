// Checks the greenhouse rules without Firebase: npm test
// (Node 22.18+ runs the TypeScript model file directly.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { strings, translator } from '../src/i18n/strings.ts';
import {
  allAlerts, automationCommands, defaultSettings, inWindow, parseSettings, reasonText, stampChanges, validateSettings,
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
const [en, ru, kk] = ['en', 'ru', 'kk'].map(translator);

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
  const alerts = allAlerts(zones, defaultSettings, undefined, en);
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
  assert.equal(allAlerts([zone('C', 'Lettuce')], defaultSettings, undefined, en).length, 0);
});

test('a −50% threshold is rejected', () => {
  const bad = { ...defaultSettings, rules: { ...defaultSettings.rules, soilMoistureBelow: -50 } };
  assert.match(validateSettings(bad, en), /0 to 100/);
  const badLimit = parseSettings({ cropProfiles: { Cucumber: { soilMoistureMin: -50 } } });
  assert.match(validateSettings(badLimit, en), /between 0 and 100/);
  assert.equal(validateSettings(defaultSettings, en), null);
});

test('schedule windows can cross midnight', () => {
  assert.equal(inWindow('22:00 to 06:00', new Date(2026, 0, 1, 23, 0)), true);
  assert.equal(inWindow('22:00 to 06:00', new Date(2026, 0, 1, 12, 0)), false);
  assert.equal(validateSettings({ ...defaultSettings, schedule: { growLights: '6 am', noWatering: '22:00 to 06:00' } }, en) !== null, true);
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

test('every text has a Russian and a Kazakh version with the same {parameters}', () => {
  const names = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort().join();
  for (const [key, translations] of Object.entries(strings)) {
    assert.equal(translations.length, 2, key);
    for (const text of translations) for (const form of text.split('|')) assert.equal(names(form), names(key), `${key} → ${form}`);
    if (key.includes('|')) assert.equal(translations[0].split('|').length, 3, `Russian needs 3 forms: ${key}`);
  }
});

test('plurals follow each language', () => {
  const beds = '{n} bed needs you|{n} beds need you';
  assert.deepEqual([1, 2].map((n) => en(beds, { n })), ['1 bed needs you', '2 beds need you']);
  assert.deepEqual([1, 2, 5, 11, 21].map((n) => ru(beds, { n })),
    ['1 грядка ждёт вас', '2 грядки ждут вас', '5 грядок ждут вас', '11 грядок ждут вас', '21 грядка ждёт вас']);
  assert.equal(kk(beds, { n: 3 }), '3 жүйек сізді күтуде');
});

test('alerts and the English device log are shown in the chosen language', () => {
  const hot = allAlerts([zone('A', 'Tomato', { airTemp: 45 })], defaultSettings, undefined, ru)[0];
  assert.equal(hot.title, 'Зона A перегревается');
  assert.equal(hot.detail, '45°, лимит 28°. Откройте форточки.');
  assert.equal(reasonText('Soil 20% < 30% in Zone B', ru), 'Почва 20% < 30% в зоне B');
  assert.equal(reasonText('Soil 20% < 30% in Zone B', en), 'Soil 20% < 30% in Zone B');
  assert.equal(reasonText('something new', kk), 'something new');
});
