// App-wide status: in-app alert banner (M5) and the "no connection" banner (M8).
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette } from '@/components/verda-auth';
import { useGreenhouse } from '@/data';
import { useLanguage } from '@/i18n';

const publicRoutes = ['/', '/login'];
// What an account without a greenhouse may open: Home explains why it is empty, Profile lets it log out.
const noGreenhouseRoutes = [...publicRoutes, '/home', '/profile'];
const time = (date: Date | null) => (date ? date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—');

/** Sends logged-out users to Login and logged-in users past the Welcome screen. */
export function AuthGate() {
  const { status } = useGreenhouse();
  const pathname = usePathname();
  useEffect(() => {
    if (status === 'signedOut' && !publicRoutes.includes(pathname)) router.replace('/login');
    if (status !== 'signedOut' && status !== 'loading' && pathname === '/') router.replace('/home');
    if (status === 'noGreenhouse' && !noGreenhouseRoutes.includes(pathname)) router.replace('/home');
  }, [status, pathname]);
  return null;
}

export function StatusBanners() {
  const { t } = useLanguage();
  const { online, lastSync, status, banner, dismissBanner } = useGreenhouse();
  // Shown above the tab bar so it never covers a screen's back button or title.
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  if (publicRoutes.includes(pathname) || status === 'signedOut') return null;
  const showOffline = !online;
  // Home and Alerts already list every alert, so the banner is shown on the other screens.
  const showAlert = !!banner && !['/home', '/alerts', `/zone/${banner.zoneId}`].includes(pathname);
  if (!showOffline && !showAlert) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(20, insets.bottom - 14) + 80 }]}>
      {showOffline && (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.banner, styles.offline]}>
          <Text style={styles.icon}>⚠︎</Text>
          <View style={styles.copy}>
            <Text style={[styles.title, styles.offlineText]}>{t('No connection to the greenhouse')}</Text>
            <Text style={[styles.note, styles.offlineText]}>
              {t('Readings from {time} may be out of date. Controls are paused until the internet is back.', { time: time(lastSync) })}
            </Text>
          </View>
        </View>
      )}
      {showAlert && banner && (
        <View accessibilityRole="alert" style={[styles.banner, banner.severity === 'danger' ? styles.danger : styles.warning]}>
          <Pressable accessibilityRole="button" accessibilityHint={t('Opens the zone')} style={styles.openArea}
            onPress={() => { dismissBanner(); router.push({ pathname: '/zone/[id]', params: { id: banner.zoneId } }); }}>
            <Image source={banner.kind === 'dry' || banner.kind === 'wet' ? require('../../assets/verda/alerts/dry.png')
              : banner.kind === 'cold' ? require('../../assets/verda/alerts/frost.png') : require('../../assets/verda/alerts/heat.png')}
              style={styles.image} />
            <View style={styles.copy}>
              <Text style={[styles.title, { color: banner.severity === 'danger' ? '#B3261E' : '#7A4B00' }]}>{banner.title}</Text>
              <Text style={[styles.note, { color: banner.severity === 'danger' ? '#B3261E' : '#7A4B00' }]}>{banner.detail} {t('Tap to open.')}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Dismiss alert')} hitSlop={12} onPress={dismissBanner}>
            <Text style={styles.close}>✕</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, gap: 8, zIndex: 10 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, boxShadow: '0px 8px 14px rgba(13,38,26,0.18)' },
  offline: { backgroundColor: palette.forest },
  offlineText: { color: palette.white },
  danger: { backgroundColor: '#FDE7E4' },
  warning: { backgroundColor: '#FFF1D2' },
  icon: { fontSize: 20, color: palette.lime },
  image: { width: 32, height: 32 },
  openArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1, gap: 1 },
  title: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20 },
  note: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18 },
  close: { fontSize: 16, color: palette.forest, paddingHorizontal: 4 },
});
