import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { bedArt } from '@/components/verda-beds';
import { ago, formatTemp, irrigationId, VENTS, useGreenhouse } from '@/data';

type Pending = { device: 'water' | 'vents'; value: boolean };

export default function ZoneScreen() {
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
        <Text style={styles.label}>{zones.length ? `Zone ${id} does not exist.` : 'Loading the zone…'}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.dismissTo('/map')}><Text style={styles.label}>Back to map</Text></Pressable>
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
      setMessage({ device, value, text: `${device === 'water' ? 'Watering' : 'Roof vents'} ${value ? (device === 'water' ? 'on' : 'open') : (device === 'water' ? 'off' : 'closed')} ✓ Confirmed in ${seconds} s` });
    } catch (cause) {
      setMessage({ text: cause instanceof Error ? cause.message : 'The command failed.' });
    } finally {
      setPending(null);
    }
  }

  const message = result && (!result.device || (result.device === 'water' ? watering : cooling) === result.value) ? result.text : null;
  const status = pending
    ? (pending.device === 'water' ? (pending.value ? 'Starting' : 'Stopping') : (pending.value ? 'Opening' : 'Closing'))
    : zoneAlerts.length === 0 ? (watering ? 'Watering' : 'All good')
    : zoneAlerts.some((alert) => alert.kind === 'heat') ? (cooling ? 'Cooling down' : 'Too hot')
    : zoneAlerts.some((alert) => alert.kind === 'dry') ? (watering ? 'Watering' : 'Too dry')
    : zoneAlerts[0].title.replace(`Zone ${bed.id} `, '').replace(/^is /, '').replace(/^./, (c) => c.toUpperCase());
  const controlsLocked = !online || auto;
  const lockNote = !online ? 'Offline. Controls are paused' : 'Auto mode runs this. Switch to Manual in Control';
  const waterNote = pending?.device === 'water' ? 'Sending…' : !waterDevice ? 'No watering valve in this bed'
    : watering ? (waterDevice.runUntil ? `On until ${waterDevice.runUntil.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}${waterDevice.source === 'auto' ? ' · by rule' : ''}` : 'On')
    : 'Off. Tap to water';
  const ventNote = pending?.device === 'vents' ? 'Sending…' : cooling ? `Open${ventDevice?.source === 'auto' ? ' · by rule' : ''}` : 'Closed. Tap to open';
  const metrics = [
    { label: 'Air', value: formatTemp(bed.airTemp, unit), color: '#F4B0BF', icon: require('../../../assets/verda/home/imgIconTemp.svg') },
    { label: 'Soil', value: `${bed.soilMoisture}%`, color: '#DCD2FA', icon: require('../../../assets/verda/home/imgIconSprout.svg') },
    { label: 'Humidity', value: `${bed.airHumidity}%`, color: '#BAD5F6', icon: require('../../../assets/verda/home/imgIconDrop1.svg') },
    { label: 'Light, klx', value: bed.light, color: '#FFDA72', icon: require('../../../assets/verda/home/imgIconSun.svg') },
  ];

  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
      <StatusBar style="light" />
      <Image source={bedArt[bed.id].hero} style={styles.scene} contentFit="cover" />
      <SafeAreaView edges={['top', 'left', 'right']}>
        <View style={styles.hero}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/map')} style={styles.back}>
              <Image source={require('../../../assets/verda/alerts/back.png')} style={styles.icon20} />
            </Pressable>
            <View>
              <Text style={styles.title}>Zone {bed.id}</Text>
              <Text style={styles.lightText}>{bed.crop} · {bed.plantCount} plants</Text>
            </View>
          </View>
          <Text accessibilityRole="header" style={styles.status}>{status}</Text>
          <Text style={styles.lightText}>{online ? `Updated ${ago(bed.updatedAt)}` : `Offline · last reading ${ago(bed.updatedAt)}`}</Text>
          {zoneAlerts.map((alert) => <Text key={alert.id} style={styles.lightText}>{alert.detail}</Text>)}
        </View>
        <View style={styles.sheet}>
          <View style={styles.devices}>
            <View style={styles.device}>
              <View style={styles.deviceIcon}><Image source={require('../../../assets/verda/home/imgIconDrop1.svg')} style={styles.icon20} /></View>
              <View style={styles.deviceCopy}><Text style={styles.label}>Watering</Text>
                <Text style={styles.note}>{waterNote}</Text></View>
              <Switch accessibilityLabel="Watering" disabled={!!pending || controlsLocked || !waterDevice} value={watering}
                onValueChange={(value) => toggle('water', value)} trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
            </View>
            <View style={[styles.device, styles.separator]}>
              <Image source={require('../../../assets/verda/zones/wind.png')} style={styles.deviceIcon} />
              <View style={styles.deviceCopy}><Text style={styles.label}>Roof vents</Text>
                <Text style={styles.note}>{ventNote}</Text></View>
              <Switch accessibilityLabel="Roof vents" disabled={!!pending || controlsLocked || !ventDevice} value={cooling}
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
