import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb, orderStatusLabel, trackingSteps } from '@/constants/brand';
import { useColors, useTheme } from '@/context/ThemeContext';

function stepIndex(status: string) {
  if (status === 'cancelled') return -1;
  if (status === 'pending') return 0;
  if (status === 'accepted' || status === 'preparing') return 1;
  if (status === 'delivering') return 2;
  if (status === 'completed') return 3;
  return 0;
}

export default function TrackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const { resolved } = useTheme();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setError('');
      const data = await api.getOrder(id);
      setOrder(data.order || data);
    } catch (e: any) {
      setError(e.message || 'Failed to load order');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 9000);
    return () => clearInterval(t);
  }, [load]);

  if (loading) {
    return <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />;
  }

  if (error || !order) {
    return <EmptyState title="Order not found" subtitle={error} actionLabel="Retry" onAction={load} />;
  }

  const active = stepIndex(order.status);

  return (
    <View style={[styles.safe, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ title: `Order #${order.id}`, headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text }} />
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={c.primary}
          />
        }
      >
        <View style={[styles.headerCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <StatusBadge status={order.status} />
          <Text style={[styles.statusText, { color: c.text }]}>
            {orderStatusLabel[order.status] || order.status}
          </Text>
          <Text style={[styles.total, { color: c.primaryDark }]}>{formatEtb(order.total_price)}</Text>
        </View>

        {order.status === 'pending' ? (
          <View style={[styles.banner, { backgroundColor: c.warningSoft }]}>
            <Ionicons name="time-outline" size={18} color={c.warning} />
            <Text style={[styles.bannerText, { color: c.warning }]}>
              Waiting for dispatch. A driver will be assigned soon.
            </Text>
          </View>
        ) : null}

        {order.status !== 'cancelled' ? (
          <View style={[styles.stepper, { backgroundColor: c.surface, borderColor: c.border }]}>
            {trackingSteps.map((step, i) => {
              const done = active >= i;
              return (
                <View key={step.key} style={styles.stepRow}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: done ? c.primary : c.border },
                    ]}
                  >
                    {done ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                  </View>
                  <Text style={{ color: done ? c.text : c.textSoft, fontWeight: done ? '800' : '600' }}>
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <Text style={[styles.section, { color: c.text }]}>Delivery</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.cardLine, { color: c.text }]}>{order.full_name}</Text>
          <Text style={[styles.cardMuted, { color: c.textMuted }]}>{order.phone}</Text>
          <Text style={[styles.cardMuted, { color: c.textMuted }]}>{order.address}</Text>
          {order.notes ? (
            <Text style={[styles.cardMuted, { color: c.textMuted }]}>Notes: {order.notes}</Text>
          ) : null}
        </View>

        <Text style={[styles.section, { color: c.text }]}>Items</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          {(order.items || []).map((it: any, idx: number) => (
            <View key={it.id || idx} style={styles.itemRow}>
              <Text style={[styles.itemName, { color: c.textMuted }]}>
                {it.product_name || 'Item'} × {it.quantity}
              </Text>
              <Text style={[styles.itemPrice, { color: c.text }]}>
                {formatEtb(Number(it.unit_price || 0) * Number(it.quantity || 1))}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  headerCard: {
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 18,
  },
  statusText: { marginTop: 10, fontSize: 20, fontWeight: '900' },
  total: { marginTop: 6, fontSize: 16, fontWeight: '800' },
  banner: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
  },
  bannerText: { flex: 1, fontWeight: '600', fontSize: 13 },
  stepper: {
    marginTop: 18,
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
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
