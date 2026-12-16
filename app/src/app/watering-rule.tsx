import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { beds, defaultLimits as defaults, useVerdaDemo, type ZoneId } from '@/components/verda-demo';
import { sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { cloudErrorMessage, saveGreenhouseSettings, type GreenhouseLimits } from '@/data';

export default function WateringRuleScreen() {
  const { rule, setRule, settings, mode } = useVerdaDemo();
  const [threshold, setThreshold] = useState(String(rule.threshold));
  const [minutes, setMinutes] = useState(String(rule.minutes));
  const [wait, setWait] = useState(String(rule.wait));
  const [zones, setZones] = useState(rule.zones);
  const [choosingZones, setChoosingZones] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const zoneLabel = zones.join(', ');
  const subtitle = zoneLabel ? `Cucumber, Zones ${zoneLabel}` : 'Cucumber';

  function toggleZone(zone: ZoneId) {
    setZones((current) => current.includes(zone) ? current.filter((id) => id !== zone) : [...current, zone].sort());
    setError(false);
  }

  async function save() {
    const next = { threshold: Number(threshold), minutes: Number(minutes), wait: Number(wait) };
    if (!zones.length || !threshold || next.threshold < 0 || next.threshold > 100 || next.minutes < 1 || next.wait < 1 ||
      !Object.values(next).every(Number.isInteger)) {
      setError(true);
      return;
    }
    setSaving(true);
    setCloudError('');
    try {
      const profiles: GreenhouseLimits['profiles'] = {
        ...settings.profiles,
        Cucumber: { ...(settings.profiles.Cucumber ?? defaults), soilMin: String(next.threshold) },
      };
      await saveGreenhouseSettings({
        profiles,
        lights: settings.lights,
        quiet: settings.quiet,
        unit: settings.unit,
        watering: { ...next, zones },
        mode,
      });
      setRule({ ...next, zones });
      setSaved(true);
    } catch (cause) {
      setCloudError(cloudErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <VerdaSheet title="Automatic watering" subtitle={subtitle} onBack={() => router.dismissTo('/control')}>
      {saved ? <>
        <View style={[ui.card, styles.confirmation]}>
          <Text style={ui.heading}>Auto watering is on</Text>
          <Text style={ui.note}>Zones {zoneLabel} are watered whenever soil drops below {threshold}%.</Text>
        </View>
        <Button label="Back to Control" onPress={() => router.dismissTo('/control')} />
      </> : <>
        <Text style={styles.summary}>When soil drops below {threshold || '…'}%, water for {minutes || '…'} min.</Text>
        <View style={ui.card}>
          {[
            { label: 'Soil moisture below', value: threshold, set: setThreshold, unit: '%' },
            { label: 'Water for', value: minutes, set: setMinutes, unit: ' min' },
            { label: 'Wait between runs', value: wait, set: setWait, unit: ' min' },
          ].map((field, index) => (
            <View key={field.label} style={[ui.row, index > 0 && ui.divider]}>
              <Text style={[ui.title, ui.copy]}>{field.label}</Text>
              <View style={styles.field}>
                <TextInput value={field.value} onChangeText={(value) => { field.set(value.replace(/\D/g, '')); setError(false); }}
                  accessibilityLabel={field.label} keyboardType="number-pad" maxLength={3}
                  style={[ui.title, styles.fieldText, styles.fieldInput]} />
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <TextInput value={field.unit} editable={false} style={[ui.title, styles.fieldText]} />
                </View>
              </View>
            </View>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="Choose watering zones"
            accessibilityState={{ expanded: choosingZones }} onPress={() => setChoosingZones(!choosingZones)}
            style={[ui.row, ui.divider]}>
            <Text style={[ui.title, ui.copy]}>Zones</Text>
            <View style={styles.field}><Text style={ui.title}>{zoneLabel || 'Select'}  {choosingZones ? '−' : '›'}</Text></View>
          </Pressable>
          {choosingZones && <View style={styles.zoneList}>
            {beds.map(({ id }) => {
              const selected = zones.includes(id);
              return (
                <Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={`Zone ${id}`}
                  accessibilityState={{ checked: selected }} onPress={() => toggleZone(id)}
                  style={[styles.zone, selected && styles.selectedZone]}>
                  <Text style={ui.title}>{id}</Text>
                </Pressable>
              );
            })}
          </View>}
        </View>
        <View style={styles.hint}>
          <Text style={ui.title}>Works while you are away</Text>
          <Text style={ui.note}>You get an alert each time it runs.</Text>
        </View>
        {error && <Text accessibilityRole="alert" style={styles.error}>{zones.length ? 'Enter 0–100% and positive whole minutes.' : 'Select at least one zone.'}</Text>}
        {!!cloudError && <Text accessibilityRole="alert" style={styles.error}>{cloudError}</Text>}
        <Button label={saving ? 'Saving…' : 'Save rule'} onPress={() => { void save(); }} />
      </>}
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  summary: { fontFamily: 'Onest', fontSize: 24, color: palette.forest },
  confirmation: { padding: 20, gap: 8 },
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: palette.cream, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  fieldText: { height: 26, lineHeight: 21, includeFontPadding: false, padding: 0, textAlignVertical: 'center' },
  fieldInput: { width: 32, textAlign: 'right' },
  zoneList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 14 },
  zone: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.cream, justifyContent: 'center', alignItems: 'center' },
  selectedZone: { backgroundColor: palette.lime },
  hint: { borderRadius: 24, backgroundColor: '#DEF2E3', padding: 16, gap: 2 },
  error: { color: palette.error, fontFamily: 'Onest' },
});
