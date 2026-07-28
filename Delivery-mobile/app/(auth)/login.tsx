import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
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

function routeForRole(role: string) {
  if (role === 'driver') return '/(driver)/(tabs)/assigned';
  return '/(customer)/(tabs)/home';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { setAuth } = useAuth();
  const c = useColors();
  const { resolved } = useTheme();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await api.login({ email: email.trim(), password });
      if (data.user.role === 'admin') {
        setError('Admin accounts use the web console. Sign in as customer or driver.');
        return;
      }
      setAuth(data.token, data.user);
      const pending = await takePendingRoute();
      if (pending && data.user.role === 'customer') {
        router.replace(href(pending));
      } else {
        router.replace(href(routeForRole(data.user.role)));
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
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
          <Text style={[styles.title, { color: c.text }]}>Welcome back</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>Sign in to order or deliver</Text>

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

          <Text style={[styles.label, { color: c.text }]}>Password</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
            placeholder="••••••••"
            placeholderTextColor={c.textSoft}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            onPress={() => router.push(href('/(auth)/forgot-password'))}
            style={{ alignSelf: 'flex-end', marginTop: 8 }}
          >
            <Text style={{ color: c.primaryDark, fontWeight: '700', fontSize: 13 }}>Forgot password?</Text>
          </TouchableOpacity>

          <PrimaryButton title="Sign in" onPress={handleLogin} loading={loading} style={{ marginTop: 20 }} />

          <Text style={[styles.footer, { color: c.textMuted }]}>
            New here?{' '}
            <Link href="/(auth)/register" style={{ color: c.primaryDark, fontWeight: '800' }}>
              Create account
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
  subtitle: { marginTop: 6, marginBottom: 20, fontSize: 15 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 10 },
  input: {
    minHeight: 50,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  errorBox: { borderRadius: 12, padding: 12, marginBottom: 8 },
  footer: { marginTop: 24, textAlign: 'center', fontSize: 14 },
});
