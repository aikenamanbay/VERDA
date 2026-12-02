import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';

const groups = [
  {
    title: 'Now',
    showChevron: true,
    alerts: [
      { title: 'Zone A is overheating', detail: '31°, limit 28°. Vents are closed.', time: '5 min ago', icon: require('../../assets/verda/alerts/heat.png'), href: { pathname: '/zone/[id]', params: { id: 'A' } } },
      { title: 'Zone B is dry', detail: 'Soil 28%, limit 30%.', time: '12 min ago', icon: require('../../assets/verda/alerts/dry.png'), href: { pathname: '/zone/[id]', params: { id: 'B' } } },
      { title: 'Frost tonight', detail: '−2° at 04:00. 2 things to do.', time: '30 min ago', icon: require('../../assets/verda/alerts/frost.png'), href: '/cold-night' },
    ],
  },
  {
    title: 'Earlier',
    showChevron: false,
    alerts: [
      { title: 'Watering finished', detail: 'Zone E, ran for 2 min.', time: 'Yesterday, 18:10', icon: require('../../assets/verda/alerts/check.png') },
      { title: 'Vents opened by rule', detail: 'Air reached 29°.', time: 'Yesterday, 13:05', icon: require('../../assets/verda/alerts/wind.png') },
    ],
  },
] as const;

export default function AlertsScreen() {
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
            <Pressable accessibilityLabel="Back to Home" accessibilityRole="button"
              onPress={() => router.dismissTo('/home')} style={styles.back}>
              <Image source={require('../../assets/verda/alerts/back.png')} style={styles.smallIcon} />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text accessibilityRole="header" style={styles.heading}>Alerts</Text>
              <Text style={[styles.caption, styles.headerText]}>{groups[0].alerts.length} unread</Text>
            </View>
          </View>
          <View style={styles.sheet}>
            {groups.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text accessibilityRole="header" style={styles.groupTitle}>{group.title}</Text>
                <View style={styles.card}>
                  {group.alerts.map((alert, index) => (
                    <Pressable key={alert.title} style={[styles.row, index > 0 && styles.separator]}
                      disabled={!('href' in alert)} accessibilityRole={'href' in alert ? 'button' : undefined}
                      onPress={() => { if ('href' in alert) router.push(alert.href); }}>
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
  caption: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18, color: '#5F6D65' },
});
