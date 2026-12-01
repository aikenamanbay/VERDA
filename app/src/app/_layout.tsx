import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { DemoProvider } from '@/components/verda-demo';
import { VerdaTabs } from '@/components/verda-tabs';

export default function RootLayout() {
  const [ready, error] = useFonts({ Onest: require('../../assets/verda/Onest.ttf') });
  if (!ready && !error) return null;
  return (
    <DemoProvider>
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
      </View>
    </DemoProvider>
  );
}
