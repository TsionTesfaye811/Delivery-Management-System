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
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { BrandMark } from '@/components/ui/BrandMark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function ResetPasswordScreen() {
  const { token: tokenParam } = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(typeof tokenParam === 'string' ? tokenParam : '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();

  const submit = async () => {
    if (!token.trim()) {
      setError('Reset token is missing. Use the link from password reset.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await api.resetPassword({ token: token.trim(), password });
      setSuccess(data?.message || 'Password updated. You can sign in now.');
    } catch (err: any) {
      setError(err.message || 'Could not reset password.');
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
          <Text style={[styles.title, { color: c.text }]}>Set new password</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Choose a new password for your SpeedyDelivery account.
          </Text>

          {success ? (
            <View style={{ gap: 16 }}>
              <View style={[styles.okBox, { backgroundColor: c.successSoft }]}>
                <Text style={{ color: c.success, fontWeight: '600' }}>{success}</Text>
              </View>
              <PrimaryButton title="Go to sign in" onPress={() => router.replace(href('/(auth)/login'))} />
            </View>
          ) : (
            <>
              {error ? (
                <View style={[styles.errorBox, { backgroundColor: c.dangerSoft }]}>
                  <Text style={{ color: c.danger, fontWeight: '600' }}>{error}</Text>
                </View>
              ) : null}

              {!tokenParam ? (
                <>
                  <Text style={[styles.label, { color: c.text }]}>Reset token</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
                    value={token}
                    onChangeText={setToken}
                    placeholder="Paste reset token"
                    placeholderTextColor={c.textSoft}
                    autoCapitalize="none"
                  />
                </>
              ) : null}

              <Text style={[styles.label, { color: c.text }]}>New password</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="At least 6 characters"
                placeholderTextColor={c.textSoft}
              />
              <Text style={[styles.label, { color: c.text }]}>Confirm password</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                placeholder="Repeat password"
                placeholderTextColor={c.textSoft}
              />
              <PrimaryButton title="Update password" onPress={submit} loading={loading} style={{ marginTop: 20 }} />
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
