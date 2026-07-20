import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';

export default function DriverHistoryScreen() {
  const router = useRouter();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.driverGetDeliveries();
      setRows(data.deliveries || data.orders || []);
    } catch {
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />
      <Text style={styles.title}>History</Text>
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
          {rows.length === 0 ? (
            <EmptyState
              icon="time-outline"
              title="No completed deliveries"
              subtitle="Finished jobs will show up here."
            />
          ) : (
            rows.map((d) => {
              const id = d.orderId || d.order_id || d.id;
              return (
                <TouchableOpacity
                  key={d.deliveryId || id}
                  style={styles.card}
                  onPress={() => router.push(href(`/(driver)/order/${id}`))}
                  activeOpacity={0.9}
                >
                  <View style={styles.top}>
                    <Text style={styles.orderId}>Order #{id}</Text>
                    <StatusBadge status={d.orderStatus || d.order_status || 'completed'} />
                  </View>
                  <Text style={styles.meta}>{d.customerName || d.full_name || 'Customer'}</Text>
                  <Text style={styles.meta}>{d.address || d.dropoff}</Text>
                  {d.itemsSummary ? (
                    <Text style={styles.meta} numberOfLines={2}>
                      {d.itemsSummary}
                    </Text>
                  ) : null}
                  <Text style={styles.total}>{formatEtb(d.totalPrice ?? d.total_price ?? d.total)}</Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: brand.colors.text,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  list: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: brand.colors.surface,
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 16,
    marginBottom: 12,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 16, fontWeight: '800', color: brand.colors.text },
  meta: { marginTop: 6, color: brand.colors.textMuted },
  total: { marginTop: 10, fontWeight: '900', color: brand.colors.primaryDark },
});
