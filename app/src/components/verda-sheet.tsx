import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { languageNames, languages, useLanguage } from '@/i18n';

import { palette, screenSpacing } from '@/components/verda-auth';

export function VerdaSheet({ title, subtitle, onBack, tabs = false, children }: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  tabs?: boolean;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}>
        <Image source={require('../../assets/verda/tabs/control.webp')} style={styles.scene} contentFit="cover" />
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <View style={styles.hero}>
            {onBack && <Pressable accessibilityRole="button" accessibilityLabel={t('Back')} onPress={onBack} style={styles.back}>
              <Image source={require('../../assets/verda/alerts/back.png')} style={styles.icon} />
            </Pressable>}
            <View style={styles.heroCopy}>
              <Text accessibilityRole="header" style={[styles.title, onBack && styles.smallTitle]}>{title}</Text>
              {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
            </View>
          </View>
          <View style={[styles.sheet, tabs && styles.tabPadding]}>{children}</View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

export function Segments<T extends string>({ items, value, onChange, labels }: {
  items: readonly T[];
  /** Text shown for an item. */
  labels: (item: T) => string;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {items.map((item) => (
        <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === value }}
          onPress={() => onChange(item)} style={[styles.segment, item === value && styles.active]}>
          <Text style={styles.segmentText}>{labels(item)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** English / Русский / Қазақша. Changes every screen at once. */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return <Segments items={languages} value={language} onChange={setLanguage} labels={(item) => languageNames[item]} />;
}

export const sheetStyles = StyleSheet.create({
  card: { backgroundColor: palette.white, borderRadius: 26, paddingHorizontal: 16 },
  row: { minHeight: 69, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: '#E1E7E0' },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: 'Onest', fontSize: 15, lineHeight: 20, color: palette.forest },
  note: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18, color: '#5F6D65' },
  heading: { fontFamily: 'Onest', fontSize: 18, lineHeight: 24, color: palette.forest },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 20, height: 20 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.cream },
  scroll: { flexGrow: 1 },
  safe: { flex: 1 },
  scene: { position: 'absolute', top: -20, left: 0, right: 0, height: 590 },
  hero: { minHeight: 122, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroCopy: { flex: 1, gap: 2 },
  title: { fontFamily: 'Onest', fontSize: 26, lineHeight: 31, color: palette.white },
  smallTitle: { fontSize: 18, lineHeight: 24 },
  subtitle: { fontFamily: 'Onest', fontSize: 13, lineHeight: 18, color: palette.white },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 20, height: 20, borderRadius: 10 },
  sheet: { flexGrow: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: palette.cream, padding: screenSpacing.sheetInset, paddingBottom: 40, gap: screenSpacing.sectionGap },
  tabPadding: { paddingBottom: 108 },
  segments: { backgroundColor: palette.white, borderRadius: 26, padding: 4, flexDirection: 'row' },
  segment: { flex: 1, minHeight: 41, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: palette.lime },
  segmentText: { fontFamily: 'Onest', color: palette.forest, fontSize: 13 },
});
