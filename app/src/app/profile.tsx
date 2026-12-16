import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { palette } from '@/components/verda-auth';
import { signOut, useGreenhouse } from '@/data';
import { useLanguage } from '@/i18n';
import { LanguageSwitch, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

const links = [
  { route: '/map', icon: require('../../assets/verda/tabs/greenhouse.png') },
  { route: '/settings', icon: require('../../assets/verda/home/imgIconControl.svg') },
] as const;

export default function ProfileScreen() {
  const { t } = useLanguage();
  const { user, settings, saveSettings, greenhouseName, zones, online, status, testOffline, setTestOffline } = useGreenhouse();
  const [problem, setProblem] = useState<string | null>(null);
  const name = user?.displayName || (user?.email ? user.email.split('@')[0].replace(/^./, (c) => c.toUpperCase()) : t('Signed out'));

  async function setPushAlerts(value: boolean) {
    setProblem(null);
    try { await saveSettings({ ...settings, pushAlerts: value }); } catch (cause) { setProblem(cause instanceof Error ? cause.message : t('Could not save.')); }
  }

  async function logOut() {
    try { await signOut(); } finally { router.dismissTo('/'); }
  }
  return (
    <VerdaSheet title={t('Profile')} tabs>
      <View style={styles.identity}>
        <Image source={require('../../assets/verda/tabs/avatar.webp')} style={styles.avatar} />
        <View style={ui.copy}><Text style={ui.heading}>{name}</Text><Text style={ui.note}>{user?.email ?? ''}</Text></View>
      </View>
      <View style={ui.card}>
        {links.map((item) => item.route === '/map'
          ? { ...item, title: greenhouseName, note: zones.length ? t('Unheated, {n} bed, Almaty dacha|Unheated, {n} beds, Almaty dacha', { n: zones.length }) : t('Nothing to show for this account') }
          : { ...item, title: t('Settings'), note: t('Limits, schedule and units') }).map((item, index) => (
          <Pressable key={item.route} accessibilityRole="button" onPress={() => router.push(item.route)}
            style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={item.icon} style={ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{item.note}</Text></View>
            <Image source={require('../../assets/verda/alerts/chevron.png')} style={ui.icon} />
          </Pressable>
        ))}
        <View style={[ui.row, ui.divider]}>
          <View style={ui.badge}><Image source={require('../../assets/verda/home/imgIconBell.svg')} style={ui.icon} /></View>
          <View style={ui.copy}><Text style={ui.title}>{t('Push alerts')}</Text><Text style={ui.note}>{t('In-app alerts for heat, dry soil and frost')}</Text></View>
          <Switch accessibilityLabel={t('Push alerts')} value={settings.pushAlerts} onValueChange={setPushAlerts} disabled={!online || status !== 'ready'}
            trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
        </View>
      </View>
      <Text style={ui.heading}>{t('Language')}</Text>
      <LanguageSwitch />
      {__DEV__ && (
        <View style={ui.card}>
          <View style={ui.row}>
            <View style={ui.copy}><Text style={ui.title}>Test: no connection</Text><Text style={ui.note}>Development build only. Cuts the app off Firebase as if the internet were down.</Text></View>
            <Switch accessibilityLabel="Test: no connection" value={testOffline} onValueChange={setTestOffline}
              trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
          </View>
        </View>
      )}
      {problem && <Text accessibilityRole="alert" style={styles.logoutText}>{problem}</Text>}
      <Pressable accessibilityRole="button" onPress={logOut} style={styles.logout}>
        <Text style={styles.logoutText}>{t('Log out')}</Text>
      </Pressable>
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  logout: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.white },
  logoutText: { color: palette.error, fontFamily: 'Onest', fontSize: 15 },
});
