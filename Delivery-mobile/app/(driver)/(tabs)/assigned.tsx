import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { TruckIcon } from '@/components/ui/TruckIcon';
import { useColors, useTheme } from '@/context/ThemeContext';
import { brand, formatEtb, orderStatusLabel, deliveryStatusLabel } from '@/constants/brand';
import { href } from '@/lib/href';

function formatWhen(iso?: string | null) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, { timeStyle: 'short', dateStyle: 'medium' });
  } catch {
    return String(iso);
  }
}

export default function AssignedScreen() {
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();
  const [orders, setOrders] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const data = await api.driverGetAvailableOrders();
      setOrders(data.orders || []);
    } catch (e: any) {
      const msg = e?.message || 'Failed to load orders';
      setError(
        /403|Driver access/i.test(msg)
          ? 'Driver access required. Sign in with a driver account.'
          : msg
      );
      setOrders([]);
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
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      const statusLabel = orderStatusLabel[o.status] || o.status || '';
      const delLabel = deliveryStatusLabel[o.deliveryStatus] || o.deliveryStatus || '';
      return (
        String(o.id).includes(q) ||
        String(o.customerName || '').toLowerCase().includes(q) ||
        String(o.dropoff || '').toLowerCase().includes(q) ||
        String(o.pickup || '').toLowerCase().includes(q) ||
        String(o.status || '').toLowerCase().includes(q) ||
        String(o.deliveryStatus || '').toLowerCase().includes(q) ||
        String(o.itemsSummary || '').toLowerCase().includes(q) ||
        String(statusLabel).toLowerCase().includes(q) ||
        String(delLabel).toLowerCase().includes(q)
      );
    });
  }, [orders, query]);

  const hide = (id: number) => {
    Alert.alert(
      'Hide this order?',
      'It will leave your active list, but stay assigned to you unless an admin changes it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hide',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.driverHideOrder(id);
              load();
            } catch (e: any) {
              Alert.alert('Failed', e.message || 'Try again');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <View>
          <Text style={[styles.kicker, { color: c.primaryDark }]}>Driver portal</Text>
          <Text style={[styles.title, { color: c.text }]}>Assigned</Text>
        </View>
        <View style={[styles.icon, { backgroundColor: c.primarySoft }]}>
          <TruckIcon size={22} color={c.primary} strokeWidth={1.75} />
        </View>
      </View>

      <View
        style={[
          styles.searchWrap,
          { backgroundColor: c.surface, borderColor: c.border },
        ]}
      >
        <Ionicons name="search" size={18} color={c.textSoft} />
        <TextInput
          style={[styles.search, { color: c.text }]}
          placeholder="Search orders, status, items…"
          placeholderTextColor={c.textSoft}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn’t load assigned orders"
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
          {filtered.length === 0 ? (
            <EmptyState
              icon="bicycle-outline"
              title="No assigned deliveries"
              subtitle="New jobs appear here after an admin assigns you. Completed work is under My deliveries."
            />
          ) : (
            filtered.map((o) => (
              <View
                key={o.id}
                style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
              >
                <View style={styles.cardTop}>
                  <Text style={[styles.orderId, { color: c.text }]}>#{o.id}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.deliveryStatus} kind="delivery" />
                  </View>
                </View>
                {o.createdAt ? (
                  <Text style={[styles.when, { color: c.textSoft }]}>{formatWhen(o.createdAt)}</Text>
                ) : null}
                <Text style={[styles.customer, { color: c.text }]}>{o.customerName || 'Customer'}</Text>
                <Text style={[styles.meta, { color: c.textMuted }]}>Pickup · {o.pickup}</Text>
                <Text style={[styles.meta, { color: c.textMuted }]}>Dropoff · {o.dropoff}</Text>
                {o.itemsCount != null ? (
                  <Text style={[styles.meta, { color: c.textMuted }]}>
                    {o.itemsCount} item{Number(o.itemsCount) === 1 ? '' : 's'}
                  </Text>
                ) : null}
                {o.itemsSummary ? (
                  <Text style={[styles.items, { color: c.textSoft }]} numberOfLines={2}>
                    {o.itemsSummary}
                  </Text>
                ) : null}
                <Text style={[styles.total, { color: c.primaryDark }]}>{formatEtb(o.total)}</Text>
                <View style={styles.actions}>
                  <PrimaryButton
                    title="Open delivery"
                    onPress={() => router.push(href(`/(driver)/order/${o.id}`))}
                    style={{ flex: 1, height: 44 }}
                  />
                  <TouchableOpacity
                    style={[styles.hideBtn, { borderColor: c.border }]}
                    onPress={() => hide(o.id)}
                  >
                    <Ionicons name="eye-off-outline" size={18} color={c.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '900' },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: brand.radii.md,
    paddingHorizontal: 14,
    height: 48,
  },
  search: { flex: 1, fontSize: 15 },
  list: { padding: 20, paddingBottom: 40 },
  card: {
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  orderId: { fontSize: 18, fontWeight: '900' },
  when: { marginTop: 6, fontSize: 12 },
  customer: { marginTop: 10, fontWeight: '800' },
  meta: { marginTop: 4, fontSize: 13 },
  items: { marginTop: 8, fontSize: 13 },
  total: { marginTop: 10, fontSize: 16, fontWeight: '900' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  hideBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
