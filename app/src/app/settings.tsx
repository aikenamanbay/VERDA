import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { defaultLimits as defaults, useVerdaDemo, type Crop, type ZoneId } from '@/components/verda-demo';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { cloudErrorMessage, fetchGreenhouseSettings, saveGreenhouseSettings, type GreenhouseLimits } from '@/data';

const crops = ['Tomato', 'Cucumber', 'Lettuce'] as const;
const otherCrops = ['Potato', 'Pepper', 'Carrot'] as const;
const units = ['Celsius', 'Fahrenheit'] as const;
const limits = [
  { label: 'Air temperature', key: 'airMin', end: 'airMax' },
  { label: 'Air humidity', key: 'humidityMin', end: 'humidityMax' },
  { label: 'Soil moisture, min', key: 'soilMin' },
  { label: 'Soil moisture, max', key: 'soilMax' },
] as const;

function ScheduleRange({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [start, end = ''] = value.split(' to ');
  return (
    <View style={styles.scheduleRange}>
      <TextInput accessibilityLabel={`${label}, start time`} style={styles.scheduleTime}
        value={start} onChangeText={(time) => onChange(`${time} to ${end}`)} maxLength={5} />
      <Text style={ui.note}>to</Text>
      <TextInput accessibilityLabel={`${label}, end time`} style={styles.scheduleTime}
        value={end} onChangeText={(time) => onChange(`${start} to ${time}`)} maxLength={5} />
    </View>
  );
}

type Unit = (typeof units)[number];
type Limits = typeof defaults;
type LimitKey = keyof Limits;

function temperature(value: string, unit: Unit) {
  if (!value.trim() || !Number.isFinite(Number(value))) return value;
  const number = Number(value);
  return String(Math.round((unit === 'Fahrenheit' ? number * 1.8 + 32 : (number - 32) / 1.8) * 10) / 10);
}

function convertProfile(profile: Limits, to: Unit): Limits {
  return { ...profile, airMin: temperature(profile.airMin, to), airMax: temperature(profile.airMax, to) };
}

export default function SettingsScreen() {
  const { rule, setRule, settings, setSettings, mode, setMode } = useVerdaDemo();
  const [crop, setCrop] = useState<Crop>('Cucumber');
  const [profiles, setProfiles] = useState<Partial<Record<Crop, Limits>>>(() => {
    const initial = { ...settings.profiles, Cucumber: { ...(settings.profiles.Cucumber ?? defaults), soilMin: String(rule.threshold) } };
    if (settings.unit === 'Fahrenheit') {
      for (const key of Object.keys(initial) as Crop[]) {
        const profile = initial[key];
        if (profile) initial[key] = convertProfile(profile, 'Fahrenheit');
      }
    }
    return initial;
  });
  const [lights, setLights] = useState(settings.lights);
  const [quiet, setQuiet] = useState(settings.quiet);
  const [unit, setUnit] = useState(settings.unit);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const current = profiles[crop] ?? (unit === 'Fahrenheit' ? convertProfile(defaults, unit) : defaults);

  useEffect(() => {
    let active = true;
    fetchGreenhouseSettings().then((saved) => {
      if (!active || !saved?.profiles) return;
      const nextProfiles = { ...saved.profiles } as Partial<Record<Crop, Limits>>;
      if (saved.unit === 'Fahrenheit') {
        for (const key of Object.keys(nextProfiles) as Crop[]) {
          const profile = nextProfiles[key];
          if (profile) nextProfiles[key] = convertProfile(profile, 'Fahrenheit');
        }
      }
      setProfiles(nextProfiles);
      if (saved.lights) setLights(saved.lights);
      if (saved.quiet) setQuiet(saved.quiet);
      if (saved.unit) setUnit(saved.unit);
      if (saved.watering) setRule({ ...saved.watering, zones: saved.watering.zones as ZoneId[] });
      if (saved.mode === 'Manual' || saved.mode === 'Auto') setMode(saved.mode);
    }).catch((cause) => {
      if (active) setMessage(cloudErrorMessage(cause));
    });
    return () => { active = false; };
  }, [setMode, setRule]);

  function changeUnit(next: Unit) {
    if (next === unit) return;
    const changed = { ...profiles };
    for (const key of Object.keys(changed) as Crop[]) {
      const profile = changed[key];
      if (profile) changed[key] = convertProfile(profile, next);
    }
    setProfiles(changed);
    setUnit(next);
    setMessage('');
  }

  function editLimit(key: LimitKey, value: string) {
    const number = value.replace(',', '.');
    const pattern = key.startsWith('air') ? /^-?\d*(\.\d*)?$/ : /^\d*(\.\d*)?$/;
    if (!pattern.test(number)) return;
    setProfiles({ ...profiles, [crop]: { ...current, [key]: number } });
    setMessage('');
  }

  function numberField(key: LimitKey, label: string) {
    const isTemperature = key.startsWith('air');
    const isRange = isTemperature || key.startsWith('humidity');
    return (
      <View style={[styles.numberField, isRange && styles.rangeField]}>
        <TextInput accessibilityLabel={label} value={current[key]} keyboardType="decimal-pad" maxLength={7}
          onChangeText={(value) => editLimit(key, value)} style={[styles.number, isRange && styles.rangeNumber]} />
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <TextInput editable={false} value={isTemperature ? (unit === 'Celsius' ? '°C' : '°F') : '%'}
            style={[styles.number, styles.numberUnit, isRange && styles.rangeUnit]} />
        </View>
      </View>
    );
  }

  async function save() {
    const validRange = (low: string, high: string, bounds?: [number, number]) => {
      const min = Number(low);
      const max = Number(high);
      return !!low.trim() && !!high.trim() && Number.isFinite(min) && Number.isFinite(max) && min <= max &&
        (!bounds || (min >= bounds[0] && max <= bounds[1]));
    };
    const temperatureBounds: [number, number] = unit === 'Fahrenheit' ? [-4, 140] : [-20, 60];
    const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    const validSchedule = (value: string) => {
      const [start, end] = value.split(' to ');
      return !!start && !!end && validTime(start) && validTime(end) && start !== end;
    };
    if (Object.values(profiles).some((profile) => !profile || !validRange(profile.airMin, profile.airMax, temperatureBounds) ||
      !validRange(profile.humidityMin, profile.humidityMax, [0, 100]) ||
      !validRange(profile.soilMin, profile.soilMax, [0, 100])) ||
      !validSchedule(lights) || !validSchedule(quiet)) {
      setMessage('Check the ranges and schedules. Temperature, humidity and soil limits must be valid; times must use HH:MM.');
      return;
    }
    const canonical = { ...profiles };
    if (unit === 'Fahrenheit') {
      for (const key of Object.keys(canonical) as Crop[]) {
        const profile = canonical[key];
        if (profile) canonical[key] = convertProfile(profile, 'Celsius');
      }
    }
    canonical.Cucumber = canonical.Cucumber ?? defaults;
    const nextRule = { ...rule, threshold: Number(canonical.Cucumber.soilMin) };
    setSaving(true);
    setMessage('');
    try {
      await saveGreenhouseSettings({
        profiles: canonical as GreenhouseLimits['profiles'],
        lights,
        quiet,
        unit,
        watering: nextRule,
        mode,
      });
      setRule(nextRule);
      setSettings({ profiles: canonical, lights, quiet, unit });
      setMessage('Settings saved to Firebase');
    } catch (cause) {
      setMessage(cloudErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <VerdaSheet title="Settings" subtitle="Limits, schedule and units"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/profile')}>
      <Segments items={crops} value={crop} onChange={(next) => { setCrop(next); setMessage(''); }} />
      <Segments items={otherCrops} value={crop} onChange={(next) => { setCrop(next); setMessage(''); }} />
      <View style={ui.card}>
        {limits.map((item, index) => (
          <View key={item.key} style={[ui.row, index > 0 && ui.divider]}>
            <Text style={[ui.title, ui.copy]}>{item.label}</Text>
            <View style={[styles.limits, 'end' in item && styles.range]}>
              {numberField(item.key, 'end' in item ? `${item.label}, minimum` : item.label)}
              {'end' in item && <>
                <Text style={ui.note}>to</Text>
                {numberField(item.end, `${item.label}, maximum`)}
              </>}
            </View>
          </View>
        ))}
      </View>
      <Text style={ui.heading}>Schedule</Text>
      <View style={ui.card}>
        <View style={ui.row}><Text style={[ui.title, ui.copy]}>Grow lights</Text>
          <ScheduleRange label="Grow lights" value={lights} onChange={setLights} />
        </View>
        <View style={[ui.row, ui.divider]}><Text style={[ui.title, ui.copy]}>No watering</Text>
          <ScheduleRange label="No watering" value={quiet} onChange={setQuiet} />
        </View>
      </View>
      <Text style={ui.heading}>Units</Text>
      <Segments items={units} value={unit} onChange={changeUnit} />
      {message !== '' && <Text accessibilityRole="alert" style={[ui.title, message !== 'Settings saved to Firebase' && styles.error]}>{message}</Text>}
      <Button label={saving ? "Saving…" : "Save settings"} onPress={() => { void save(); }} />
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  scheduleRange: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scheduleTime: { width: 60, textAlign: 'center', paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#E1E7E0', backgroundColor: palette.cream, color: palette.forest, fontFamily: 'Onest', fontSize: 15 },
  limits: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  numberField: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 6, borderRadius: 10, backgroundColor: palette.cream },
  number: { minWidth: 28, paddingVertical: 8, paddingHorizontal: 2, textAlign: 'right', fontFamily: 'Onest', color: palette.forest, fontSize: 15, lineHeight: 20 },
  range: { width: 152, gap: 6, justifyContent: 'space-between' },
  rangeField: { width: 65, paddingHorizontal: 3 },
  rangeNumber: { width: 36, minWidth: 0, paddingHorizontal: 0 },
  numberUnit: { minWidth: 0, paddingHorizontal: 0, textAlign: 'left' },
  rangeUnit: { width: 21 },
  error: { color: palette.error },
});
