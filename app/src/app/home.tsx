import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCallback, useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { authText, palette, screenSpacing } from '@/components/verda-auth';
import { useVerdaDemo } from '@/components/verda-demo';
import { fetchGreenhouseAlerts, useHomeSummary, type GreenhouseAlert } from '@/data';

const formatTime = (date: Date) =>
  date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const alertColor = (type: string) => type === 'heat' ? '#B3261E' : type === 'humidity' ? '#315E86' : '#7A4B00';
const alertBackground = (type: string) => type === 'heat' ? '#FDE7E4' : type === 'humidity' ? '#E8F1FA' : '#FFF1D2';

const alertIcon = (type: string) => {
  if (type === 'heat') return require('../../assets/verda/home/imgIconTemp1.svg');
  if (type === 'dry') return require('../../assets/verda/home/imgIconDrop.svg');
  if (type === 'frost') return require('../../assets/verda/home/frost-symbol.png');
  if (type === 'vents') return require('../../assets/verda/zones/wind.png');
  return require('../../assets/verda/home/imgIconBell.svg');
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { state, refreshing, refresh } = useHomeSummary();
  const [alerts, setAlerts] = useState<GreenhouseAlert[]>([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    fetchGreenhouseAlerts().then((items) => {
      if (active) setAlerts(items);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []));
  const live = state.status === 'ready' ? state.data : null;
  const bedCount = live?.bedCount ?? 6;
  // Without fresh Firestore data the cards show a dash, never demo numbers.
  const show = (value: number | undefined, unit: string) => (value === undefined ? '—' : `${value}${unit}`);
  const lastUpdateLabel = state.status === 'loading' ? 'Loading from Firebase…'
    : state.status === 'error' ? 'No live data'
    : live?.updatedAt ? `Updated ${formatTime(live.updatedAt)}` : `Loaded ${formatTime(live!.fetchedAt)}`;
  const { mode } = useVerdaDemo();
  const activeIssues = alerts.filter((alert) => !alert.read).slice(0, 2);
  const count = activeIssues.length;
  const status = count === 0 ? 'Everything is fine' : count === 1 ? '1 alert needs you' : '2 alerts need you';
  const average = live ? `Average of ${bedCount} beds` : state.status === 'loading' ? 'Loading…' : 'Not loaded';
  const inRange = live ? 'In range' : average;
  const metrics = [
    { label: 'Air temperature', value: show(live?.readings.airTemp, '°'), note: average, icon: require('../../assets/verda/home/imgIconTemp.svg') },
    { label: 'Air humidity', value: show(live?.readings.airHumidity, '%'), note: inRange, icon: require('../../assets/verda/home/imgIconDrop1.svg') },
    { label: 'Soil moisture', value: show(live?.readings.soilMoisture, '%'), note: average, icon: require('../../assets/verda/home/imgIconSprout.svg') },
    { label: 'Light', value: show(live?.readings.light, ' klx'), note: inRange, icon: require('../../assets/verda/home/imgIconSun.svg') },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={palette.white} />}>
        <View style={styles.heroBackground} pointerEvents="none">
          <Image source={require('../../assets/verda/home/imgScene.png')} contentFit="cover" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(5,31,64,0)', 'rgba(5,31,64,0.45)']} style={StyleSheet.absoluteFill} />
        </View>
        <SafeAreaView edges={['top', 'left', 'right']}>
          <View style={styles.hero}>
            <View style={styles.header}>
              <View style={styles.heading}>
                <Text style={styles.greenhouse}>Verda Greenhouse</Text>
                <Text style={styles.lightCaption}>{bedCount} beds · Almaty dacha</Text>
              </View>
              <Pressable accessibilityLabel="Alerts" accessibilityRole="button" onPress={() => router.push('/alerts')} style={styles.bell}>
                <Image source={require('../../assets/verda/home/imgIconBell.svg')} style={styles.icon20} />
              </Pressable>
            </View>
            <View style={styles.status}>
              <Text accessibilityRole="header" style={authText.title}>{status}</Text>
              <View style={styles.statusDetails}>
                <Image source={require('../../assets/verda/home/imgEllipse.svg')} style={styles.dot} />
                <Text style={styles.lightCaption}>{lastUpdateLabel}</Text>
                <Text style={[styles.caption, styles.mode]}>{mode}</Text>
                <Pressable accessibilityLabel="Refresh readings" accessibilityRole="button" onPress={refresh}
                  disabled={refreshing || state.status === 'loading'} style={styles.refresh}>
                  {refreshing || state.status === 'loading'
                    ? <ActivityIndicator size="small" color={palette.forest} />
                    : <Text style={[styles.caption, styles.refreshText]}>Refresh</Text>}
                </Pressable>
              </View>
            </View>
          </View>
          <View style={[styles.sheet, { paddingBottom: 90 + Math.max(20, insets.bottom - 14) }]}>
            {state.status === 'error' && (
              <View accessibilityRole="alert" style={[styles.issue, styles.loadError]}>
                <View style={styles.issueCopy}>
                  <Text style={[styles.body, styles.loadErrorText]}>Could not load live readings</Text>
                  <Text style={[styles.caption, styles.loadErrorText]}>{state.message}</Text>
                </View>
                <Pressable accessibilityRole="button" onPress={refresh} style={styles.retry}>
                  <Text style={[styles.caption, styles.refreshText]}>Try again</Text>
                </Pressable>
                {state.message.includes('Log in') && (
                  <Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={styles.retry}>
                    <Text style={[styles.caption, styles.refreshText]}>Log in</Text>
                  </Pressable>
                )}
              </View>
            )}
            {activeIssues.map((issue) => (
              <Pressable key={issue.title} accessibilityRole="button" style={[styles.issue, { backgroundColor: alertBackground(issue.type) }]}
                onPress={() => issue.type === 'frost' ? router.push('/cold-night') : router.push({ pathname: '/zone/[id]', params: { id: issue.zoneId } })}>
                <Image source={alertIcon(issue.type)} style={styles.icon22} />
                <View style={styles.issueCopy}>
                  <Text style={[styles.body, { color: alertColor(issue.type) }]}>{issue.title}</Text>
                  <Text style={[styles.caption, { color: alertColor(issue.type) }]}>{issue.detail}</Text>
                </View>
                <Image source={require('../../assets/verda/home/imgIconRight.svg')} style={styles.icon20} />
              </Pressable>
            ))}
            {count === 0 && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/cold-night')} style={[styles.issue, styles.frost]}>
                <Image source={require('../../assets/verda/home/frost-symbol.png')} style={styles.icon22} />
                <View style={styles.issueCopy}>
                  <Text style={[styles.body, styles.frostText]}>Cold Night readiness</Text>
                  <Text style={[styles.caption, styles.frostText]}>Check the live forecast and preparation list</Text>
                </View>
                <Image source={require('../../assets/verda/home/frost-chevron.png')} style={styles.icon20} />
              </Pressable>
            )}
            {[metrics.slice(0, 2), metrics.slice(2)].map((row) => (
              <View key={row[0].label} style={styles.metricRow}>
                {row.map((metric) => (
                  <View key={metric.label} style={styles.metric}>
                    <View style={styles.metricHeader}>
                      <Text style={[styles.caption, styles.metricLabel]}>{metric.label}</Text>
                      <View style={styles.iconBadge}><Image source={metric.icon} style={styles.icon17} /></View>
                    </View>
                    <Text style={styles.metricValue}>{metric.value}</Text>
                    <Text style={[styles.caption, styles.muted]}>{metric.note}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.cream },
  heroBackground: { position: 'absolute', top: -92, left: 0, right: 0, height: 590 },
  hero: { minHeight: 274, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heading: { flexShrink: 1, gap: 2 },
  greenhouse: { fontFamily: 'Onest', color: palette.white, fontSize: 18, lineHeight: 24 },
  bell: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#E1E7E0', backgroundColor: palette.white, justifyContent: 'center', alignItems: 'center' },
  status: { gap: 10, paddingVertical: 4 },
  statusDetails: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mode: { color: palette.forest, backgroundColor: palette.cream, borderRadius: 8, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  lightCaption: { fontFamily: 'Onest', color: palette.white, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18 },
  body: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20 },
  sheet: { backgroundColor: palette.cream, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingTop: 20, paddingHorizontal: screenSpacing.sheetInset, gap: screenSpacing.sectionGap },
  issue: { borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  frost: { backgroundColor: '#E2EEFC' },
  frostText: { color: palette.forest },
  issueCopy: { flex: 1, gap: 1 },
  metricRow: { flexDirection: 'row', gap: 12 },
  metric: { flex: 1, borderRadius: 24, backgroundColor: palette.white, paddingHorizontal: 16, paddingVertical: 14, gap: 2 },
  metricHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  metricLabel: { flexShrink: 1, color: '#5F6D65' },
  muted: { color: '#5F6D65' },
  metricValue: { fontFamily: 'Onest', fontSize: 30, lineHeight: 34, letterSpacing: -0.9, color: palette.forest },
  iconBadge: { width: 30, height: 30, borderRadius: 15, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8 },
  refresh: { minWidth: 64, minHeight: 24, borderRadius: 8, backgroundColor: palette.lime, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  refreshText: { color: palette.forest },
  loadError: { backgroundColor: '#FDE7E4', flexWrap: 'wrap' },
  loadErrorText: { color: '#B3261E' },
  retry: { borderRadius: 16, backgroundColor: palette.white, paddingHorizontal: 12, paddingVertical: 8 },
  icon17: { width: 17, height: 17 },
  icon20: { width: 20, height: 20 },
  icon22: { width: 22, height: 22 },
});
