import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';
import { savePendingRoute } from '@/lib/pendingRoute';

export default function OrdersScreen() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      setLoading(false);
      setError('');
      return;
    }
    try {
      setError('');
      const data = await api.getOrders();
      setOrders(data.orders || []);
    } catch (e: any) {
      setError(e?.message || 'Could not load orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      setActionError('');
      load();
    }, [load])
  );

  const cancel = (id: number) => {
    Alert.alert('Cancel order?', 'You can only cancel while awaiting dispatch.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            setActionError('');
            await api.cancelOrder(id);
            load();
          } catch (e: any) {
            setActionError(e.message || 'Could not cancel');
            Alert.alert('Could not cancel', e.message || 'Try again');
          }
        },
      },
    ]);
  };

  const remove = (id: number) => {
    Alert.alert('Remove from history?', 'This removes the order from your list.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            setActionError('');
            await api.deleteOrder(id);
            load();
          } catch (e: any) {
            setActionError(e.message || 'Could not remove');
            Alert.alert('Could not remove', e.message || 'Try again');
          }
        },
      },
    ]);
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          title="Sign in to see orders"
          subtitle="Your order history appears here after you log in."
          actionLabel="Sign in"
          onAction={async () => {
            await savePendingRoute('/(customer)/(tabs)/orders');
            router.push(href('/(auth)/login'));
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <Text style={[styles.title, { color: c.text }]}>Orders</Text>

      {actionError ? (
        <View style={[styles.banner, { backgroundColor: c.dangerSoft, marginHorizontal: 20 }]}>
          <Text style={{ color: c.danger, fontWeight: '600', fontSize: 13 }}>{actionError}</Text>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState title="Couldn’t load orders" subtitle={error} actionLabel="Retry" onAction={load} />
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
          {orders.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="No orders yet"
              subtitle="Place your first order from the menu."
              actionLabel="Browse"
              onAction={() => router.push(href('/(customer)/(tabs)/home'))}
            />
          ) : (
            orders.map((o) => {
              const canCancel = o.status === 'pending';
              const canRemove = ['pending', 'completed', 'cancelled'].includes(o.status);
              const inProgress = ['accepted', 'preparing', 'delivering'].includes(o.status);
              return (
                <TouchableOpacity
                  key={o.id}
                  style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
                  activeOpacity={0.9}
                  onPress={() => router.push(href(`/(customer)/track/${o.id}`))}
                >
                  <View style={styles.cardTop}>
                    <Text style={[styles.orderId, { color: c.text }]}>Order #{o.id}</Text>
                    <StatusBadge status={o.status} />
                  </View>
                  <Text style={[styles.summary, { color: c.textMuted }]} numberOfLines={2}>
                    {o.items_summary || `${o.items_count || 0} items`}
                  </Text>
                  <Text style={[styles.meta, { color: c.textSoft }]}>
                    {o.created_at ? new Date(o.created_at).toLocaleString() : ''}
                  </Text>
                  <Text style={[styles.total, { color: c.primaryDark }]}>{formatEtb(o.total_price)}</Text>
                  {inProgress ? (
                    <Text style={[styles.lockHint, { color: c.textSoft }]}>
                      Cannot cancel or remove while this order is in progress.
                    </Text>
                  ) : null}
                  <View style={styles.actions}>
                    <PrimaryButton
                      title="Track"
                      variant="secondary"
                      onPress={() => router.push(href(`/(customer)/track/${o.id}`))}
                      style={styles.actionBtn}
                    />
                    {canCancel ? (
                      <PrimaryButton
                        title="Cancel"
                        variant="danger"
                        onPress={() => cancel(o.id)}
                        style={styles.actionBtn}
                      />
                    ) : null}
                    {canRemove && !canCancel ? (
                      <PrimaryButton
                        title="Remove"
                        variant="ghost"
                        onPress={() => remove(o.id)}
                        style={styles.actionBtn}
                      />
                    ) : null}
                  </View>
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
  safe: { flex: 1 },
  title: {
    fontSize: 26,
    fontWeight: '900',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  banner: { borderRadius: 12, padding: 12, marginBottom: 8 },
  list: { padding: 20, paddingBottom: 40 },
  card: {
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 16, fontWeight: '800' },
  summary: { marginTop: 8, lineHeight: 18 },
  meta: { marginTop: 6, fontSize: 12 },
  total: { marginTop: 10, fontSize: 17, fontWeight: '900' },
  lockHint: { marginTop: 10, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  actionBtn: { height: 42, paddingHorizontal: 14, minWidth: 90 },
});
