import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, palette } from '@/components/verda-auth';
import { useVerdaDemo, type ZoneId } from '@/components/verda-demo';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import {
  cloudErrorMessage, fetchDeviceStates, fetchGreenhouseSettings, runGreenhouseAutomation,
  saveDeviceState, saveGreenhouseSettings, type GreenhouseLimits,
} from '@/data';

const modes = ['Manual', 'Auto'] as const;

export default function ControlScreen() {
  const { mode, setMode, watering, setWatering, cooling, setCooling, lights, setLights, heater, setHeater, rule, setRule, settings, setSettings } = useVerdaDemo();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const auto = mode === 'Auto';
  const maxCelsius = Number(settings.profiles.Cucumber?.airMax ?? 28);
  const ventLimit = settings.unit === 'Fahrenheit' ? Math.round((maxCelsius * 1.8 + 32) * 10) / 10 : maxCelsius;
  const degreeUnit = settings.unit === 'Fahrenheit' ? '°F' : '°C';

  useEffect(() => {
    let active = true;
    fetchGreenhouseSettings().then((saved) => {
      if (!active || !saved) return;
      if (saved.mode === 'Manual' || saved.mode === 'Auto') setMode(saved.mode);
      if (saved.profiles && saved.lights && saved.quiet && saved.unit) {
        setSettings({ profiles: saved.profiles as GreenhouseLimits['profiles'], lights: saved.lights, quiet: saved.quiet, unit: saved.unit });
      }
      if (saved.watering) setRule({ ...saved.watering, zones: saved.watering.zones as ZoneId[] });
    }).catch((cause) => {
      if (active) setMessage(cloudErrorMessage(cause));
    });
    return () => { active = false; };
  }, [setMode, setRule, setSettings]);

  useEffect(() => {
    let active = true;
    fetchDeviceStates().then((states) => {
      if (!active) return;
      setWatering(states.B_watering?.enabled ?? false);
      setCooling(states.A_vents?.enabled ?? false);
      setLights(states.A_growLights?.enabled ?? false);
      setHeater(states.A_heater?.enabled ?? false);
    }).catch((cause) => {
      if (active) setMessage(cloudErrorMessage(cause));
    });
    return () => { active = false; };
  }, [setCooling, setHeater, setLights, setWatering]);

  const persistSettings = useCallback(async (nextMode: 'Manual' | 'Auto') => {
    const saved: GreenhouseLimits = {
      profiles: settings.profiles as GreenhouseLimits['profiles'],
      lights: settings.lights,
      quiet: settings.quiet,
      unit: settings.unit,
      watering: rule,
      mode: nextMode,
    };
    await saveGreenhouseSettings(saved);
  }, [settings, rule]);

  async function changeMode(next: 'Manual' | 'Auto') {
    setBusy(true);
    setMessage('');
    try {
      await persistSettings(next);
      if (next === 'Auto') {
        const states = await runGreenhouseAutomation();
        setCooling(states.A?.vents ?? false);
        setWatering(states.B?.watering ?? false);
        setLights(states.A?.growLights ?? false);
      }
      setMode(next);
    } catch (cause) {
      setMessage(cloudErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function changeDevice(zoneId: string, device: string, enabled: boolean, updateLocal: (value: boolean) => void) {
    setBusy(true);
    setMessage('');
    try {
      await saveDeviceState(zoneId, device, enabled);
      updateLocal(enabled);
    } catch (cause) {
      setMessage(cloudErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const devices = [
    { title: 'Watering', zone: 'B', device: 'watering', on: watering, set: setWatering, note: watering ? 'On' : 'Off', icon: require('../../assets/verda/home/imgIconDrop1.svg') },
    { title: 'Roof vents', zone: 'A', device: 'vents', on: cooling, set: setCooling, note: cooling ? 'Open' : 'Closed', icon: require('../../assets/verda/zones/wind.png') },
    { title: 'Grow lights', zone: 'A', device: 'growLights', on: lights, set: setLights, note: lights ? 'On' : 'Off', icon: require('../../assets/verda/home/imgIconSun.svg') },
    { title: 'Frost heater', zone: 'A', device: 'heater', on: heater, set: setHeater, note: heater ? 'On' : 'Off', icon: require('../../assets/verda/tabs/heater.png') },
  ];
  const rules = [
    { title: `Cucumber soil below ${rule.threshold}%`, note: `Water for ${rule.minutes} min · Zones ${rule.zones.join(', ')}`, route: '/watering-rule' },
    { title: `Air above ${ventLimit}${degreeUnit}`, note: 'Open roof vents', route: '/settings' },
    { title: settings.lights, note: 'Grow lights on', route: '/settings' },
  ] as const;

  return (
    <VerdaSheet title="Control" subtitle={auto ? 'VERDA runs the saved rules' : 'You decide when devices run'} tabs>
      <Segments items={modes} value={mode} onChange={(next) => { void changeMode(next); }} />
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
        <Text style={ui.heading}>Automation status</Text>
        <Text style={ui.note}>Auto mode evaluates the latest Firestore zone readings when enabled and when the sensor simulator runs.</Text>
      </>}
      <View style={ui.card}>
        {(auto ? devices.slice(0, 3) : devices).map((item, index) => (
          <View key={item.title} style={[ui.row, index > 0 && ui.divider]}>
            <View style={ui.badge}><Image source={item.icon} style={item.title === 'Roof vents' ? styles.wind : ui.icon} /></View>
            <View style={ui.copy}><Text style={ui.title}>{item.title}</Text><Text style={ui.note}>{auto ? 'Managed by saved automation rules' : item.note}</Text></View>
            <Switch accessibilityLabel={item.title} value={item.on} onValueChange={(value) => {
              void changeDevice(item.zone, item.device, value, item.set);
            }} disabled={auto || busy}
              trackColor={{ true: palette.green, false: palette.switchOff }} ios_backgroundColor={palette.switchOff} />
          </View>
        ))}
      </View>
      {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
      {busy && <Text style={ui.note}>Saving to Firebase…</Text>}
      {!auto && <>
        <View style={styles.tip}>
          <Image source={require('../../assets/verda/tabs/info.png')} style={ui.icon} />
          <View style={ui.copy}>
            <Text style={ui.title}>Manual mode</Text>
            <Text style={ui.note}>Device requests are saved to the greenhouse device state in Firestore.</Text>
          </View>
        </View>
        <Button label="Switch to Auto" onPress={() => { void changeMode('Auto'); }} />
      </>}
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  wind: { width: 40, height: 40, borderRadius: 20 },
  error: { color: palette.error, fontFamily: 'Onest', fontSize: 13 },
});
