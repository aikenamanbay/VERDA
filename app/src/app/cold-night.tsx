import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authText, palette, screenSpacing } from '@/components/verda-auth';
import { formatTemp, localDate, useGreenhouse, VENTS } from '@/data';
import { useLanguage } from '@/i18n';

export default function ColdNightScreen() {
  const { t } = useLanguage();
  // Opened from Home or from Alerts; Back returns there.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const backTo = from === 'alerts' ? '/alerts' : '/home';
  const { forecast, checklist, devices, settings, online, setDevice, setSeedlingsCovered, status } = useGreenhouse();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const vents = devices[VENTS];
  const ventsClosed = vents ? !vents.isOn : false;
  const covered = checklist.seedlingsCovered;
  const remaining = Number(!ventsClosed) + Number(!covered);
  const riskZones = forecast?.riskZones.length ? t('Zones {zones}', { zones: forecast.riskZones.join(', ') }) : t('All beds');
  const tonight = forecast ? forecast.forecastDate >= localDate() : false;
  const frost = !!forecast && forecast.outdoorLow <= 0;

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setProblem(null);
    try {
      await action();
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : t('Could not save. Try again.'));
    } finally {
      setBusy(null);
    }
  }
  const tasks = [
    { key: 'vents', title: ventsClosed ? t('Vents closed') : t('Vents are open'), note: ventsClosed ? t('Confirmed by the greenhouse') : t('Beds lose heat fast'), done: ventsClosed, action: t('Close'),
      press: () => run('vents', () => setDevice(VENTS, false)) },
    { key: 'cover', title: covered ? t('Seedlings covered') : t('Cover the seedlings'),
      note: covered ? (checklist.coveredAt ? t('You confirmed at {time}', { time: checklist.coveredAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }) : t('You confirmed')) : riskZones,
      done: covered, action: t('Done'), press: () => run('cover', () => setSeedlingsCovered(true)) },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
        <Image source={require('../../assets/verda/zones/cold-night.webp')} contentFit="cover" style={styles.scene} />
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <View style={styles.hero}>
            <View style={styles.pageHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel={t('Back')}
                onPress={() => router.dismissTo(backTo)} style={styles.back}>
                <Image source={require('../../assets/verda/alerts/back.png')} style={styles.backIcon} />
              </Pressable>
              <Text style={styles.light}>Verda Greenhouse · {t('Almaty dacha')}</Text>
            </View>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={authText.title}>{t('Cold Night')}</Text>
              <Text style={styles.light}>{status === 'loading' ? t('Loading…') : !forecast ? t('No forecast yet') : remaining > 0 ? t('{n} thing left|{n} things to do', { n: remaining }) : t('You can leave now')}</Text>
            </View>
          </View>
          <View style={styles.sheet}>
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.muted}>{remaining === 0 ? t('Ready for tonight') : !frost ? t('No frost expected') : tonight ? t('Frost tonight') : t('Forecast for {date}', { date: forecast.forecastDate })}</Text>
                <Image source={require('../../assets/verda/home/frost-symbol.png')} tintColor="#C5D4EA" style={styles.snow} />
              </View>
              <View style={styles.forecast}><Text style={styles.temperature}>{forecast ? formatTemp(forecast.outdoorLow, settings.units) : '—'}</Text><Text style={styles.muted}>{forecast ? `${t('at {time} · {date}', { time: forecast.lowAt, date: forecast.forecastDate })}\n${forecast.source === 'Open-Meteo' ? t('Open-Meteo forecast, Almaty') : t('Test forecast')}` : t('No forecast loaded')}</Text></View>
              {tasks.map((task, index) => (
                <View key={task.key} style={[styles.task, index > 0 && styles.separator]}>
                  <Pressable accessibilityRole="checkbox" accessibilityLabel={task.title}
                    accessibilityState={{ checked: task.done, disabled: task.done || !online }} disabled={task.done || !online || busy !== null}
                    onPress={task.press} hitSlop={8} style={[styles.check, task.done && styles.checked]}>
                    {task.done && <Text style={styles.tick}>✓</Text>}
                  </Pressable>
                  <View style={styles.taskCopy}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.muted}>{task.note}</Text>
                  </View>
                  {!task.done && (busy === task.key ? <ActivityIndicator color={palette.lime} />
                    : <Pressable accessibilityRole="button" disabled={!online || busy !== null} onPress={task.press}
                      style={[styles.action, !online && styles.disabled]}><Text style={styles.actionText}>{task.action}</Text></Pressable>)}
                </View>
              ))}
              {remaining === 0 && <Text accessibilityRole="alert" style={styles.ready}>{t('You can leave now. The checklist is saved.')}</Text>}
            </View>
            {problem && <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text>}
            {!online && <Text accessibilityRole="alert" style={styles.problem}>{t('Offline. The checklist will be editable when the connection is back.')}</Text>}
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/map', params: { frost: 'yes' } })} style={styles.mapLink}>
              <View style={styles.taskCopy}>
                <Text style={styles.mapTitle}>{t('View frost risk map')}</Text>
                <Text style={styles.mapNote}>{riskZones}</Text>
              </View>
              <Image source={require('../../assets/verda/alerts/chevron.png')} style={styles.backIcon} />
            </Pressable>
          </View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.cream },
  scroll: { flexGrow: 1 },
  scene: { position: 'absolute', top: -92, left: 0, right: 0, height: 590 },
  safe: { flex: 1 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { alignItems: 'flex-start', gap: 6 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 20, height: 20 },
  hero: { minHeight: 274, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  light: { fontFamily: 'Onest', color: palette.white, fontSize: 13, lineHeight: 18 },
  sheet: { borderTopLeftRadius: 34, borderTopRightRadius: 34, flexGrow: 1, padding: screenSpacing.sheetInset, paddingBottom: 40, paddingTop: 20, gap: screenSpacing.sectionGap, backgroundColor: palette.cream },
  card: { borderRadius: 28, padding: 20, backgroundColor: '#132547' },
  muted: { fontFamily: 'Onest', color: '#C5D4EA', fontSize: 13, lineHeight: 18 },
  snow: { width: 22, height: 22 },
  forecast: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 6 },
  temperature: { fontFamily: 'Onest', fontSize: 40, color: palette.white },
  task: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, gap: 12 },
  separator: { borderTopWidth: 1, borderTopColor: '#3D4B68' },
  check: { borderWidth: 1, borderColor: '#C5D4EA', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  checked: { borderColor: palette.lime, backgroundColor: palette.lime },
  tick: { color: palette.forest, fontSize: 16, lineHeight: 20 },
  taskCopy: { flex: 1, gap: 2 },
  taskTitle: { fontFamily: 'Onest', color: palette.white, fontSize: 15, lineHeight: 20 },
  action: { backgroundColor: palette.lime, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12 },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24, backgroundColor: palette.white },
  mapTitle: { fontFamily: 'Onest', color: palette.forest, fontSize: 15, lineHeight: 20 },
  mapNote: { fontFamily: 'Onest', color: '#5F6D65', fontSize: 13, lineHeight: 18 },
  disabled: { opacity: 0.5 },
  ready: { fontFamily: 'Onest', color: palette.lime, fontSize: 15, lineHeight: 20, paddingTop: 6 },
  problem: { fontFamily: 'Onest', color: palette.error, fontSize: 13, lineHeight: 18 },
  actionText: { fontFamily: 'Onest', color: palette.forest, fontSize: 13 },
});
