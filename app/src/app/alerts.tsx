import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { cloudErrorMessage, fetchGreenhouseAlerts, markGreenhouseAlertRead, type GreenhouseAlert } from '@/data';

const iconFor = (type: string) => {
  if (type === 'heat') return require('../../assets/verda/alerts/heat.png');
  if (type === 'dry') return require('../../assets/verda/alerts/dry.png');
  if (type === 'frost') return require('../../assets/verda/alerts/frost.png');
  if (type === 'vents') return require('../../assets/verda/alerts/wind.png');
  return require('../../assets/verda/alerts/check.png');
};

const timeLabel = (date: Date | null) => date
  ? date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : 'Just now';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<GreenhouseAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAlerts(await fetchGreenhouseAlerts());
    } catch (cause) {
      setError(cloudErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function openAlert(alert: GreenhouseAlert) {
    if (!alert.read) {
      try {
        await markGreenhouseAlertRead(alert.id);
        setAlerts((items) => items.map((item) => item.id === alert.id ? { ...item, read: true } : item));
      } catch (cause) {
        setError(cloudErrorMessage(cause));
      }
    }
    if (alert.type === 'frost') router.push('/cold-night');
    else if (alert.zoneId) router.push({ pathname: '/zone/[id]', params: { id: alert.zoneId } });
  }

  const unread = alerts.filter((item) => !item.read).length;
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
              <Text style={[styles.caption, styles.headerText]}>{unread} unread · Firestore</Text>
            </View>
            <Pressable onPress={() => void load()} accessibilityRole="button" style={styles.refresh}>
              <Text style={styles.refreshText}>Refresh</Text>
            </Pressable>
          </View>
          <View style={styles.sheet}>
            {loading && <ActivityIndicator color={palette.green} />}
            {!!error && <View accessibilityRole="alert" style={styles.message}><Text style={styles.title}>{error}</Text></View>}
            {!loading && !error && alerts.length === 0 && (
              <View style={styles.message}>
                <Text style={styles.title}>No alerts yet</Text>
                <Text style={styles.caption}>New alerts will appear when a greenhouse reading moves outside its saved limits.</Text>
              </View>
            )}
            {alerts.length > 0 && <>
              <Text accessibilityRole="header" style={styles.groupTitle}>Recent alerts</Text>
              <View style={styles.card}>
                {alerts.map((alert, index) => (
                  <Pressable key={alert.id} accessibilityRole="button" onPress={() => void openAlert(alert)}
                    style={[styles.row, index > 0 && styles.separator, !alert.read && styles.unread]}>
                    <Image source={iconFor(alert.type)} style={styles.icon} />
                    <View style={styles.copy}>
                      <Text style={styles.title}>{alert.title}</Text>
                      <Text style={styles.caption}>{alert.detail}</Text>
                      <Text style={styles.caption}>{timeLabel(alert.createdAt)}</Text>
                    </View>
                    {!alert.read && <View style={styles.dot} />}
                    <Image source={require('../../assets/verda/alerts/chevron.png')} style={styles.smallIcon} />
                  </Pressable>
                ))}
              </View>
            </>}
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
  headerCopy: { paddingTop: 1, gap: 2, flex: 1 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#E1E7E0', backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'Onest', fontSize: 18, lineHeight: 24, color: palette.white },
  headerText: { color: palette.white },
  refresh: { backgroundColor: palette.white, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 9 },
  refreshText: { fontFamily: 'Onest', fontSize: 12, color: palette.forest },
  sheet: { flexGrow: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: palette.cream, paddingHorizontal: screenSpacing.sheetInset, paddingTop: 20, paddingBottom: 32, gap: screenSpacing.sectionGap },
  groupTitle: { fontFamily: 'Onest', fontSize: 18, lineHeight: 24, color: palette.forest },
  card: { backgroundColor: palette.white, borderRadius: 28, paddingHorizontal: 16, paddingVertical: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15 },
  unread: { backgroundColor: '#F7FAF4' },
  separator: { borderTopWidth: 1, borderTopColor: '#E1E7E0' },
  icon: { width: 40, height: 40 },
  smallIcon: { width: 20, height: 20 },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20, color: palette.forest },
  caption: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18, color: '#5F6D65' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1F8A4C' },
  message: { backgroundColor: palette.white, borderRadius: 24, padding: 18, gap: 6 },
});
