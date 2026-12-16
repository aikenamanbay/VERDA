// Checks the simulator without Firebase: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { autoCommands, coldestHour, forecastFor, nextReadings, nightDate } from './simulate.mjs';

test('the coming night is named by its morning, before and after midnight', () => {
  assert.equal(nightDate(new Date('2026-12-16T15:00:00Z')), '2026-12-17'); // 20:00 in Almaty
  assert.equal(nightDate(new Date('2026-12-16T20:00:00Z')), '2026-12-17'); // 01:00
  assert.equal(nightDate(new Date('2026-12-17T05:00:00Z')), '2026-12-18'); // 10:00
});

test('the coldest hour is taken from tonight only', () => {
  const hourly = { time: ['2026-12-16T05:00', '2026-12-16T22:00', '2026-12-17T04:00', '2026-12-17T23:00'], temperature_2m: [-20, -3, -7, -15] };
  assert.deepEqual(coldestHour(hourly, new Date('2026-12-16T15:00:00Z')), { temp: -7, time: '2026-12-17T04:00' });
});

test('a −2° night puts beds A and D at risk', () => {
  assert.deepEqual(forecastFor(-2, '04:00', 'test').riskZones, ['A', 'D']);
});

test('watering raises soil moisture and open vents cool the air', () => {
  const now = { airTemp: 45, airHumidity: 60, soilMoisture: 20, light: 30 };
  const next = nextReadings('A', now, 12, { watering: true, vents: true }, { scale: 1 / 6, drift: false });
  assert.ok(next.soilMoisture > 20);
  assert.ok(next.airTemp < 45);
});

test('Auto waters a dry bed of the rule by day and not in the quiet hours', () => {
  const zones = [{ id: 'B', crop: 'Cucumber', airTemp: 22, soilMoisture: 20 }];
  const devices = { 'irrigation-B': { id: 'irrigation-B', isOn: false } };
  assert.equal(autoCommands(zones, devices, {}, 12)[0].isOn, true);
  assert.equal(autoCommands(zones, devices, {}, 23).length, 0);
});
