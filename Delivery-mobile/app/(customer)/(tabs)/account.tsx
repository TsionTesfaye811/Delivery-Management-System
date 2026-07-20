import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { BrandMark } from '@/components/ui/BrandMark';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function AccountScreen() {
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const c = useColors();
  const { resolved, preference, setPreference } = useTheme();

  const onLogout = () => {
    logout();
    router.replace(href('/(auth)/login'));
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Account</Text>
        <ThemeToggle />
      </View>

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={[styles.avatar, { backgroundColor: c.primarySoft }]}>
          <Ionicons name="person" size={28} color={c.primary} />
        </View>
        {isAuthenticated && user ? (
          <>
            <Text style={[styles.name, { color: c.text }]}>{user.name}</Text>
            <Text style={[styles.email, { color: c.textMuted }]}>{user.email}</Text>
            <Text style={[styles.role, { color: c.primaryDark }]}>Customer</Text>
          </>
        ) : (
          <>
            <Text style={[styles.name, { color: c.text }]}>Guest</Text>
            <Text style={[styles.email, { color: c.textMuted }]}>
              Sign in to order and track deliveries
            </Text>
          </>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border, marginTop: 14 }]}>
        <BrandMark size="sm" style={{ marginBottom: 12 }} />
        <Text style={[styles.themeLabel, { color: c.textMuted }]}>Appearance</Text>
        <View style={styles.themeRow}>
          {([
            ['light', 'Light'],
            ['dark', 'Dark'],
            ['system', 'System'],
          ] as const).map(([key, label]) => {
            const active = preference === key;
            return (
              <PrimaryButton
                key={key}
                title={label}
                variant={active ? 'primary' : 'secondary'}
                onPress={() => setPreference(key)}
                style={{ flex: 1, height: 42 }}
              />
            );
          })}
        </View>
      </View>

      <View style={styles.actions}>
        {isAuthenticated ? (
          <>
            <PrimaryButton
              title="My orders"
              variant="secondary"
              onPress={() => router.push(href('/(customer)/(tabs)/orders'))}
            />
            <PrimaryButton title="Sign out" variant="danger" onPress={onLogout} style={{ marginTop: 12 }} />
          </>
        ) : (
          <PrimaryButton title="Sign in" onPress={() => router.push(href('/(auth)/login'))} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginBottom: 16,
  },
  title: { fontSize: 26, fontWeight: '900' },
  card: {
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { fontSize: 20, fontWeight: '900' },
  email: { marginTop: 4, textAlign: 'center' },
  role: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  themeLabel: { alignSelf: 'flex-start', fontWeight: '700', marginBottom: 10, fontSize: 13 },
  themeRow: { flexDirection: 'row', gap: 8, width: '100%' },
  actions: { marginTop: 24 },
});
