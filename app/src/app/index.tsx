import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authText, Brand, Button, Scene, screenSpacing } from '@/components/verda-auth';
import { LanguageSwitch } from '@/components/verda-sheet';
import { useLanguage } from '@/i18n';

export default function WelcomeScreen() {
  const { t } = useLanguage();
  return (
    <View style={styles.screen}>
      <Scene />
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Brand />
          <Text accessibilityRole="header" style={authText.title}>{t('Know which bed needs you.')}</Text>
          <Text style={authText.body}>{t('See every bed live, act from anywhere, and be ready before a cold night.')}</Text>
          <View style={styles.screen} />
          <LanguageSwitch />
          <Button label={t('Log in')} tone="lime" onPress={() => router.push('/login')} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: 24, paddingHorizontal: screenSpacing.heroInset, paddingTop: 24, paddingBottom: 40 },
});
