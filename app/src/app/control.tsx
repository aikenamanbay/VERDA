import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { formatTemp, HEATER, irrigationId, LIGHTS, VENTS, useGreenhouse, wateringWaits, type Device } from '@/data';

const modes = ['Manual', 'Auto'] as const;
const icons = {
  irrigation: require('../../assets/verda/home/imgIconDrop1.svg'),
  ventilation: require('../../assets/verda/zones/wind.png'),
  growLights: require('../../assets/verda/home/imgIconSun.svg'),
  frostHeater: require('../../assets/verda/tabs/heater.png'),
};

export default function ControlScreen() {
  const { mode, setMode, devices, settings, online, setDevice, status, zones } = useGreenhouse();
  const [, setClock] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setClock((value) => value + 1), 15_000);
    return () => clearInterval(timer);
  }, []);
  const auto = mode === 'auto';
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const rule = settings.rules;
  const cucumberMax = settings.cropProfiles.Cucumber.airTempMax;

  const irrigation = Object.values(devices)
    .filter((device) => device.type === 'irrigation' && (rule.zoneIds.some((zone) => device.id === irrigationId(zone)) || device.isOn))
    .sort((a, b) => a.id.localeCompare(b.id));
  const rows: { device: Device; title: string }[] = [
    ...irrigation.map((device) => ({ device, title: `Watering, Zone ${device.zoneIds.join(', ')}` })),
    ...[VENTS, LIGHTS, HEATER].filter((id) => devices[id]).map((id) => ({
      device: devices[id],
      title: id === VENTS ? 'Roof vents' : id === LIGHTS ? 'Grow lights' : 'Frost heater',
    })),
  ];

  const stateText = (device: Device) => {
    if (pending === device.id) return 'Sending…';
    const on = device.type === 'ventilation' ? (device.isOn ? 'Open' : 'Closed') : device.isOn ? 'On' : 'Off';
    const until = device.isOn && device.runUntil ? ` until ${device.runUntil.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '';
    const by = device.source === 'auto' ? ' · by rule' : '';
    return `${device.type === 'frostHeater' ? 'Emergency backup. ' : ''}${on}${until}${by}`;
  };

  function showCommandError(cause: unknown, fallback: string) {
    const detail = cause instanceof Error ? cause.message : fallback;
    if (!detail.startsWith('No internet.')) setMessage({ text: detail, error: true });
  }

  async function toggle(device: Device, value: boolean, title: string) {
    if (!online) return;
    setMessage(null);
    setPending(device.id);
    try {
      const seconds = await setDevice(device.id, value);
      setMessage({ text: `${title}: ${device.type === 'ventilation' ? (value ? 'open' : 'closed') : value ? 'on' : 'off'} ✓ saved in ${seconds} s`, error: false });
    } catch (cause) {
      showCommandError(cause, 'The command failed.');
    } finally {
      setPending(null);
    }
  }

  async function changeMode(next: (typeof modes)[number]) {
    if (!online || next === (auto ? 'Auto' : 'Manual')) return;
    setMessage(null);
    try {
      await setMode(next === 'Auto' ? 'auto' : 'manual');
    } catch (cause) {
      showCommandError(cause, 'Could not change the mode.');
    }
  }

  const rules = [
    { title: `Soil below ${rule.soilMoistureBelow}%`, note: `Water for ${rule.waterMinutes} min, then wait ${rule.waitMinutes} min · Zones ${rule.zoneIds.join(', ')}`, route: '/watering-rule' },
    { title: `Air above crop limit (cucumber ${formatTemp(cucumberMax, settings.units)})`, note: 'Open on heat; close if a bed is too cold or all are 2° below their limits', route: '/settings' },
    { title: settings.schedule.growLights, note: `Grow lights on · No watering ${settings.schedule.noWatering}`, route: '/settings' },
  ] as const;

  return (
    <VerdaSheet title="Control" subtitle={auto ? 'VERDA runs the rules for you' : 'You decide when devices run'} tabs>
      <Segments items={modes} value={auto ? 'Auto' : 'Manual'} onChange={changeMode} />
      {/* Always one line, so the switches below do not jump when a command is sent or confirmed. */}
      {online ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[ui.title, message?.error && styles.error]}>
          {pending ? 'Sending…' : message?.text ?? (auto ? 'Switch to Manual to control devices yourself' : 'Tap a switch to control a device')}
        </Text>
      ) : (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[ui.note, styles.error]}>
          Offline. Commands are paused until the connection is back.
        </Text>
      )}
      {auto && <>
        <Text style={ui.heading}>Rules</Text>
        <View style={ui.card}>
          {rules.map((item, index) => (
            <Pressable key={item.route + index} accessibilityRole="button" onPress={() => router.push(item.route)}
              style={[ui.row, index > 0 && ui.divider]}>
              <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{item.note}</Text></View>
              <Image source={require('../../assets/verda/alerts/chevron.png')} style={ui.icon} />
            </Pressable>
          ))}
        </View>
        <Text style={ui.heading}>Running now</Text>
        {wateringWaits(zones, devices, settings).map((note) => <Text key={note} style={ui.note}>{note}</Text>)}
      </>}
      <View style={ui.card}>
        {status === 'loading' && <ActivityIndicator style={styles.loading} color={palette.green} />}
        {rows.map(({ device, title }, index) => (
          <View key={device.id} style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={icons[device.type]} style={device.type === 'ventilation' ? styles.wind : ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{title}</Text><Text style={ui.note}>{auto ? `Auto. ${stateText(device)}` : stateText(device)}</Text></View>
            <Switch accessibilityLabel={title} value={device.isOn} onValueChange={(value) => toggle(device, value, title)}
              disabled={auto || !online || pending !== null}
              trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
          </View>
        ))}
      </View>
      {!auto && <>
        <Text style={ui.note}>Other beds: open the zone on the Map to water it.</Text>
        <View style={styles.tip}>
          <Image source={require('../../assets/verda/tabs/info.png')} style={ui.icon} />
          <View style={ui.copy}>
            <Text style={ui.title}>Rules are paused in Manual</Text>
            <Text style={ui.note}>Switch to Auto and VERDA waters and ventilates by itself.</Text>
          </View>
        </View>
        <Button label="Switch to Auto" onPress={() => changeMode('Auto')} />
      </>}
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  wind: { width: 40, height: 40, borderRadius: 20 },
  loading: { paddingVertical: 20 },
  error: { color: palette.error },
});
