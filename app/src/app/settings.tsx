import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { fromDisplayTemp, toDisplayTemp, useGreenhouse, type Crop, type Limits as SavedLimits, type Settings } from '@/data';
import { useLanguage } from '@/i18n';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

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
  const { t } = useLanguage();
  const [start, end = ''] = value.split(' to ');
  return (
    <View style={styles.scheduleRange}>
      <TextInput accessibilityLabel={t('{label}, start time', { label })} style={styles.scheduleTime}
        value={start} onChangeText={(time) => onChange(`${time} to ${end}`)} maxLength={5} />
      <Text style={ui.note}>{t('to')}</Text>
      <TextInput accessibilityLabel={t('{label}, end time', { label })} style={styles.scheduleTime}
        value={end} onChangeText={(time) => onChange(`${start} to ${time}`)} maxLength={5} />
    </View>
  );
}

type Unit = (typeof units)[number];
type Limits = { airMin: string; airMax: string; humidityMin: string; humidityMax: string; soilMin: string; soilMax: string };
type LimitKey = keyof Limits;

/** Saved limits (°C numbers) → text fields in the chosen unit. */
function toFields(limits: SavedLimits, unit: Unit): Limits {
  return {
    airMin: String(toDisplayTemp(limits.airTempMin, unit)), airMax: String(toDisplayTemp(limits.airTempMax, unit)),
    humidityMin: String(limits.humidityMin), humidityMax: String(limits.humidityMax),
    soilMin: String(limits.soilMoistureMin), soilMax: String(limits.soilMoistureMax),
  };
}

/** Text fields → saved limits in °C. Empty or broken text becomes NaN and is rejected by validation. */
function fromFields(fields: Limits, unit: Unit): SavedLimits {
  const n = (value: string) => (value.trim() === '' ? NaN : Number(value));
  return {
    airTempMin: fromDisplayTemp(n(fields.airMin), unit), airTempMax: fromDisplayTemp(n(fields.airMax), unit),
    humidityMin: n(fields.humidityMin), humidityMax: n(fields.humidityMax),
    soilMoistureMin: n(fields.soilMin), soilMoistureMax: n(fields.soilMax),
  };
}

function temperature(value: string, unit: Unit) {
  if (!value.trim() || !Number.isFinite(Number(value))) return value;
  const number = Number(value);
  return String(Math.round((unit === 'Fahrenheit' ? number * 1.8 + 32 : (number - 32) / 1.8) * 10) / 10);
}

function convertProfile(profile: Limits, to: Unit): Limits {
  return { ...profile, airMin: temperature(profile.airMin, to), airMax: temperature(profile.airMax, to) };
}

export default function SettingsScreen() {
  const { t } = useLanguage();
  const { settings, saveSettings } = useGreenhouse();
  const [crop, setCrop] = useState<Crop>('Cucumber');
  const [profiles, setProfiles] = useState(() => Object.fromEntries(
    (Object.keys(settings.cropProfiles) as Crop[]).map((key) => [key, toFields(settings.cropProfiles[key], settings.units)]),
  ) as Record<Crop, Limits>);
  const [lights, setLights] = useState(settings.schedule.growLights);
  const [quiet, setQuiet] = useState(settings.schedule.noWatering);
  const [unit, setUnit] = useState<Unit>(settings.units);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waterBelow, setWaterBelow] = useState(String(settings.rules.soilMoistureBelow));
  const current = profiles[crop];

  function changeUnit(next: Unit) {
    if (next === unit) return;
    const changed = { ...profiles };
    for (const key of Object.keys(changed) as Crop[]) changed[key] = convertProfile(changed[key], next);
    setProfiles(changed);
    setUnit(next);
    setMessage('');
  }

  function editLimit(key: LimitKey, value: string) {
    const number = value.replace(',', '.');
    const pattern = /^-?\d*(\.\d*)?$/; // minus is allowed so wrong values reach validation and get a clear message
    if (!pattern.test(number)) return;
    setProfiles({ ...profiles, [crop]: { ...current, [key]: number } });
    setMessage('');
  }

  function numberField(key: LimitKey, label: string) {
    const isTemperature = key.startsWith('air');
    const isRange = isTemperature || key.startsWith('humidity');
    return (
      <View style={[styles.numberField, isRange && styles.rangeField]}>
        <TextInput accessibilityLabel={label} value={current[key]} keyboardType="numbers-and-punctuation" maxLength={7}
          onChangeText={(value) => editLimit(key, value)} style={[styles.number, isRange && styles.rangeNumber]} />
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <TextInput editable={false} value={isTemperature ? (unit === 'Celsius' ? '°C' : '°F') : '%'}
            style={[styles.number, styles.numberUnit, isRange && styles.rangeUnit]} />
        </View>
      </View>
    );
  }

  async function save() {
    const next: Settings = {
      ...settings,
      units: unit,
      cropProfiles: Object.fromEntries((Object.keys(profiles) as Crop[]).map((key) => [key, fromFields(profiles[key], unit)])) as Settings['cropProfiles'],
      schedule: { growLights: lights.trim(), noWatering: quiet.trim() },
      rules: { ...settings.rules, soilMoistureBelow: waterBelow.trim() === '' ? NaN : Number(waterBelow) },
    };
    setBusy(true);
    setSaved(false);
    try {
      // saveSettings validates first; a rejected value (for example −50%) is never written,
      // so the automation keeps using the previous limits.
      await saveSettings(next);
      setSaved(true);
      setMessage(t('New limits are live'));
    } catch (cause) {
      setMessage(`${cause instanceof Error ? cause.message : t('Could not save.')} ${t('Nothing was changed.')}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <VerdaSheet title={t('Settings')} subtitle={t('Limits, schedule and units')}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/profile')}>
      <Segments items={crops} labels={(item) => t(item)} value={crop} onChange={(next) => { setCrop(next); setMessage(''); }} />
      <Segments items={otherCrops} labels={(item) => t(item)} value={crop} onChange={(next) => { setCrop(next); setMessage(''); }} />
      <View style={ui.card}>
        {limits.map((item, index) => (
          <View key={item.key} style={[ui.row, index > 0 && ui.divider]}>
            <Text style={[ui.title, ui.copy]}>{t(item.label)}</Text>
            <View style={[styles.limits, 'end' in item && styles.range]}>
              {numberField(item.key, 'end' in item ? t('{label}, minimum', { label: t(item.label) }) : t(item.label))}
              {'end' in item && <>
                <Text style={ui.note}>{t('to')}</Text>
                {numberField(item.end, t('{label}, maximum', { label: t(item.label) }))}
              </>}
            </View>
          </View>
        ))}
      </View>
      <Text style={ui.heading}>{t('Automatic watering')}</Text>
      <View style={ui.card}>
        <View style={ui.row}>
          <View style={ui.copy}>
            <Text style={ui.title}>{t('Water when soil is below')}</Text>
            <Text style={ui.note}>{t('Zones {zones} · {minutes} min per run', { zones: settings.rules.zoneIds.join(', '), minutes: settings.rules.waterMinutes })}</Text>
          </View>
          <View style={styles.numberField}>
            <TextInput accessibilityLabel={t('Water when soil is below')} value={waterBelow} keyboardType="numbers-and-punctuation" maxLength={4}
              onChangeText={(value) => { if (/^-?\d*$/.test(value)) { setWaterBelow(value); setMessage(''); } }} style={styles.number} />
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <TextInput editable={false} value="%" style={[styles.number, styles.numberUnit]} />
            </View>
          </View>
        </View>
      </View>
      <Text style={ui.heading}>{t('Schedule')}</Text>
      <View style={ui.card}>
        <View style={ui.row}><Text style={[ui.title, ui.copy]}>{t('Grow lights')}</Text>
          <ScheduleRange label={t('Grow lights')} value={lights} onChange={setLights} />
        </View>
        <View style={[ui.row, ui.divider]}><Text style={[ui.title, ui.copy]}>{t('No watering')}</Text>
          <ScheduleRange label={t('No watering')} value={quiet} onChange={setQuiet} />
        </View>
      </View>
      <Text style={ui.heading}>{t('Units')}</Text>
      <Segments items={units} labels={(item) => t(item)} value={unit} onChange={changeUnit} />
      {message !== '' && <Text accessibilityRole="alert" style={[ui.title, !saved && styles.error]}>{message}</Text>}
      {busy ? <ActivityIndicator color={palette.green} /> : <Button label={t('Save settings')} onPress={save} />}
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
