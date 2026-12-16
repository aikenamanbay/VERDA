import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { bedArt } from '@/components/verda-beds';
import { ago, formatTemp, irrigationId, VENTS, useGreenhouse } from '@/data';
import { useLanguage } from '@/i18n';

const problemStatus = { heat: 'Too hot', cold: 'Too cold', dry: 'Too dry', wet: 'Too wet', humid: 'Air is too humid', airDry: 'Air is too dry' } as const;
type Pending = { device: 'water' | 'vents'; value: boolean };

export default function ZoneScreen() {
  const { t, locale } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { zones, devices, alerts, settings, mode, online, setDevice } = useGreenhouse();
  const bed = zones.find((item) => item.id === id);
  const [pending, setPending] = useState<Pending | null>(null);
  // A confirmation is shown only while the device is still in the state it confirms.
  const [result, setMessage] = useState<{ text: string; device?: 'water' | 'vents'; value?: boolean } | null>(null);
  const [, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!bed) {
    return (
      <SafeAreaView style={styles.missing}>
        <Text style={styles.label}>{zones.length ? t('Zone {zone} does not exist.', { zone: id }) : t('Loading the zone…')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.dismissTo('/map')}><Text style={styles.label}>{t('Back to map')}</Text></Pressable>
      </SafeAreaView>
    );
  }
  const waterDevice = devices[irrigationId(bed.id)];
  const ventDevice = devices[VENTS];
  const watering = waterDevice?.isOn ?? false;
  const cooling = ventDevice?.isOn ?? false;
  const auto = mode === 'auto';
  const zoneAlerts = alerts.filter((alert) => alert.zoneId === bed.id);
  const unit = settings.units;

  async function toggle(device: 'water' | 'vents', value: boolean) {
    const deviceId = device === 'water' ? waterDevice?.id : ventDevice?.id;
    if (!deviceId) return;
    setMessage(null);
    setPending({ device, value });
    try {
      const seconds = await setDevice(deviceId, value);
      setMessage({ device, value, text: t(device === 'water'
        ? (value ? 'Watering on ✓ Confirmed in {n} s' : 'Watering off ✓ Confirmed in {n} s')
        : (value ? 'Roof vents open ✓ Confirmed in {n} s' : 'Roof vents closed ✓ Confirmed in {n} s'), { n: seconds }) });
    } catch (cause) {
      setMessage({ text: cause instanceof Error ? cause.message : t('The command failed.') });
    } finally {
      setPending(null);
    }
  }

  const message = result && (!result.device || (result.device === 'water' ? watering : cooling) === result.value) ? result.text : null;
  const status = pending
    ? (pending.device === 'water' ? (pending.value ? t('Starting') : t('Stopping')) : (pending.value ? t('Opening') : t('Closing')))
    : zoneAlerts.length === 0 ? (watering ? t('Watering') : t('All good'))
    : zoneAlerts.some((alert) => alert.kind === 'heat') ? (cooling ? t('Cooling down') : t('Too hot'))
    : zoneAlerts.some((alert) => alert.kind === 'dry') ? (watering ? t('Watering') : t('Too dry'))
    : t(problemStatus[zoneAlerts[0].kind]);
  const controlsLocked = !online || auto;
  const lockNote = !online ? t('Offline. Controls are paused') : t('Auto mode runs this. Switch to Manual in Control');
  const waterNote = pending?.device === 'water' ? t('Sending…') : !waterDevice ? t('No watering valve in this bed')
    : watering ? (waterDevice.runUntil ? `${t('On until {time}', { time: waterDevice.runUntil.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })}${waterDevice.source === 'auto' ? ` · ${t('by rule')}` : ''}` : t('On'))
    : t('Off. Tap to water');
  const ventNote = pending?.device === 'vents' ? t('Sending…') : cooling ? `${t('Open')}${ventDevice?.source === 'auto' ? ` · ${t('by rule')}` : ''}` : t('Closed. Tap to open');
  const metrics = [
    { label: t('Air'), value: formatTemp(bed.airTemp, unit), color: '#F4B0BF', icon: require('../../../assets/verda/home/imgIconTemp.svg') },
    { label: t('Soil'), value: `${bed.soilMoisture}%`, color: '#DCD2FA', icon: require('../../../assets/verda/home/imgIconSprout.svg') },
    { label: t('Humidity'), value: `${bed.airHumidity}%`, color: '#BAD5F6', icon: require('../../../assets/verda/home/imgIconDrop1.svg') },
    { label: t('Light, klx'), value: bed.light, color: '#FFDA72', icon: require('../../../assets/verda/home/imgIconSun.svg') },
  ];

  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
      <StatusBar style="light" />
      <Image source={bedArt[bed.id].hero} style={styles.scene} contentFit="cover" />
      <SafeAreaView edges={['top', 'left', 'right']}>
        <View style={styles.hero}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Back')} onPress={() => router.canGoBack() ? router.back() : router.replace('/map')} style={styles.back}>
              <Image source={require('../../../assets/verda/alerts/back.png')} style={styles.icon20} />
            </Pressable>
            <View>
              <Text style={styles.title}>{t('Zone {zone}', { zone: bed.id })}</Text>
              <Text style={styles.lightText}>{t('{crop} · {n} plant|{crop} · {n} plants', { crop: t(bed.crop), n: bed.plantCount })}</Text>
            </View>
          </View>
          <Text accessibilityRole="header" style={styles.status}>{status}</Text>
          <Text style={styles.lightText}>{online ? t('Updated {ago}', { ago: ago(bed.updatedAt, t, locale) }) : t('Offline · last reading {ago}', { ago: ago(bed.updatedAt, t, locale) })}</Text>
          {zoneAlerts.map((alert) => <Text key={alert.id} style={styles.lightText}>{alert.detail}</Text>)}
        </View>
        <View style={styles.sheet}>
          <View style={styles.devices}>
            <View style={styles.device}>
              <View style={styles.deviceIcon}><Image source={require('../../../assets/verda/home/imgIconDrop1.svg')} style={styles.icon20} /></View>
              <View style={styles.deviceCopy}><Text style={styles.label}>{t('Watering')}</Text>
                <Text style={styles.note}>{waterNote}</Text></View>
              <Switch accessibilityLabel={t('Watering')} disabled={!!pending || controlsLocked || !waterDevice} value={watering}
                onValueChange={(value) => toggle('water', value)} trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
            </View>
            <View style={[styles.device, styles.separator]}>
              <Image source={require('../../../assets/verda/zones/wind.png')} style={styles.deviceIcon} />
              <View style={styles.deviceCopy}><Text style={styles.label}>{t('Roof vents')}</Text>
                <Text style={styles.note}>{ventNote}</Text></View>
              <Switch accessibilityLabel={t('Roof vents')} disabled={!!pending || controlsLocked || !ventDevice} value={cooling}
                onValueChange={(value) => toggle('vents', value)} trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
            </View>
          </View>
          {(message || controlsLocked) && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.note, styles.message]}>
              {message ?? lockNote}
            </Text>
          )}
          <View style={styles.metrics}>
            {metrics.map((metric) => (
              <View key={metric.label} style={styles.metric}>
                <View style={[styles.gauge, { borderLeftColor: metric.color }]}>
                  <Image source={metric.icon} style={styles.icon20} />
                  <Text style={styles.metricValue}>{metric.value}</Text>
                </View>
                <Text style={styles.label}>{metric.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.cream },
  missing: { flex: 1, gap: 12, padding: 24, backgroundColor: palette.cream },
  message: { paddingHorizontal: 8, color: palette.forest },
  scroll: { flexGrow: 1 },
  scene: { position: 'absolute', top: -22, left: 0, right: 0, height: 393, backgroundColor: palette.green },
  hero: { minHeight: 271, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, gap: 12 },
  header: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Onest', color: palette.white, fontSize: 18 },
  status: { fontFamily: 'Onest', color: palette.white, fontSize: 26, lineHeight: 31 },
  lightText: { fontFamily: 'Onest', color: palette.white, fontSize: 13, lineHeight: 18 },
  sheet: { padding: screenSpacing.sheetInset, gap: screenSpacing.sectionGap, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: palette.cream },
  devices: { backgroundColor: palette.white, borderRadius: 26, paddingHorizontal: 16 },
  device: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  separator: { borderTopWidth: 1, borderTopColor: '#E1E7E0' },
  deviceIcon: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' },
  icon20: { width: 20, height: 20 },
  deviceCopy: { flex: 1, gap: 2 },
  label: { fontFamily: 'Onest', color: palette.forest, fontSize: 15, lineHeight: 20 },
  note: { fontFamily: 'Onest', color: '#5F6D65', fontSize: 13, lineHeight: 18 },
  metrics: { backgroundColor: palette.white, borderRadius: 26, flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, paddingVertical: 18 },
  metric: { width: '50%', alignItems: 'center', gap: 3 },
  gauge: { width: 116, height: 116, borderRadius: 58, borderWidth: 12, borderColor: palette.cream, borderBottomColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  metricValue: { fontFamily: 'Onest', fontSize: 30, color: palette.forest },
});
