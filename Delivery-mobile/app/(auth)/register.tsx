import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { BrandMark } from '@/components/ui/BrandMark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { TruckIcon } from '@/components/ui/TruckIcon';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

function routeForRole(role: string) {
  if (role === 'driver') return '/(driver)/(tabs)/assigned';
  return '/(customer)/(tabs)/home';
}

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'driver'>('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { setAuth } = useAuth();
  const c = useColors();
  const { resolved } = useTheme();

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Name, email, and password are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await api.register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      setAuth(data.token, data.user);
      router.replace(href(routeForRole(data.user.role)));
    } catch (err: any) {
      setError(err.message || 'Registration failed');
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
          <Text style={[styles.title, { color: c.text }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>Order food or start delivering</Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: c.dangerSoft }]}>
              <Text style={{ color: c.danger, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: c.text }]}>I am a…</Text>
          <View style={styles.roleRow}>
            {(['customer', 'driver'] as const).map((r) => {
              const active = role === r;
              return (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.roleChip,
                    {
                      backgroundColor: active ? c.primary : c.surface,
                      borderColor: active ? c.primary : c.border,
                    },
                  ]}
                  onPress={() => setRole(r)}
                >
                  {r === 'customer' ? (
                    <Ionicons
                      name="bag-handle-outline"
                      size={18}
                      color={active ? '#fff' : c.textMuted}
                    />
                  ) : (
                    <TruckIcon size={18} color={active ? '#fff' : c.textMuted} strokeWidth={1.75} />
                  )}
                  <Text style={{ fontWeight: '700', color: active ? '#fff' : c.textMuted }}>
                    {r === 'customer' ? 'Customer' : 'Driver'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { color: c.text }]}>Full name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
            placeholder="Your name"
            placeholderTextColor={c.textSoft}
            value={name}
            onChangeText={setName}
          />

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

          <Text style={[styles.label, { color: c.text }]}>Password</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
            placeholder="At least 6 characters"
            placeholderTextColor={c.textSoft}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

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
  title: { fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { marginTop: 6, fontSize: 15, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 12 },
  input: {
    height: 52,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  errorBox: { borderRadius: 12, padding: 12, marginBottom: 8 },
  footer: { marginTop: 28, textAlign: 'center', fontSize: 14 },
});
