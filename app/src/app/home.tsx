import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { authText, palette, screenSpacing } from '@/components/verda-auth';
import { ago, formatTemp, localDate, useGreenhouse, type Alert, type Zone } from '@/data';
import { useLanguage, type Translate } from '@/i18n';

// The date is shown only when the data is not from today.
const formatTime = (date: Date, locale: string) => {
  const time = { hour: '2-digit', minute: '2-digit' } as const;
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(locale, time)
    : date.toLocaleString(locale, { day: 'numeric', month: 'short', ...time });
};

const issueStyle = {
  danger: { background: '#FDE7E4', color: '#B3261E', icon: require('../../assets/verda/home/imgIconTemp1.svg'), arrow: require('../../assets/verda/home/imgIconRight.svg') },
  warning: { background: '#FFF1D2', color: '#7A4B00', icon: require('../../assets/verda/home/imgIconDrop.svg'), arrow: require('../../assets/verda/home/imgIconRight1.svg') },
};

const average = (zones: Zone[], key: 'airTemp' | 'airHumidity' | 'soilMoisture' | 'light') =>
  Math.round((zones.reduce((sum, zone) => sum + zone[key], 0) / zones.length) * 10) / 10;

/** "In range" only when every bed is inside its crop limits for this reading. */
function rangeNote(alerts: Alert[], kinds: Alert['kind'][], t: Translate) {
  const zones = [...new Set(alerts.filter((alert) => kinds.includes(alert.kind)).map((alert) => alert.zoneId))];
  return zones.length === 0 ? t('All beds in range') : t('Out of range: {zones}', { zones: zones.join(', ') });
}

export default function HomeScreen() {
  const { t, locale } = useLanguage();
  const insets = useSafeAreaInsets();
  const { status, error, zones, alerts, mode, settings, online, updatedAt, lastSync, forecast, checklist, devices, greenhouseName } = useGreenhouse();
  const ready = status === 'ready' && zones.length > 0;
  const bedCount = zones.length || 6;
  const bedsWithIssues = new Set(alerts.map((alert) => alert.zoneId)).size;
  const title = !ready ? (status === 'loading' ? t('Loading…') : t('No live data'))
    : !online ? t('Offline')
    : bedsWithIssues === 0 ? t('Everything is fine') : t('{n} bed needs you|{n} beds need you', { n: bedsWithIssues });
  const lastUpdateLabel = status === 'loading' ? t('Loading from Firebase…')
    : status === 'noGreenhouse' ? t('Nothing to show')
    : !ready ? t('No live data')
    : !online ? t('Last data {time}', { time: lastSync ? formatTime(lastSync, locale) : '—' })
    : updatedAt ? t('Updated {time}', { time: `${formatTime(updatedAt, locale)} · ${ago(updatedAt, t, locale)}` }) : t('Live');
  const unit = settings.units;
  const metrics = [
    { label: t('Air temperature'), value: ready ? formatTemp(average(zones, 'airTemp'), unit) : '—', note: ready ? rangeNote(alerts, ['heat', 'cold'], t) : '', icon: require('../../assets/verda/home/imgIconTemp.svg') },
    { label: t('Air humidity'), value: ready ? `${average(zones, 'airHumidity')}%` : '—', note: ready ? rangeNote(alerts, ['humid', 'airDry'], t) : '', icon: require('../../assets/verda/home/imgIconDrop1.svg') },
    { label: t('Soil moisture'), value: ready ? `${average(zones, 'soilMoisture')}%` : '—', note: ready ? rangeNote(alerts, ['dry', 'wet'], t) : '', icon: require('../../assets/verda/home/imgIconSprout.svg') },
    { label: t('Light'), value: ready ? t('{value} klx', { value: average(zones, 'light') }) : '—', note: ready ? t('Average of {n} bed|Average of {n} beds', { n: bedCount }) : '', icon: require('../../assets/verda/home/imgIconSun.svg') },
  ];
  const frostTonight = forecast && forecast.outdoorLow <= 0 && forecast.forecastDate >= localDate();
  const ventsOpen = devices['roof-vents']?.isOn ?? false;
  const todo = Number(ventsOpen) + Number(!checklist.seedlingsCovered);
  const shownIssues = alerts.slice(0, 3);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
        <View style={styles.heroBackground} pointerEvents="none">
          <Image source={require('../../assets/verda/home/imgScene.png')} contentFit="cover" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(5,31,64,0)', 'rgba(5,31,64,0.45)']} style={StyleSheet.absoluteFill} />
        </View>
        <SafeAreaView edges={['top', 'left', 'right']}>
          <View style={styles.hero}>
            <View style={styles.header}>
              <View style={styles.heading}>
                <Text style={styles.greenhouse}>{greenhouseName}</Text>
                <Text style={styles.lightCaption}>{status === 'noGreenhouse' ? t('This account owns no greenhouse') : t('{n} bed · Almaty dacha|{n} beds · Almaty dacha', { n: bedCount })}</Text>
              </View>
              <Pressable accessibilityLabel={t('Alerts')} accessibilityRole="button" onPress={() => router.push('/alerts')} style={styles.bell}>
                <Image source={require('../../assets/verda/home/imgIconBell.svg')} style={styles.icon20} />
              </Pressable>
            </View>
            <View style={styles.status}>
              <Text accessibilityRole="header" style={authText.title}>{title}</Text>
              <View style={styles.statusDetails}>
                <Image source={require('../../assets/verda/home/imgEllipse.svg')} style={styles.dot} tintColor={online ? undefined : '#9AA59F'} />
                <Text style={styles.lightCaption}>{lastUpdateLabel}</Text>
                {ready && <Text style={[styles.caption, styles.mode]}>{mode === 'auto' ? t('Auto') : t('Manual')}</Text>}
                {status === 'loading'
                  ? <ActivityIndicator size="small" color={palette.white} />
                  : ready && <Text style={[styles.caption, styles.refresh, styles.refreshText, !online && styles.offlinePill]}>{online ? t('Live') : t('Offline')}</Text>}
              </View>
            </View>
          </View>
          <View style={[styles.sheet, { paddingBottom: 90 + Math.max(20, insets.bottom - 14) }]}>
            {(status === 'error' || status === 'noGreenhouse') && (
              <View accessibilityRole="alert" style={[styles.issue, styles.loadError]}>
                <View style={styles.issueCopy}>
                  <Text style={[styles.body, styles.loadErrorText]}>{status === 'noGreenhouse' ? t('No access to this greenhouse') : t('Could not load live readings')}</Text>
                  <Text style={[styles.caption, styles.loadErrorText]}>
                    {status === 'noGreenhouse' ? t('Each greenhouse is visible only to its owner. Log in with the owner account.') : error}
                  </Text>
                </View>
              </View>
            )}
            {shownIssues.map((issue) => {
              const look = issueStyle[issue.severity];
              return (
                <Pressable key={issue.id} accessibilityRole="button" style={[styles.issue, { backgroundColor: look.background }]}
                  onPress={() => router.push({ pathname: '/zone/[id]', params: { id: issue.zoneId } })}>
                  <Image source={look.icon} style={styles.icon22} />
                  <View style={styles.issueCopy}>
                    <Text style={[styles.body, { color: look.color }]}>{issue.title}</Text>
                    <Text style={[styles.caption, { color: look.color }]}>{issue.detail}</Text>
                  </View>
                  <Image source={look.arrow} style={styles.icon20} />
                </Pressable>
              );
            })}
            {alerts.length > shownIssues.length && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/alerts')} style={[styles.issue, styles.more]}>
                <Text style={[styles.body, styles.frostText]}>{t('{n} more alert|{n} more alerts', { n: alerts.length - shownIssues.length })}</Text>
              </Pressable>
            )}
            {frostTonight && forecast && (
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/cold-night', params: { from: 'home' } })} style={[styles.issue, styles.frost]}>
                <Image source={require('../../assets/verda/home/frost-symbol.png')} style={styles.icon22} />
                <View style={styles.issueCopy}>
                  <Text style={[styles.body, styles.frostText]}>{t('Frost tonight, {temp} at {time}', { temp: formatTemp(forecast.outdoorLow, unit), time: forecast.lowAt })}</Text>
                  <Text style={[styles.caption, styles.frostText]}>{todo === 0 ? t('Ready for tonight. You can leave now') : t('{n} thing to do before you leave|{n} things to do before you leave', { n: todo })}</Text>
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
  statusDetails: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  mode: { color: palette.forest, backgroundColor: palette.cream, borderRadius: 8, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  lightCaption: { fontFamily: 'Onest', color: palette.white, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18 },
  body: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20 },
  sheet: { backgroundColor: palette.cream, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingTop: 20, paddingHorizontal: screenSpacing.sheetInset, gap: screenSpacing.sectionGap },
  issue: { borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  frost: { backgroundColor: '#E2EEFC' },
  more: { backgroundColor: palette.white, justifyContent: 'center' },
  offlinePill: { backgroundColor: '#FDE7E4', color: '#B3261E', overflow: 'hidden' },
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
  refresh: { minHeight: 24, borderRadius: 8, overflow: 'hidden', backgroundColor: palette.lime, paddingHorizontal: 8, paddingVertical: 3 },
  refreshText: { color: palette.forest },
  loadError: { backgroundColor: '#FDE7E4', flexWrap: 'wrap' },
  loadErrorText: { color: '#B3261E' },
  icon17: { width: 17, height: 17 },
  icon20: { width: 20, height: 20 },
  icon22: { width: 22, height: 22 },
});
