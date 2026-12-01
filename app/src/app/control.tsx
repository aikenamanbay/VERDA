import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { useVerdaDemo } from '@/components/verda-demo';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

const modes = ['Manual', 'Auto'] as const;

export default function ControlScreen() {
  const { mode, setMode, watering, setWatering, cooling, setCooling, lights, setLights, heater, setHeater, rule, settings } = useVerdaDemo();
  const auto = mode === 'Auto';
  const maxCelsius = Number(settings.profiles.Cucumber?.airMax ?? 28);
  const ventLimit = settings.unit === 'Fahrenheit' ? Math.round((maxCelsius * 1.8 + 32) * 10) / 10 : maxCelsius;
  const degreeUnit = settings.unit === 'Fahrenheit' ? '°F' : '°C';
  const devices = [
    { title: 'Watering', on: watering, set: setWatering, note: watering ? 'On' : 'Off', icon: require('../../assets/verda/home/imgIconDrop1.svg') },
    { title: 'Roof vents', on: cooling, set: setCooling, note: cooling ? 'Open' : 'Closed', icon: require('../../assets/verda/zones/wind.png') },
    { title: 'Grow lights', on: lights, set: setLights, note: lights ? 'On' : 'Off', icon: require('../../assets/verda/home/imgIconSun.svg') },
    { title: 'Frost heater', on: heater, set: setHeater, note: heater ? 'Emergency backup. On' : 'Emergency backup. Off', icon: require('../../assets/verda/tabs/heater.png') },
  ];
  const rules = [
    { title: `Cucumber soil below ${rule.threshold}%`, note: `Water for ${rule.minutes} min · Zones ${rule.zones.join(', ')}`, route: '/watering-rule' },
    { title: `Air above ${ventLimit}${degreeUnit}`, note: 'Open roof vents', route: '/settings' },
    { title: settings.lights, note: 'Grow lights on', route: '/settings' },
  ] as const;

  return (
    <VerdaSheet title="Control" subtitle={auto ? 'VERDA runs the rules for you' : 'You decide when devices run'} tabs>
      <Segments items={modes} value={mode} onChange={setMode} />
      {auto && <>
        <Text style={ui.heading}>Rules</Text>
        <View style={ui.card}>
          {rules.map((item, index) => (
            <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.route)}
              style={[ui.row, index > 0 && ui.divider]}>
              <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{item.note}</Text></View>
              <Image source={require('../../assets/verda/alerts/chevron.png')} style={ui.icon} />
            </Pressable>
          ))}
        </View>
        <Text style={ui.heading}>Running now</Text>
      </>}
      <View style={ui.card}>
        {(auto ? devices.slice(0, 3) : devices).map((item, index) => (
          <View key={item.title} style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={item.icon} style={item.title === 'Roof vents' ? styles.wind : ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{auto ? `Auto. ${item.note}` : item.note}</Text></View>
            <Switch accessibilityLabel={item.title} value={item.on} onValueChange={item.set} disabled={auto}
              trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
          </View>
        ))}
      </View>
      {!auto && <>
        <View style={styles.tip}>
          <Image source={require('../../assets/verda/tabs/info.png')} style={ui.icon} />
          <View style={ui.copy}>
            <Text style={ui.title}>Rules are paused in Manual</Text>
            <Text style={ui.note}>Switch to Auto and VERDA waters and ventilates by itself.</Text>
          </View>
        </View>
        <Button label="Switch to Auto" onPress={() => setMode('Auto')} />
      </>}
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  wind: { width: 40, height: 40, borderRadius: 20 },
});
