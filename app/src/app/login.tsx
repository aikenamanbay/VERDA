import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authText, Brand, Button, palette, Scene, screenSpacing } from '@/components/verda-auth';

export default function LoginScreen() {
  const [showError, setShowError] = useState(false);
  return (
    <View style={styles.screen}>
      <Scene login />
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.hero}>
              <Brand />
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={authText.title}>Welcome back</Text>
                <Text style={authText.body}>Your greenhouse is visible only to you.</Text>
              </View>
            </View>
            <View style={styles.sheet}>
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <View style={styles.inputShell}>
                  <Image style={styles.icon} source={require('../../assets/verda/1-imgIconMail.svg')} />
                  <TextInput accessibilityLabel="Email" style={styles.input} placeholder="aigerim@verda.app"
                    placeholderTextColor="#5F6D65" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={[styles.inputShell, showError && styles.invalid]}>
                  <Image style={styles.icon} source={require('../../assets/verda/1-imgIconLock.svg')}
                    tintColor={showError ? palette.error : undefined} />
                  <TextInput key={String(showError)} accessibilityLabel="Password" style={styles.input}
                    placeholder={showError ? '••••••••' : '••••••••••••'} placeholderTextColor="#5F6D65" secureTextEntry />
                </View>
                {showError && <Text accessibilityRole="alert" style={styles.error}>Wrong email or password. Check both and try again.</Text>}
              </View>
              {showError ? <Button label="Try again" onPress={() => setShowError(false)} /> : (
                <>
                  <Button label="Log in" onPress={() => router.replace('/home')} />
                  <Button label="Show wrong password state" tone="white" onPress={() => setShowError(true)} />
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  hero: { minHeight: 280, paddingTop: 10, paddingHorizontal: screenSpacing.heroInset, paddingBottom: 16, gap: 12 },
  heading: { paddingTop: 16, gap: 6 },
  sheet: { flexGrow: 1, backgroundColor: palette.cream, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: screenSpacing.sheetInset, paddingTop: 20, paddingBottom: 32, gap: screenSpacing.sectionGap },
  field: { gap: 8 },
  label: { fontFamily: 'Onest', color: palette.forest, fontSize: 13, lineHeight: 18 },
  inputShell: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12, borderRadius: 26, borderWidth: 1, borderColor: '#E1E7E0', backgroundColor: palette.white },
  icon: { width: 20, height: 20 },
  input: { flex: 1, paddingVertical: 8, fontFamily: 'Onest', color: palette.forest, fontSize: 15 },
  invalid: { borderColor: palette.error, backgroundColor: '#FDE7E4' },
  error: { fontFamily: 'Onest', color: palette.error, fontSize: 13, lineHeight: 18 },
});
