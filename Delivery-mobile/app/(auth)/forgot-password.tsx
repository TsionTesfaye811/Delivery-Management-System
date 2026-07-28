import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { BrandMark } from '@/components/ui/BrandMark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ message: string; resetToken?: string } | null>(null);
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();

  const submit = async () => {
    if (!email.trim()) {
      setError('Enter the email on your account.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await api.forgotPassword({ email: email.trim() });
      setDone({
        message: data?.message || 'If that email is registered, you can continue.',
        resetToken: data?.resetToken || '',
      });
    } catch (err: any) {
      setError(err.message || 'Could not start password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.topBar}>
        <BrandMark size="sm" />
        <ThemeToggle />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: c.text }]}>Forgot password</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Enter the email on your account and we’ll help you set a new password.
          </Text>

          {done ? (
            <View style={{ gap: 16 }}>
              <View style={[styles.okBox, { backgroundColor: c.successSoft }]}>
                <Text style={{ color: c.success, fontWeight: '600' }}>{done.message}</Text>
              </View>
              {done.resetToken ? (
                <PrimaryButton
                  title="Continue to set new password"
                  onPress={() =>
                    router.push(
                      href(`/(auth)/reset-password?token=${encodeURIComponent(done.resetToken!)}`)
                    )
                  }
                />
              ) : (
                <Text style={{ color: c.textMuted, fontSize: 14 }}>
                  If you don’t see a next step, check that the email matches your account and try again.
                </Text>
              )}
              <Text style={[styles.footer, { color: c.textMuted }]}>
                <Link href="/(auth)/login" style={{ color: c.primaryDark, fontWeight: '800' }}>
                  Back to sign in
                </Link>
              </Text>
            </View>
          ) : (
            <>
              {error ? (
                <View style={[styles.errorBox, { backgroundColor: c.dangerSoft }]}>
                  <Text style={{ color: c.danger, fontWeight: '600' }}>{error}</Text>
                </View>
              ) : null}
              <Text style={[styles.label, { color: c.text }]}>Email</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
                placeholder="you@example.com"
                placeholderTextColor={c.textSoft}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <PrimaryButton title="Continue" onPress={submit} loading={loading} style={{ marginTop: 20 }} />
              <Text style={[styles.footer, { color: c.textMuted }]}>
                <Link href="/(auth)/login" style={{ color: c.primaryDark, fontWeight: '800' }}>
                  Back to sign in
                </Link>
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  container: { padding: 24, paddingTop: 16, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '900' },
  subtitle: { marginTop: 6, marginBottom: 20, fontSize: 15, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 10 },
  input: {
    minHeight: 50,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  errorBox: { borderRadius: 12, padding: 12, marginBottom: 8 },
  okBox: { borderRadius: 12, padding: 12 },
  footer: { marginTop: 24, textAlign: 'center', fontSize: 14 },
});
