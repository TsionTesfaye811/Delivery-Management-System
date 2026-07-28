import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useColors, useTheme } from '@/context/ThemeContext';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';

function formatWhen(iso?: string | null) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, { timeStyle: 'short', dateStyle: 'medium' });
  } catch {
    return String(iso);
  }
}

export default function DriverHistoryScreen() {
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const data = await api.driverGetDeliveries();
      setRows(data.deliveries || data.orders || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load deliveries');
      setRows([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  useEffect(() => {
    const t = setInterval(load, 25000);
    return () => clearInterval(t);
  }, [load]);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0).getTime();
      const tb = new Date(b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0).getTime();
      return tb - ta;
    });
  }, [rows]);

  const remove = (orderId: number | string) => {
    Alert.alert('Remove from my list?', 'This delivery will leave My deliveries. You can still open it if it stays on Assigned.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.driverHideOrder(orderId);
            load();
          } catch (e: any) {
            Alert.alert('Failed', e.message || 'Could not remove from list');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>My deliveries</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Completed and delivered orders. Active jobs stay on Assigned.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn’t load deliveries"
          subtitle={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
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
          {sorted.length === 0 ? (
            <EmptyState
              icon="time-outline"
              title="No deliveries yet"
              subtitle="When you complete a delivery, it shows up here. Active jobs stay on Assigned until then."
              actionLabel="Go to Assigned"
              onAction={() => router.push(href('/(driver)/(tabs)/assigned'))}
            />
          ) : (
            sorted.map((d) => {
              const id = d.orderId || d.order_id || d.id;
              const orderStatus = d.orderStatus || d.order_status || 'completed';
              const deliveryStatus = d.deliveryStatus || d.delivery_status;
              const updated = d.updatedAt || d.updated_at;
              return (
                <View
                  key={d.deliveryId || d.delivery_id || id}
                  style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
                >
                  <TouchableOpacity
                    onPress={() => router.push(href(`/(driver)/order/${id}`))}
                    activeOpacity={0.9}
                  >
                    <View style={styles.top}>
                      <Text style={[styles.orderId, { color: c.text }]}>Order #{id}</Text>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <StatusBadge status={orderStatus} />
                        <StatusBadge status={deliveryStatus} kind="delivery" />
                      </View>
                    </View>
                    {updated ? (
                      <Text style={[styles.when, { color: c.textSoft }]}>
                        Updated {formatWhen(updated)}
                      </Text>
                    ) : null}
                    <Text style={[styles.meta, { color: c.textMuted }]}>
                      {d.customerName || d.full_name || 'Customer'}
                    </Text>
                    <Text style={[styles.meta, { color: c.textMuted }]}>
                      {d.address || d.dropoff}
                    </Text>
                    {d.itemsCount != null ? (
                      <Text style={[styles.meta, { color: c.textMuted }]}>
                        {d.itemsCount} unit{Number(d.itemsCount) === 1 ? '' : 's'} total
                      </Text>
                    ) : null}
                    {d.itemsSummary ? (
                      <Text style={[styles.meta, { color: c.textMuted }]} numberOfLines={2}>
                        {d.itemsSummary}
                      </Text>
                    ) : null}
                    <Text style={[styles.total, { color: c.primaryDark }]}>
                      {formatEtb(d.totalPrice ?? d.total_price ?? d.total)}
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.actions}>
                    <PrimaryButton
                      title={orderStatus === 'completed' ? 'View details' : 'Continue delivery'}
                      variant={orderStatus === 'completed' ? 'secondary' : 'primary'}
                      onPress={() => router.push(href(`/(driver)/order/${id}`))}
                      style={{ flex: 1, height: 44 }}
                    />
                    <TouchableOpacity
                      style={[styles.removeBtn, { borderColor: c.border }]}
                      onPress={() => remove(id)}
                    >
                      <Ionicons name="trash-outline" size={18} color={c.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8 },
  title: { fontSize: 26, fontWeight: '900' },
  subtitle: { marginTop: 6, fontSize: 14, lineHeight: 20 },
  list: { padding: 20, paddingBottom: 40 },
  card: {
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  orderId: { fontSize: 16, fontWeight: '800', flex: 1 },
  when: { marginTop: 8, fontSize: 12 },
  meta: { marginTop: 6 },
  total: { marginTop: 10, fontWeight: '900' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  removeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
