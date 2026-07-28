import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb, orderStatusLabel } from '@/constants/brand';
import { href } from '@/lib/href';
import { savePendingRoute } from '@/lib/pendingRoute';

export default function ConfirmationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const c = useColors();
  const { resolved } = useTheme();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!id) {
      setError('missing');
      setLoading(false);
      return;
    }
    if (!isAuthenticated) {
      setError('login');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.getOrder(id);
      const next = data.order || data;
      if (!next) {
        setError('not_found');
        setOrder(null);
      } else {
        setOrder(next);
      }
    } catch (e: any) {
      setOrder(null);
      setError(e.message || 'Could not load this order.');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeCenter, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator color={c.primary} />
      </SafeAreaView>
    );
  }

  if (error === 'login' || !isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safeCenter, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          icon="log-in-outline"
          title="Sign in to view this order"
          subtitle="Order confirmation needs your account."
          actionLabel="Sign in"
          onAction={async () => {
            await savePendingRoute(`/(customer)/confirmation?id=${id || ''}`);
            router.push(href('/(auth)/login'));
          }}
        />
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={[styles.safeCenter, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn’t load order"
          subtitle={error === 'missing' || error === 'not_found' ? 'This order wasn’t found.' : error}
          actionLabel="Back to menu"
          onAction={() => router.replace(href('/(customer)/(tabs)/home'))}
        />
      </SafeAreaView>
    );
  }

  const status = order.status || 'pending';
  const statusText = orderStatusLabel[status] || status;
  const items = order.items || [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.icon, { backgroundColor: c.successSoft }]}>
          <Ionicons name="checkmark-circle" size={48} color={c.success} />
        </View>
        <Text style={[styles.title, { color: c.text }]}>Order placed</Text>
        <View style={{ marginTop: 10, alignItems: 'center' }}>
          <StatusBadge status={status} />
        </View>
        <Text style={[styles.sub, { color: c.textMuted }]}>
          Order #{order.id} — {statusText}
          {order.total_price != null ? ` · ${formatEtb(order.total_price)}` : ''}
        </Text>

        <Text style={[styles.section, { color: c.text }]}>Delivery</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.cardLine, { color: c.text }]}>{order.full_name || '—'}</Text>
          <Text style={[styles.cardMuted, { color: c.textMuted }]}>{order.phone || '—'}</Text>
          <Text style={[styles.cardMuted, { color: c.textMuted }]}>{order.address || '—'}</Text>
          {order.notes ? (
            <Text style={[styles.cardMuted, { color: c.textMuted }]}>Notes: {order.notes}</Text>
          ) : null}
        </View>

        <Text style={[styles.section, { color: c.text }]}>Items</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          {items.length === 0 ? (
            <Text style={{ color: c.textMuted }}>No line items.</Text>
          ) : (
            items.map((it: any, idx: number) => (
              <View key={it.id || idx} style={styles.itemRow}>
                <Text style={[styles.itemName, { color: c.textMuted }]}>
                  {it.product_name || 'Item'} × {it.quantity}
                </Text>
                <Text style={[styles.itemPrice, { color: c.text }]}>
                  {formatEtb(Number(it.unit_price || 0) * Number(it.quantity || 1))}
                </Text>
              </View>
            ))
          )}
        </View>

        <PrimaryButton
          title="Track order"
          onPress={() => router.replace(href(`/(customer)/track/${order.id}`))}
          style={{ marginTop: 24 }}
        />
        <PrimaryButton
          title="Back to menu"
          variant="secondary"
          onPress={() => router.replace(href('/(customer)/(tabs)/home'))}
          style={{ marginTop: 12 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  safeCenter: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { padding: 20, paddingBottom: 40 },
  icon: {
    alignSelf: 'center',
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 26, fontWeight: '900', textAlign: 'center' },
  sub: {
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  section: { marginTop: 22, marginBottom: 10, fontSize: 16, fontWeight: '800' },
  card: {
    borderRadius: brand.radii.md,
    borderWidth: 1,
    padding: 14,
  },
  cardLine: { fontWeight: '800' },
  cardMuted: { marginTop: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  itemName: { flex: 1, paddingRight: 8 },
  itemPrice: { fontWeight: '700' },
});
