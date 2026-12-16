import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authText, Brand, Button, palette, Scene, screenSpacing } from '@/components/verda-auth';
import { firebaseConfigError, signIn, signInErrorMessage } from '@/data';
import { useLanguage } from '@/i18n';

export default function LoginScreen() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(firebaseConfigError);
  const showError = error !== null;

  async function logIn() {
    if (!email.trim() || !password) {
      setError(t('Enter your email and password.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      setPassword('');
      router.replace('/home');
    } catch (cause) {
      setError(signInErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Scene login />
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.hero}>
              <Brand />
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={authText.title}>{t('Welcome back')}</Text>
                <Text style={authText.body}>{t('Your greenhouse is visible only to you.')}</Text>
              </View>
            </View>
            <View style={styles.sheet}>
              <View style={styles.field}>
                <Text style={styles.label}>{t('Email')}</Text>
                <View style={styles.inputShell}>
                  <Image style={styles.icon} source={require('../../assets/verda/1-imgIconMail.svg')} />
                  <TextInput accessibilityLabel={t('Email')} style={styles.input} placeholder="aigerim@verda.app"
                    placeholderTextColor="#5F6D65" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                    autoComplete="email" textContentType="username" value={email} onChangeText={setEmail} editable={!busy} />
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>{t('Password')}</Text>
                <View style={[styles.inputShell, showError && styles.invalid]}>
                  <Image style={styles.icon} source={require('../../assets/verda/1-imgIconLock.svg')}
                    tintColor={showError ? palette.error : undefined} />
                  <TextInput accessibilityLabel={t('Password')} style={styles.input}
                    placeholder={showError ? '••••••••' : '••••••••••••'} placeholderTextColor="#5F6D65" secureTextEntry
                    autoComplete="password" textContentType="password" value={password} editable={!busy}
                    onChangeText={(text) => { setPassword(text); if (error && !firebaseConfigError) setError(null); }}
                    onSubmitEditing={logIn} returnKeyType="go" />
                </View>
                {showError && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
              </View>
              {busy ? <ActivityIndicator color={palette.green} style={styles.busy} />
                : <Button label={showError && !firebaseConfigError ? t('Try again') : t('Log in')} onPress={logIn} />}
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
  busy: { minHeight: 52 },
  error: { fontFamily: 'Onest', color: palette.error, fontSize: 13, lineHeight: 18 },
});
