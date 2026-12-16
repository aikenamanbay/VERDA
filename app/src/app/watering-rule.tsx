import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { useGreenhouse, zoneIds, type ZoneId } from '@/data';
import { sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

export default function WateringRuleScreen() {
  const { settings, saveSettings, zones } = useGreenhouse();
  const rule = settings.rules;
  const [threshold, setThreshold] = useState(String(rule.soilMoistureBelow));
  const [minutes, setMinutes] = useState(String(rule.waterMinutes));
  const [wait, setWait] = useState(String(rule.waitMinutes));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [zoneSel, setZones] = useState<ZoneId[]>(rule.zoneIds);
  const [choosingZones, setChoosingZones] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const zoneLabel = zoneSel.join(', ');
  const cropsOf = [...new Set(zones.filter((zone) => zoneSel.includes(zone.id)).map((zone) => zone.crop))];
  const subtitle = zoneLabel ? `${cropsOf.join(', ') || 'Beds'}, Zones ${zoneLabel}` : 'Choose beds';

  function toggleZone(zone: ZoneId) {
    setZones((current) => current.includes(zone) ? current.filter((id) => id !== zone) : [...current, zone].sort());
    setError(false);
  }

  async function save() {
    const next = { soilMoistureBelow: Number(threshold), waterMinutes: Number(minutes), waitMinutes: Number(wait), zoneIds: zoneSel };
    if (!zoneSel.length || !threshold || !minutes || !wait || next.soilMoistureBelow < 0 || next.soilMoistureBelow > 100 ||
      next.waterMinutes < 1 || next.waitMinutes < 1 || ![next.soilMoistureBelow, next.waterMinutes, next.waitMinutes].every(Number.isInteger)) {
      setError(true);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      // The previous rule stays in Firestore if saving fails or the values are rejected.
      await saveSettings({ ...settings, rules: next });
      setSaved(true);
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'Could not save the rule.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <VerdaSheet title="Automatic watering" subtitle={subtitle} onBack={() => router.dismissTo('/control')}>
      {saved ? <>
        <View style={[ui.card, styles.confirmation]}>
          <Text style={ui.heading}>Auto watering is on</Text>
          <Text style={ui.note}>Saved to the greenhouse. In Auto mode, zones {zoneLabel} are watered for {minutes} min whenever soil drops below {threshold}%, then VERDA waits {wait} min before the next run. No watering {settings.schedule.noWatering}.</Text>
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
                <TextInput value={field.value} onChangeText={(value) => { field.set(value.replace(/[^\d-]/g, '')); setError(false); }}
                  accessibilityLabel={field.label} keyboardType="numbers-and-punctuation" maxLength={4}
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
            {zoneIds.map((id) => {
              const selected = zoneSel.includes(id);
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
          <Text style={ui.note}>In Auto mode the app checks the rule every 15 s while it is open, and the greenhouse simulator checks it every 30 min when the app is closed. Each run is logged in Alerts.</Text>
        </View>
        {error && <Text accessibilityRole="alert" style={styles.error}>{zoneSel.length ? 'Enter 0–100% and positive whole minutes. The previous rule is kept.' : 'Select at least one zone.'}</Text>}
        {problem && <Text accessibilityRole="alert" style={styles.error}>{problem}</Text>}
        <Button label={busy ? 'Saving…' : 'Save rule'} onPress={() => { if (!busy) save(); }} />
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
