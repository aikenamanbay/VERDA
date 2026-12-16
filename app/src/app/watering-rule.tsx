import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { showWindow, useGreenhouse, zoneIds, type ZoneId } from '@/data';
import { useLanguage } from '@/i18n';
import { sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

export default function WateringRuleScreen() {
  const { t } = useLanguage();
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
  const subtitle = zoneLabel ? t('{crops}, Zones {zones}', { crops: cropsOf.map((crop) => t(crop)).join(', ') || '—', zones: zoneLabel }) : t('Choose beds');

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
      setProblem(cause instanceof Error ? cause.message : t('Could not save the rule.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <VerdaSheet title={t('Automatic watering')} subtitle={subtitle} onBack={() => router.dismissTo('/control')}>
      {saved ? <>
        <View style={[ui.card, styles.confirmation]}>
          <Text style={ui.heading}>{t('Watering rule saved')}</Text>
          <Text style={ui.note}>{t('In Auto mode, zones {zones} are watered for {minutes} min whenever soil drops below {value}%, then VERDA waits {wait} min before the next run. No watering {time}.', { zones: zoneLabel, minutes, value: threshold, wait, time: showWindow(settings.schedule.noWatering, t) })}</Text>
        </View>
        <Button label={t('Back to Control')} onPress={() => router.dismissTo('/control')} />
      </> : <>
        <Text style={styles.summary}>{t('When soil drops below {value}%, water for {minutes} min.', { value: threshold || '…', minutes: minutes || '…' })}</Text>
        <View style={ui.card}>
          {[
            { label: t('Soil moisture below'), value: threshold, set: setThreshold, unit: '%' },
            { label: t('Water for'), value: minutes, set: setMinutes, unit: ` ${t('min')}` },
            { label: t('Wait between runs'), value: wait, set: setWait, unit: ` ${t('min')}` },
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
          <Pressable accessibilityRole="button" accessibilityLabel={t('Choose watering zones')}
            accessibilityState={{ expanded: choosingZones }} onPress={() => setChoosingZones(!choosingZones)}
            style={[ui.row, ui.divider]}>
            <Text style={[ui.title, ui.copy]}>{t('Zones')}</Text>
            <View style={styles.field}><Text style={ui.title}>{zoneLabel || t('Select')}  {choosingZones ? '−' : '›'}</Text></View>
          </Pressable>
          {choosingZones && <View style={styles.zoneList}>
            {zoneIds.map((id) => {
              const selected = zoneSel.includes(id);
              return (
                <Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={t('Zone {zone}', { zone: id })}
                  accessibilityState={{ checked: selected }} onPress={() => toggleZone(id)}
                  style={[styles.zone, selected && styles.selectedZone]}>
                  <Text style={ui.title}>{id}</Text>
                </Pressable>
              );
            })}
          </View>}
        </View>
        <View style={styles.hint}>
          <Text style={ui.title}>{t('Works while you are away')}</Text>
          <Text style={ui.note}>{t('In Auto mode the open app checks the rule every 15 s. When it is closed, the greenhouse simulator checks it on a schedule. Each run is logged in Alerts.')}</Text>
        </View>
        {error && <Text accessibilityRole="alert" style={styles.error}>{zoneSel.length ? t('Enter 0–100% and positive whole minutes. The previous rule is kept.') : t('Select at least one zone.')}</Text>}
        {problem && <Text accessibilityRole="alert" style={styles.error}>{problem}</Text>}
        <Button label={busy ? t('Saving…') : t('Save rule')} onPress={() => { if (!busy) save(); }} />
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
