import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { AuthGate, StatusBanners } from '@/components/verda-status';
import { VerdaTabs } from '@/components/verda-tabs';
import { GreenhouseProvider } from '@/data';
import { LanguageProvider } from '@/i18n';

export default function RootLayout() {
  const [ready, error] = useFonts({ Onest: require('../../assets/verda/Onest.ttf') });
  if (!ready && !error) return null;
  return (
    <LanguageProvider>
      <GreenhouseProvider>
        <AuthGate />
        <StatusBar style="light" />
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="home" options={{ animation: 'fade' }} />
            <Stack.Screen name="map" options={{ animation: 'fade' }} />
            <Stack.Screen name="control" options={{ animation: 'fade' }} />
            <Stack.Screen name="history" options={{ animation: 'fade' }} />
            <Stack.Screen name="profile" options={{ animation: 'fade' }} />
            <Stack.Screen name="cold-night" options={{ animation: 'slide_from_right' }} />
          </Stack>
          <VerdaTabs />
          <StatusBanners />
        </View>
      </GreenhouseProvider>
    </LanguageProvider>
  );
}
