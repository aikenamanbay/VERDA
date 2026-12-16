import { Image } from 'expo-image';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { palette } from '@/components/verda-auth';

const tabs = [
  { label: 'Home', route: '/home', icon: require('../../assets/verda/home/imgIconHome.svg') },
  { label: 'Map', route: '/map', icon: require('../../assets/verda/home/imgIconMap.svg') },
  { label: 'Control tab', route: '/control', icon: require('../../assets/verda/home/imgIconControl.svg') },
  { label: 'History', route: '/history', icon: require('../../assets/verda/home/imgIconHistory.svg') },
  { label: 'Profile', route: '/profile', icon: require('../../assets/verda/home/imgIconUser.svg') },
] as const;

export function VerdaTabs() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { frost } = useGlobalSearchParams<{ frost?: string }>();
  const index = tabs.findIndex((tab) => tab.route === pathname);
  const visible = index >= 0 && !(pathname === '/map' && frost === 'yes');
  const [position] = useState(() => new Animated.Value(0));
  const [tabWidth, setTabWidth] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const animation = Animated.timing(position, {
      toValue: index,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, position, visible]);

  if (!visible) return null;

  return (
    <View onLayout={(event) => setTabWidth((event.nativeEvent.layout.width - 12) / tabs.length)}
      style={[styles.bar, { bottom: Math.max(20, insets.bottom - 14), left: 20 + insets.left, right: 20 + insets.right }]}>
      {tabWidth > 0 && <Animated.View pointerEvents="none" style={[styles.indicator, {
        width: tabWidth,
        transform: [{ translateX: position.interpolate({ inputRange: [0, tabs.length - 1], outputRange: [0, tabWidth * (tabs.length - 1)] }) }],
      }]} />}
      {tabs.map(({ label, route, icon }, tabIndex) => {
        const selected = tabIndex === index;
        return (
          <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected }}
            disabled={selected} onPress={() => router.dismissTo(route)}
            style={styles.tab}>
            <Image source={icon} tintColor={selected ? palette.forest : '#5F6D65'} style={styles.icon} />
            <Text style={[styles.label, selected && styles.selectedLabel]}>{t(label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', minHeight: 68, borderRadius: 34, padding: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', boxShadow: '0px 8px 14px rgba(13,38,26,0.16)' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2, borderRadius: 28 },
  indicator: { position: 'absolute', left: 6, top: 6, bottom: 6, borderRadius: 28, backgroundColor: palette.lime },
  label: { fontFamily: 'Onest', fontSize: 11, lineHeight: 14, color: '#5F6D65' },
  selectedLabel: { color: palette.forest },
  icon: { width: 24, height: 24 },
});
