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
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';

export default function AssignedScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.driverGetAvailableOrders();
      setOrders(data.orders || []);
    } catch {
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
    return orders.filter(
      (o) =>
        String(o.id).includes(q) ||
        o.customerName?.toLowerCase().includes(q) ||
        o.dropoff?.toLowerCase().includes(q) ||
        o.pickup?.toLowerCase().includes(q)
    );
  }, [orders, query]);

  const hide = (id: number) => {
    Alert.alert('Hide this order?', 'It will leave your assigned list.', [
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
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Driver portal</Text>
          <Text style={styles.title}>Assigned</Text>
        </View>
        <View style={styles.icon}>
          <TruckIcon size={22} color={brand.colors.primary} strokeWidth={1.75} />
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={brand.colors.textSoft} />
        <TextInput
          style={styles.search}
          placeholder="Search orders"
          placeholderTextColor={brand.colors.textSoft}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={brand.colors.primary} style={{ marginTop: 40 }} />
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
              tintColor={brand.colors.primary}
            />
          }
        >
          {filtered.length === 0 ? (
            <EmptyState
              icon="bicycle-outline"
              title="No assigned deliveries"
              subtitle="New jobs appear here after an admin assigns you."
            />
          ) : (
            filtered.map((o) => (
              <View key={o.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.orderId}>#{o.id}</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.deliveryStatus} kind="delivery" />
                  </View>
                </View>
                <Text style={styles.customer}>{o.customerName || 'Customer'}</Text>
                <Text style={styles.meta}>Pickup · {o.pickup}</Text>
                <Text style={styles.meta}>Dropoff · {o.dropoff}</Text>
                {o.itemsSummary ? (
                  <Text style={styles.items} numberOfLines={2}>
                    {o.itemsSummary}
                  </Text>
                ) : null}
                <Text style={styles.total}>{formatEtb(o.total)}</Text>
                <View style={styles.actions}>
                  <PrimaryButton
                    title="Open delivery"
                    onPress={() => router.push(href(`/(driver)/order/${o.id}`))}
                    style={{ flex: 1, height: 44 }}
                  />
                  <TouchableOpacity style={styles.hideBtn} onPress={() => hide(o.id)}>
                    <Ionicons name="eye-off-outline" size={18} color={brand.colors.textMuted} />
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
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: { fontSize: 12, fontWeight: '700', color: brand.colors.primaryDark, textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '900', color: brand.colors.text },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: brand.colors.primarySoft,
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
    backgroundColor: brand.colors.surface,
    borderWidth: 1,
    borderColor: brand.colors.border,
    borderRadius: brand.radii.md,
    paddingHorizontal: 14,
    height: 48,
  },
  search: { flex: 1, color: brand.colors.text, fontSize: 15 },
  list: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: brand.colors.surface,
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  orderId: { fontSize: 18, fontWeight: '900', color: brand.colors.text },
  customer: { marginTop: 10, fontWeight: '800', color: brand.colors.text },
  meta: { marginTop: 4, color: brand.colors.textMuted, fontSize: 13 },
  items: { marginTop: 8, color: brand.colors.textSoft, fontSize: 13 },
  total: { marginTop: 10, fontSize: 16, fontWeight: '900', color: brand.colors.primaryDark },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  hideBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: brand.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
