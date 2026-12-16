import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { ago, formatTemp, localDate, reasonText, useGreenhouse } from '@/data';
import { useLanguage, type Translate } from '@/i18n';

const icons = {
  heat: require('../../assets/verda/alerts/heat.png'),
  cold: require('../../assets/verda/alerts/frost.png'),
  dry: require('../../assets/verda/alerts/dry.png'),
  wet: require('../../assets/verda/alerts/dry.png'),
  humid: require('../../assets/verda/alerts/wind.png'),
  airDry: require('../../assets/verda/alerts/wind.png'),
  frost: require('../../assets/verda/alerts/frost.png'),
  check: require('../../assets/verda/alerts/check.png'),
  wind: require('../../assets/verda/alerts/wind.png'),
};
const deviceName = (id: string, t: Translate) => id === 'roof-vents' ? t('Roof vents') : id === 'grow-lights' ? t('Grow lights')
  : id === 'frost-heater' ? t('Frost heater') : id.startsWith('irrigation-') ? t('Watering, Zone {zone}', { zone: id.slice(11) }) : id;

type Row = { key: string; title: string; detail: string; time: string; icon: number; href?: Href };

export default function AlertsScreen() {
  const { t, locale } = useLanguage();
  const { alerts, activity, forecast, checklist, devices, settings, updatedAt, status } = useGreenhouse();
  const now: Row[] = alerts.map((alert) => ({
    key: alert.id, title: alert.title, detail: alert.detail, time: updatedAt ? t('Reading {ago}', { ago: ago(updatedAt, t, locale) }) : '',
    icon: icons[alert.kind], href: { pathname: '/zone/[id]', params: { id: alert.zoneId } },
  }));
  if (forecast && forecast.outdoorLow <= 0 && forecast.forecastDate >= localDate()) {
    const todo = Number(devices['roof-vents']?.isOn ?? false) + Number(!checklist.seedlingsCovered);
    now.push({ key: 'frost', title: t('Frost tonight'), detail: t(todo === 0 ? '{temp} at {time}. You are ready.' : '{temp} at {time}. {n} thing to do.|{temp} at {time}. {n} things to do.', { temp: formatTemp(forecast.outdoorLow, settings.units), time: forecast.lowAt, n: todo }),
      time: forecast.forecastDate, icon: icons.frost, href: { pathname: '/cold-night', params: { from: 'alerts' } } });
  }
  const earlier: Row[] = activity.map((event) => ({
    key: event.id,
    title: `${t(event.deviceId === 'roof-vents' ? (event.isOn ? '{device} opened' : '{device} closed') : event.isOn ? '{device} on' : '{device} off', { device: deviceName(event.deviceId, t) })}${event.source === 'auto' ? ` ${t('by rule')}` : ''}`,
    detail: reasonText(event.reason, t), time: event.ts ? ago(event.ts, t, locale) : t('Sending…'), icon: !event.isOn ? icons.check : event.deviceId.startsWith('irrigation-') ? icons.dry : event.deviceId === 'frost-heater' ? icons.heat : icons.wind,
  }));
  const groups = [
    { title: t('Now'), showChevron: true, alerts: now, empty: status === 'ready' ? t('All readings are inside your limits.') : t('Loading…') },
    { title: t('Earlier'), showChevron: false, alerts: earlier, empty: t('No device activity yet.') },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.content}>
        <View pointerEvents="none" style={styles.scene}>
          <Image source={require('../../assets/verda/home/imgScene.png')} contentFit="cover" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(5,31,64,0)', 'rgba(5,31,64,0.45)']} style={StyleSheet.absoluteFill} />
        </View>
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <View style={styles.header}>
            <Pressable accessibilityLabel={t('Back to Home')} accessibilityRole="button"
              onPress={() => router.dismissTo('/home')} style={styles.back}>
              <Image source={require('../../assets/verda/alerts/back.png')} style={styles.smallIcon} />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text accessibilityRole="header" style={styles.heading}>{t('Alerts')}</Text>
              <Text style={[styles.caption, styles.headerText]}>{now.length === 0 ? t('Nothing needs you') : t('{n} now', { n: now.length })}</Text>
            </View>
          </View>
          <View style={styles.sheet}>
            {groups.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text accessibilityRole="header" style={styles.groupTitle}>{group.title}</Text>
                <View style={styles.card}>
                  {group.alerts.length === 0 && <Text style={[styles.caption, styles.empty]}>{group.empty}</Text>}
                  {group.alerts.map((alert, index) => (
                    <Pressable key={alert.key} style={[styles.row, index > 0 && styles.separator]}
                      disabled={!alert.href} accessibilityRole={alert.href ? 'button' : undefined}
                      onPress={() => { if (alert.href) router.push(alert.href); }}>
                      <Image source={alert.icon} style={styles.icon} />
                      <View style={styles.copy}>
                        <Text style={styles.title}>{alert.title}</Text>
                        <Text style={styles.caption}>{alert.detail}</Text>
                        <Text style={styles.caption}>{alert.time}</Text>
                      </View>
                      {group.showChevron && <Image source={require('../../assets/verda/alerts/chevron.png')} style={styles.smallIcon} />}
                    </Pressable>
                  ))}
                </View>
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
  content: { flexGrow: 1 },
  safe: { flex: 1 },
  scene: { position: 'absolute', top: -92, left: 0, right: 0, height: 590 },
  header: { minHeight: 122, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headerCopy: { paddingTop: 1, gap: 2 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#E1E7E0', backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'Onest', fontSize: 18, lineHeight: 24, color: palette.white },
  headerText: { color: palette.white },
  sheet: { flexGrow: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: palette.cream, paddingHorizontal: screenSpacing.sheetInset, paddingTop: 20, paddingBottom: 32, gap: screenSpacing.sectionGap },
  group: { gap: 12 },
  groupTitle: { fontFamily: 'Onest', fontSize: 18, lineHeight: 24, color: palette.forest },
  card: { backgroundColor: palette.white, borderRadius: 28, paddingHorizontal: 16, paddingVertical: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 15 },
  separator: { borderTopWidth: 1, borderTopColor: '#E1E7E0' },
  icon: { width: 40, height: 40 },
  smallIcon: { width: 20, height: 20 },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20, color: palette.forest },
  empty: { paddingVertical: 16 },
  caption: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18, color: '#5F6D65' },
});
