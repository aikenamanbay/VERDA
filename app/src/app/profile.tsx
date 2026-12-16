import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useState } from 'react';

import { palette } from '@/components/verda-auth';
import { useVerdaDemo } from '@/components/verda-demo';
import { sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { signOut } from '@/data';

const links = [
  { title: 'Verda Greenhouse', note: 'Unheated, 6 beds, Almaty dacha', route: '/map', icon: require('../../assets/verda/tabs/greenhouse.png') },
  { title: 'Settings', note: 'Limits, schedule and units', route: '/settings', icon: require('../../assets/verda/home/imgIconControl.svg') },
] as const;

export default function ProfileScreen() {
  const { pushAlerts, setPushAlerts } = useVerdaDemo();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function logOut() {
    setBusy(true);
    setError('');
    try {
      await signOut();
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not log out.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <VerdaSheet title="Profile" tabs>
      <View style={styles.identity}>
        <Image source={require('../../assets/verda/tabs/avatar.webp')} style={styles.avatar} />
        <View style={ui.copy}><Text style={ui.heading}>Aigerim</Text><Text style={ui.note}>aigerim@verda.app</Text></View>
      </View>
      <View style={ui.card}>
        {links.map((item, index) => (
          <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.route)}
            style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={item.icon} style={ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{item.note}</Text></View>
            <Image source={require('../../assets/verda/alerts/chevron.png')} style={ui.icon} />
          </Pressable>
        ))}
        <View style={[ui.row, ui.divider]}>
          <View style={ui.badge}><Image source={require('../../assets/verda/home/imgIconBell.svg')} style={ui.icon} /></View>
          <View style={ui.copy}><Text style={ui.title}>Push alerts</Text><Text style={ui.note}>Heat, dry soil and frost</Text></View>
          <Switch accessibilityLabel="Push alerts" value={pushAlerts} onValueChange={setPushAlerts}
            trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
        </View>
      </View>
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => { void logOut(); }} style={styles.logout}>
        <Text style={styles.logoutText}>{busy ? 'Logging out…' : 'Log out'}</Text>
      </Pressable>
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  logout: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.white },
  logoutText: { color: palette.error, fontFamily: 'Onest', fontSize: 15 },
  error: { color: palette.error, fontFamily: 'Onest', fontSize: 13 },
});
