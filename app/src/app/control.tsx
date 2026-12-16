import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { showWindow, formatTemp, HEATER, irrigationId, LIGHTS, VENTS, useGreenhouse, wateringWaits, type Device } from '@/data';
import { useLanguage } from '@/i18n';

const modes = ['Manual', 'Auto'] as const;
const icons = {
  irrigation: require('../../assets/verda/home/imgIconDrop1.svg'),
  ventilation: require('../../assets/verda/zones/wind.png'),
  growLights: require('../../assets/verda/home/imgIconSun.svg'),
  frostHeater: require('../../assets/verda/tabs/heater.png'),
};

export default function ControlScreen() {
  const { t } = useLanguage();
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
    ...irrigation.map((device) => ({ device, title: t('Watering, Zone {zone}', { zone: device.zoneIds.join(', ') }) })),
    ...[VENTS, LIGHTS, HEATER].filter((id) => devices[id]).map((id) => ({
      device: devices[id],
      title: id === VENTS ? t('Roof vents') : id === LIGHTS ? t('Grow lights') : t('Frost heater'),
    })),
  ];

  const stateText = (device: Device) => {
    if (pending === device.id) return t('Sending…');
    const on = device.type === 'ventilation' ? (device.isOn ? t('Open') : t('Closed')) : !device.isOn ? t('Off')
      : device.runUntil ? t('On until {time}', { time: device.runUntil.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }) : t('On');
    const by = device.source === 'auto' ? ` · ${t('by rule')}` : '';
    return `${device.type === 'frostHeater' ? `${t('Emergency backup.')} ` : ''}${on}${by}`;
  };

  function showCommandError(cause: unknown, fallback: string) {
    const detail = cause instanceof Error ? cause.message : fallback;
    if (detail !== t('No internet. The command was not sent. Try again when the connection is back.')) setMessage({ text: detail, error: true });
  }

  async function toggle(device: Device, value: boolean, title: string) {
    if (!online) return;
    setMessage(null);
    setPending(device.id);
    try {
      const seconds = await setDevice(device.id, value);
      const done = device.type === 'ventilation' ? (value ? '{device}: open ✓ saved in {n} s' : '{device}: closed ✓ saved in {n} s')
        : value ? '{device}: on ✓ saved in {n} s' : '{device}: off ✓ saved in {n} s';
      setMessage({ text: t(done, { device: title, n: seconds }), error: false });
    } catch (cause) {
      showCommandError(cause, t('The command failed.'));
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
      showCommandError(cause, t('Could not change the mode.'));
    }
  }

  const rules = [
    { title: t('Soil below {value}%', { value: rule.soilMoistureBelow }), note: t('Water for {minutes} min, then wait {wait} min · Zones {zones}', { minutes: rule.waterMinutes, wait: rule.waitMinutes, zones: rule.zoneIds.join(', ') }), route: '/watering-rule' },
    { title: t('Air above crop limit (cucumber {temp})', { temp: formatTemp(cucumberMax, settings.units) }), note: t('Open on heat; close if a bed is too cold or all are 2° below their limits'), route: '/settings' },
    { title: showWindow(settings.schedule.growLights, t), note: t('Grow lights on · No watering {time}', { time: showWindow(settings.schedule.noWatering, t) }), route: '/settings' },
  ] as const;

  return (
    <VerdaSheet title={t('Control')} subtitle={auto ? t('VERDA runs the rules for you') : t('You decide when devices run')} tabs>
      <Segments items={modes} value={auto ? 'Auto' : 'Manual'} onChange={changeMode} labels={(item) => t(item)} />
      {/* Always one line, so the switches below do not jump when a command is sent or confirmed. */}
      {online ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[ui.title, message?.error && styles.error]}>
          {pending ? t('Sending…') : message?.text ?? (auto ? t('Switch to Manual to control devices yourself') : t('Tap a switch to control a device'))}
        </Text>
      ) : (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[ui.note, styles.error]}>
          {t('Offline. Commands are paused until the connection is back.')}
        </Text>
      )}
      {auto && <>
        <Text style={ui.heading}>{t('Rules')}</Text>
        <View style={ui.card}>
          {rules.map((item, index) => (
            <Pressable key={item.route + index} accessibilityRole="button" onPress={() => router.push(item.route)}
              style={[ui.row, index > 0 && ui.divider]}>
              <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{item.note}</Text></View>
              <Image source={require('../../assets/verda/alerts/chevron.png')} style={ui.icon} />
            </Pressable>
          ))}
        </View>
        <Text style={ui.heading}>{t('Running now')}</Text>
        {wateringWaits(zones, devices, settings, t).map((note) => <Text key={note} style={ui.note}>{note}</Text>)}
      </>}
      <View style={ui.card}>
        {status === 'loading' && <ActivityIndicator style={styles.loading} color={palette.green} />}
        {rows.map(({ device, title }, index) => (
          <View key={device.id} style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={icons[device.type]} style={device.type === 'ventilation' ? styles.wind : ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{title}</Text><Text style={ui.note}>{auto ? `${t('Auto')}. ${stateText(device)}` : stateText(device)}</Text></View>
            <Switch accessibilityLabel={title} value={device.isOn} onValueChange={(value) => toggle(device, value, title)}
              disabled={auto || !online || pending !== null}
              trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
          </View>
        ))}
      </View>
      {!auto && <>
        <Text style={ui.note}>{t('Other beds: open the zone on the Map to water it.')}</Text>
        <View style={styles.tip}>
          <Image source={require('../../assets/verda/tabs/info.png')} style={ui.icon} />
          <View style={ui.copy}>
            <Text style={ui.title}>{t('Rules are paused in Manual')}</Text>
            <Text style={ui.note}>{t('Switch to Auto and VERDA waters and ventilates by itself.')}</Text>
          </View>
        </View>
        <Button label={t('Switch to Auto')} onPress={() => changeMode('Auto')} />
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
