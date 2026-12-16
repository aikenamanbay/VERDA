import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authText, palette, screenSpacing } from '@/components/verda-auth';
import { useVerdaDemo } from '@/components/verda-demo';
import { cloudErrorMessage, fetchColdNightForecast, saveDeviceState, type ColdNightForecast } from '@/data';

export default function ColdNightScreen() {
  const { ventsClosed, covered, closeVents, coverSeedlings } = useVerdaDemo();
  const [forecast, setForecast] = useState<ColdNightForecast | null>(null);
  const [forecastError, setForecastError] = useState('');
  const [commandError, setCommandError] = useState('');

  useEffect(() => {
    let active = true;
    fetchColdNightForecast().then((result) => {
      if (active) setForecast(result);
    }).catch((cause) => {
      if (active) setForecastError(cause instanceof Error ? cause.message : 'Weather forecast unavailable.');
    });
    return () => { active = false; };
  }, []);
  const remaining = Number(!ventsClosed) + Number(!covered);

  async function closeVentsRemotely() {
    try {
      await Promise.all([saveDeviceState('A', 'vents', false), saveDeviceState('D', 'vents', false)]);
      closeVents();
      setCommandError('');
    } catch (cause) {
      setCommandError(cloudErrorMessage(cause));
    }
  }
  const tasks = [
    { title: ventsClosed ? 'Vents closed' : 'Vents are open', note: ventsClosed ? 'Confirmed by the greenhouse' : 'Beds lose heat fast', done: ventsClosed, action: 'Close', press: closeVentsRemotely },
    { title: covered ? 'Seedlings covered' : 'Cover the seedlings', note: covered ? 'You confirmed' : 'Zones A and D', done: covered, action: 'Done', press: coverSeedlings },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
        <Image source={require('../../assets/verda/zones/cold-night.webp')} contentFit="cover" style={styles.scene} />
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <View style={styles.hero}>
            <View style={styles.pageHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back"
                onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={styles.back}>
                <Image source={require('../../assets/verda/alerts/back.png')} style={styles.backIcon} />
              </Pressable>
              <Text style={styles.light}>Verda Greenhouse · Almaty dacha</Text>
            </View>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={authText.title}>Cold Night</Text>
              <Text style={styles.light}>{remaining === 2 ? '2 things to do' : remaining === 1 ? '1 thing left' : 'You can leave'}</Text>
            </View>
          </View>
          <View style={styles.sheet}>
            {!!commandError && <Text accessibilityRole="alert" style={styles.muted}>{commandError}</Text>}
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.muted}>{remaining === 0 ? 'Ready for tonight' : forecast && forecast.temperature <= 2 ? 'Cold weather ahead' : 'Night preparation'}</Text>
                <Text style={styles.snow}>❄</Text>
              </View>
              <View style={styles.forecast}>
                <Text style={styles.temperature}>{forecast ? `${Math.round(forecast.temperature)}°` : '—'}</Text>
                <Text style={styles.muted}>{forecast ? `Lowest by ${forecast.time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'Loading forecast…'}</Text>
              </View>
              {!!forecastError && <Text style={styles.muted}>{forecastError}</Text>}
              {forecast && <Text style={styles.muted}>Next 24 hours · Open-Meteo · Almaty</Text>}
              {tasks.map((task, index) => (
                <View key={task.action} style={[styles.task, index > 0 && styles.separator]}>
                  <Pressable accessibilityRole="checkbox" accessibilityLabel={task.title}
                    accessibilityState={{ checked: task.done, disabled: task.done }} disabled={task.done}
                    onPress={task.press} hitSlop={8} style={[styles.check, task.done && styles.checked]}>
                    {task.done && <Text style={styles.tick}>✓</Text>}
                  </Pressable>
                  <View style={styles.taskCopy}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.muted}>{task.note}</Text>
                  </View>
                  {!task.done && <Pressable accessibilityRole="button" onPress={task.press} style={styles.action}><Text style={styles.actionText}>{task.action}</Text></Pressable>}
                </View>
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/map', params: { frost: 'yes' } })} style={styles.mapLink}>
              <View style={styles.taskCopy}>
                <Text style={styles.mapTitle}>View frost risk map</Text>
                <Text style={styles.mapNote}>Zones A and D</Text>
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
  snow: { color: '#C5D4EA', fontSize: 24 },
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
  actionText: { fontFamily: 'Onest', color: palette.forest, fontSize: 13 },
});
