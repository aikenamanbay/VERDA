import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { beds, demoReadings, useVerdaDemo } from '@/components/verda-demo';
import { cloudErrorMessage, fetchDeviceStates, saveDeviceState } from '@/data';

export default function ZoneScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bed = beds.find((item) => item.id === id);
  const { zoneDevices, setZoneDevice } = useVerdaDemo();
  const [pending, setPending] = useState<{ device: 'water' | 'vents'; value: boolean } | null>(null);
  const [commandError, setCommandError] = useState('');
  const watering = bed ? zoneDevices[bed.id]?.water ?? false : false;
  const cooling = bed ? zoneDevices[bed.id]?.vents ?? false : false;

  useEffect(() => {
    if (!bed) return;
    let active = true;
    fetchDeviceStates().then((states) => {
      if (!active) return;
      setZoneDevice(bed.id, 'water', states[bed.id + '_watering']?.enabled ?? false);
      setZoneDevice(bed.id, 'vents', states[bed.id + '_vents']?.enabled ?? false);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [bed, setZoneDevice]);

  useEffect(() => {
    if (!pending || !bed) return;
    let active = true;
    saveDeviceState(bed.id, pending.device === 'water' ? 'watering' : 'vents', pending.value)
      .then(() => {
        if (active) setZoneDevice(bed.id, pending.device, pending.value);
      })
      .catch((cause) => {
        if (active) setCommandError(cloudErrorMessage(cause));
      })
      .finally(() => {
        if (active) setPending(null);
      });
    return () => { active = false; };
  }, [bed, pending, setZoneDevice]);
  if (!bed) {
    return <SafeAreaView><Pressable onPress={() => router.dismissTo('/map')}><Text>Back to map</Text></Pressable></SafeAreaView>;
  }
  const isA = bed.id === 'A';
  const isB = bed.id === 'B';
  const status = pending
    ? (pending.device === 'water' ? (pending.value ? 'Starting' : 'Stopping') : (pending.value ? 'Opening' : 'Closing'))
    : isA ? (cooling ? 'Cooling down' : 'Too hot') : isB ? (watering ? 'Watering' : 'Too dry') : 'All good';
  const { temp: temperature, soil: moisture, humidity } = demoReadings(bed, zoneDevices[bed.id]);
  const metrics = [
    { label: 'Air', value: `${temperature}°`, color: '#F4B0BF', icon: require('../../../assets/verda/home/imgIconTemp.svg') },
    { label: 'Soil', value: `${moisture}%`, color: '#DCD2FA', icon: require('../../../assets/verda/home/imgIconSprout.svg') },
    { label: 'Humidity', value: `${humidity}%`, color: '#BAD5F6', icon: require('../../../assets/verda/home/imgIconDrop1.svg') },
    { label: 'Light, klx', value: bed.light, color: '#FFDA72', icon: require('../../../assets/verda/home/imgIconSun.svg') },
  ];

  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
      <StatusBar style="light" />
      <Image source={bed.hero} style={styles.scene} contentFit="cover" />
      <SafeAreaView edges={['top', 'left', 'right']}>
        <View style={styles.hero}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/map')} style={styles.back}>
              <Image source={require('../../../assets/verda/alerts/back.png')} style={styles.icon20} />
            </Pressable>
            <View>
              <Text style={styles.title}>Zone {bed.id}</Text>
              <Text style={styles.lightText}>{bed.crop} · {bed.plants} plants</Text>
            </View>
          </View>
          <Text accessibilityRole="header" style={styles.status}>{status}</Text>
          <Text style={styles.lightText}>{cooling || watering ? 'Device state updated' : 'Current device state'}</Text>
        </View>
        <View style={styles.sheet}>
          {!!commandError && <Text accessibilityRole="alert" style={styles.commandError}>{commandError}</Text>}
          <View style={styles.devices}>
            <View style={styles.device}>
              <View style={styles.deviceIcon}><Image source={require('../../../assets/verda/home/imgIconDrop1.svg')} style={styles.icon20} /></View>
              <View style={styles.deviceCopy}><Text style={styles.label}>Watering</Text>
                <Text style={styles.note}>{pending?.device === 'water' ? 'Sending…' : watering ? 'On ✓ Confirmed in 1 s' : 'Off. Tap to water'}</Text></View>
              <Switch accessibilityLabel="Watering" disabled={!!pending} value={watering}
                onValueChange={(value) => { setCommandError(''); setPending({ device: 'water', value }); }} trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
            </View>
            <View style={[styles.device, styles.separator]}>
              <Image source={require('../../../assets/verda/zones/wind.png')} style={styles.deviceIcon} />
              <View style={styles.deviceCopy}><Text style={styles.label}>Roof vents</Text>
                <Text style={styles.note}>{pending?.device === 'vents' ? 'Sending…' : cooling ? 'Open ✓ Confirmed in 2 s' : 'Closed. Tap to open'}</Text></View>
              <Switch accessibilityLabel="Roof vents" disabled={!!pending} value={cooling}
                onValueChange={(value) => { setCommandError(''); setPending({ device: 'vents', value }); }} trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
            </View>
          </View>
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
  commandError: { fontFamily: 'Onest', color: palette.error, fontSize: 13, lineHeight: 18 },
  metrics: { backgroundColor: palette.white, borderRadius: 26, flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, paddingVertical: 18 },
  metric: { width: '50%', alignItems: 'center', gap: 3 },
  gauge: { width: 116, height: 116, borderRadius: 58, borderWidth: 12, borderColor: palette.cream, borderBottomColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  metricValue: { fontFamily: 'Onest', fontSize: 30, color: palette.forest },
});
