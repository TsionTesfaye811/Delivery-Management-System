import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { brand, formatEtb } from '@/constants/brand';

const UI_STATUSES = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'delivering', label: 'Delivering' },
  { key: 'completed', label: 'Completed' },
] as const;

function deriveUiStatus(orderStatus?: string, deliveryStatus?: string) {
  const os = orderStatus || '';
  const ds = deliveryStatus || '';
  if (os === 'completed' || ds === 'delivered') return 'completed';
  if (os === 'delivering' || ds === 'picked_up' || ds === 'in_transit') return 'delivering';
  if (os === 'preparing') return 'preparing';
  return 'accepted';
}

export default function DriverOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [delivery, setDelivery] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [status, setStatus] = useState<string>('accepted');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueMsg, setIssueMsg] = useState('');
  const [reporting, setReporting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setError('');
      const data = await api.driverGetOrder(id);
      setOrder(data.order);
      setDelivery(data.delivery);
      setItems(data.items || []);
      setStatus(deriveUiStatus(data.order?.status, data.delivery?.status));
    } catch (e: any) {
      setError(e.message || 'Failed to load delivery');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  const readOnly = useMemo(
    () => order?.status === 'cancelled' || order?.status === 'completed',
    [order]
  );

  const saveStatus = async () => {
    if (!id || readOnly) return;
    setSaving(true);
    try {
      if (status === 'preparing') {
        await api.driverUpdateOrderStatus(id, 'preparing');
      } else if (status === 'accepted') {
        await api.driverUpdateDeliveryStatus(id, 'assigned');
      } else if (status === 'delivering') {
        await api.driverUpdateDeliveryStatus(id, 'in_transit');
      } else if (status === 'completed') {
        await api.driverUpdateDeliveryStatus(id, 'delivered');
      }
      await load();
      Alert.alert('Saved', 'Status updated for the customer.');
    } catch (e: any) {
      Alert.alert('Could not save', e.message || 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const reportIssue = async () => {
    if (!id) return;
    setReporting(true);
    try {
      await api.driverReportIssue(id, issueMsg.trim());
      setIssueOpen(false);
      setIssueMsg('');
      Alert.alert('Reported', 'Admins can see this issue. The customer is not notified.');
    } catch (e: any) {
      Alert.alert('Failed', e.message || 'Try again');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return <ActivityIndicator color={brand.colors.primary} style={{ marginTop: 40 }} />;
  }

  if (error || !order) {
    return <EmptyState title="Delivery not found" subtitle={error} actionLabel="Retry" onAction={load} />;
  }

  return (
    <View style={styles.safe}>
      <Stack.Screen options={{ title: `Order #${order.id}` }} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badges}>
          <StatusBadge status={order.status} />
          <StatusBadge status={delivery?.status} kind="delivery" />
        </View>

        <Text style={styles.section}>Customer</Text>
        <View style={styles.card}>
          <Text style={styles.strong}>{order.full_name}</Text>
          <Text style={styles.muted}>{order.phone}</Text>
          <Text style={styles.muted}>{order.address}</Text>
          {order.notes ? <Text style={styles.muted}>Notes: {order.notes}</Text> : null}
          <Text style={styles.total}>{formatEtb(order.total_price)}</Text>
        </View>

        <Text style={styles.section}>Items</Text>
        <View style={styles.card}>
          {items.map((it, idx) => (
            <View key={it.id || idx} style={styles.itemRow}>
              <Text style={styles.muted}>
                {it.product_name || 'Item'} × {it.quantity}
              </Text>
              <Text style={styles.strong}>
                {formatEtb(Number(it.unit_price || 0) * Number(it.quantity || 1))}
              </Text>
            </View>
          ))}
        </View>

        {!readOnly ? (
          <>
            <Text style={styles.section}>Update status</Text>
            <View style={styles.card}>
              {UI_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.statusOption, status === s.key && styles.statusOptionActive]}
                  onPress={() => setStatus(s.key)}
                >
                  <Text style={[styles.statusText, status === s.key && styles.statusTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
              <Text style={styles.hint}>
                Preparing updates kitchen status. Delivering / Completed update delivery tracking.
              </Text>
              <PrimaryButton title="Save status" onPress={saveStatus} loading={saving} style={{ marginTop: 14 }} />
              <PrimaryButton
                title="Report issue"
                variant="danger"
                onPress={() => setIssueOpen(true)}
                style={{ marginTop: 10 }}
              />
            </View>
          </>
        ) : (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>This order is {order.status} and read-only.</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={issueOpen} transparent animationType="slide" onRequestClose={() => setIssueOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report issue</Text>
            <Text style={styles.hint}>Only admins see this. Customers are not notified.</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="What went wrong?"
              placeholderTextColor={brand.colors.textSoft}
              value={issueMsg}
              onChangeText={setIssueMsg}
              multiline
            />
            <PrimaryButton title="Submit" onPress={reportIssue} loading={reporting} />
            <PrimaryButton
              title="Cancel"
              variant="ghost"
              onPress={() => setIssueOpen(false)}
              style={{ marginTop: 8 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  section: { marginTop: 20, marginBottom: 10, fontSize: 16, fontWeight: '800', color: brand.colors.text },
  card: {
    backgroundColor: brand.colors.surface,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 14,
  },
  strong: { fontWeight: '800', color: brand.colors.text },
  muted: { marginTop: 4, color: brand.colors.textMuted },
  total: { marginTop: 10, fontSize: 17, fontWeight: '900', color: brand.colors.primaryDark },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statusOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: brand.colors.border,
    marginBottom: 8,
  },
  statusOptionActive: {
    backgroundColor: brand.colors.primarySoft,
    borderColor: brand.colors.primary,
  },
  statusText: { fontWeight: '700', color: brand.colors.textMuted },
  statusTextActive: { color: brand.colors.primaryDark },
  hint: { marginTop: 4, fontSize: 12, color: brand.colors.textSoft, lineHeight: 18 },
  banner: {
    marginTop: 20,
    backgroundColor: brand.colors.infoSoft,
    padding: 14,
    borderRadius: 14,
  },
  bannerText: { color: brand.colors.info, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: brand.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalTitle: { fontSize: 20, fontWeight: '900', color: brand.colors.text, marginBottom: 8 },
  input: {
    marginTop: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: brand.colors.border,
    borderRadius: 14,
    padding: 12,
    color: brand.colors.text,
    backgroundColor: brand.colors.bg,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
});
