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
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { BrandMark } from '@/components/ui/BrandMark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';
import { takePendingRoute } from '@/lib/pendingRoute';
import {
  firstError,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
} from '@/lib/validation';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const router = useRouter();
  const { setAuth } = useAuth();
  const c = useColors();
  const { resolved } = useTheme();

  const handleRegister = async () => {
    const next = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validatePasswordConfirm(password, confirm),
    };
    setFieldErrors(next);
    const msg = firstError(Object.values(next));
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await api.register({
        name: name.trim(),
        email: email.trim(),
        password,
        role: 'customer',
      });
      if (data.user?.role === 'admin') {
        setError('Admin accounts use the web console.');
        return;
      }
      setAuth(data.token, data.user);
      if (data.user?.role === 'driver') {
        router.replace(href('/(driver)/(tabs)/assigned'));
        return;
      }
      const pending = await takePendingRoute();
      router.replace(href(pending || '/(customer)/(tabs)/home'));
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const input = (key: string) => [
    styles.input,
    {
      backgroundColor: c.surface,
      borderColor: fieldErrors[key] ? c.danger : c.border,
      color: c.text,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.topBar}>
        <BrandMark size="sm" />
        <ThemeToggle />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: c.text }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Sign up as a customer to order food. Drivers are added by an admin.
          </Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: c.dangerSoft }]}>
              <Text style={{ color: c.danger, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: c.text }]}>Full name</Text>
          <TextInput
            style={input('name')}
            placeholder="Your name"
            placeholderTextColor={c.textSoft}
            value={name}
            onChangeText={setName}
          />
          {fieldErrors.name ? (
            <Text style={[styles.fieldErr, { color: c.danger }]}>{fieldErrors.name}</Text>
          ) : null}

          <Text style={[styles.label, { color: c.text }]}>Email</Text>
          <TextInput
            style={input('email')}
            placeholder="you@example.com"
            placeholderTextColor={c.textSoft}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          {fieldErrors.email ? (
            <Text style={[styles.fieldErr, { color: c.danger }]}>{fieldErrors.email}</Text>
          ) : null}

          <Text style={[styles.label, { color: c.text }]}>Password</Text>
          <TextInput
            style={input('password')}
            placeholder="At least 6 characters"
            placeholderTextColor={c.textSoft}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {fieldErrors.password ? (
            <Text style={[styles.fieldErr, { color: c.danger }]}>{fieldErrors.password}</Text>
          ) : null}

          <Text style={[styles.label, { color: c.text }]}>Confirm password</Text>
          <TextInput
            style={input('confirm')}
            placeholder="Repeat password"
            placeholderTextColor={c.textSoft}
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
          />
          {fieldErrors.confirm ? (
            <Text style={[styles.fieldErr, { color: c.danger }]}>{fieldErrors.confirm}</Text>
          ) : null}

          <PrimaryButton
            title="Create account"
            onPress={handleRegister}
            loading={loading}
            style={{ marginTop: 20 }}
          />

          <Text style={[styles.footer, { color: c.textMuted }]}>
            Already have an account?{' '}
            <Link href="/(auth)/login" style={{ color: c.primaryDark, fontWeight: '800' }}>
              Sign in
            </Link>
          </Text>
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
  title: { fontSize: 28, fontWeight: '900', letterSpacing: -0.4 },
  subtitle: { marginTop: 6, marginBottom: 20, fontSize: 15, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 10 },
  input: {
    minHeight: 50,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  fieldErr: { marginTop: 6, fontSize: 12, fontWeight: '600' },
  errorBox: { borderRadius: 12, padding: 12, marginBottom: 8 },
  footer: { marginTop: 24, textAlign: 'center', fontSize: 14 },
});
