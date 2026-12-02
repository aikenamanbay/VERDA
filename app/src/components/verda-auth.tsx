import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const palette = { cream: '#EFF3EE', forest: '#13231A', lime: '#C9F25B', green: '#146236', white: '#FFFFFF', error: '#B3261E', switchOff: '#747974' };
export const screenSpacing = { heroInset: 20, sheetInset: 16, sectionGap: 12 };

export function Scene({ login = false }: { login?: boolean }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, login && styles.loginScene]}>
      <Image style={StyleSheet.absoluteFill} contentFit="cover" source={require('../../assets/verda/0-imgScene.png')} />
      <LinearGradient style={StyleSheet.absoluteFill} colors={['rgba(5,31,64,0)', 'rgba(5,31,64,0.45)']} />
    </View>
  );
}

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.symbol}>
        <View style={styles.crop}>
          <Image contentFit="fill" style={styles.logo} source={require('../../assets/verda/0-imgImage3.png')} />
        </View>
      </View>
      <Text style={styles.wordmark}>Verda</Text>
    </View>
  );
}

export function Button({ label, tone = 'green', onPress }: { label: string; tone?: 'green' | 'lime' | 'white'; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: palette[tone], opacity: pressed ? 0.8 : 1 }]}>
      <Text style={[authText.body, { color: tone === 'green' ? palette.white : palette.forest }]}>{label}</Text>
    </Pressable>
  );
}

export const authText = StyleSheet.create({
  title: { fontFamily: 'Onest', color: palette.white, fontSize: 40, lineHeight: 44, letterSpacing: -1.2 },
  body: { fontFamily: 'Onest', color: palette.white, fontSize: 15, lineHeight: 22, letterSpacing: -0.075 },
});

const styles = StyleSheet.create({
  loginScene: { top: -70, bottom: 'auto', height: 590 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  symbol: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#DDEBD9', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  crop: { width: 34, height: 42, overflow: 'hidden' },
  logo: { position: 'absolute', left: -22.56, top: -7.85, width: 102.39, height: 103.89 },
  wordmark: { fontFamily: 'Onest', fontSize: 26, lineHeight: 31, letterSpacing: -0.52, color: palette.white },
  button: { minHeight: 52, borderRadius: 26, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
});
