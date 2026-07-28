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
  Platform,
} from 'react-native';
import { useLocalSearchParams, useFocusEffect, Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useColors, useTheme } from '@/context/ThemeContext';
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
  if (os === 'cancelled') return 'cancelled';
  if (os === 'completed' || ds === 'delivered') return 'completed';
  if (os === 'delivering' || ds === 'picked_up' || ds === 'in_transit') return 'delivering';
  if (os === 'preparing') return 'preparing';
  return 'accepted';
}

function OrderDetailHeader({ title }: { title: string }) {
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 12 : 0) + 4;

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: c.surface,
          borderBottomColor: c.border,
          paddingTop: topPad,
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backBtn}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={26} color={c.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: c.text }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.backBtn} />
    </View>
  );
}

export default function DriverOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const { resolved } = useTheme();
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
    () => status === 'cancelled' || order?.status === 'cancelled',
    [status, order]
  );

  const canReportIssue = useMemo(
    () => !readOnly && order?.status !== 'completed' && order?.status !== 'cancelled',
    [readOnly, order]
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

  const headerTitle = order?.id ? `Order #${order.id}` : 'Delivery';

  if (loading) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <Stack.Screen options={{ headerShown: false }} />
        <OrderDetailHeader title="Delivery" />
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <Stack.Screen options={{ headerShown: false }} />
        <OrderDetailHeader title="Delivery" />
        <EmptyState title="Delivery not found" subtitle={error} actionLabel="Retry" onAction={load} />
      </View>
    );
  }

  return (
    <View style={[styles.safe, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <OrderDetailHeader title={headerTitle} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badges}>
          <StatusBadge status={order.status} />
          <StatusBadge status={delivery?.status} kind="delivery" />
        </View>

        {readOnly ? (
          <View style={[styles.banner, { backgroundColor: c.dangerSoft }]}>
            <Ionicons name="close-circle-outline" size={22} color={c.danger} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerTitle, { color: c.danger }]}>This order was cancelled.</Text>
              <Text style={[styles.bannerText, { color: c.danger }]}>
                You cannot update delivery status. Return to Assigned when you are ready.
              </Text>
            </View>
          </View>
        ) : null}

        <Text style={[styles.section, { color: c.text }]}>Customer</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.strong, { color: c.text }]}>{order.full_name}</Text>
          <Text style={[styles.muted, { color: c.textMuted }]}>{order.phone}</Text>
          <Text style={[styles.muted, { color: c.textMuted }]}>{order.address}</Text>
          {order.notes ? (
            <Text style={[styles.muted, { color: c.textMuted }]}>Notes: {order.notes}</Text>
          ) : null}
          <Text style={[styles.total, { color: c.primaryDark }]}>{formatEtb(order.total_price)}</Text>
        </View>

        <Text style={[styles.section, { color: c.text }]}>Items</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          {items.map((it, idx) => (
            <View key={it.id || idx} style={styles.itemRow}>
              <Text style={[styles.muted, { color: c.textMuted }]}>
                {it.product_name || 'Item'} × {it.quantity}
              </Text>
              <Text style={[styles.strong, { color: c.text }]}>
                {formatEtb(Number(it.unit_price || 0) * Number(it.quantity || 1))}
              </Text>
            </View>
          ))}
        </View>

        {!readOnly ? (
          <>
            <Text style={[styles.section, { color: c.text }]}>Update status</Text>
            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
              {UI_STATUSES.map((s) => {
                const active = status === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    style={[
                      styles.statusOption,
                      { borderColor: c.border },
                      active && { backgroundColor: c.primarySoft, borderColor: c.primary },
                    ]}
                    onPress={() => setStatus(s.key)}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: c.textMuted },
                        active && { color: c.primaryDark },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <Text style={[styles.hint, { color: c.textSoft }]}>
                Preparing updates kitchen status. Delivering / Completed update delivery tracking.
              </Text>
              <PrimaryButton title="Save status" onPress={saveStatus} loading={saving} style={{ marginTop: 14 }} />
              {canReportIssue ? (
                <PrimaryButton
                  title="Report issue"
                  variant="danger"
                  onPress={() => setIssueOpen(true)}
                  style={{ marginTop: 10 }}
                />
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>

      <Modal visible={issueOpen} transparent animationType="slide" onRequestClose={() => setIssueOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Report issue</Text>
            <Text style={[styles.hint, { color: c.textSoft }]}>
              Only admins see this. Customers are not notified.
            </Text>
            <TextInput
              style={[
                styles.input,
                styles.multiline,
                { borderColor: c.border, color: c.text, backgroundColor: c.bg },
              ]}
              placeholder="What went wrong?"
              placeholderTextColor={c.textSoft}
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
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
  },
  content: { padding: 20, paddingBottom: 40 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  section: { marginTop: 20, marginBottom: 10, fontSize: 16, fontWeight: '800' },
  card: {
    borderRadius: brand.radii.md,
    borderWidth: 1,
    padding: 14,
  },
  strong: { fontWeight: '800' },
  muted: { marginTop: 4 },
  total: { marginTop: 10, fontSize: 17, fontWeight: '900' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statusOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusText: { fontWeight: '700' },
  hint: { marginTop: 4, fontSize: 12, lineHeight: 18 },
  banner: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bannerTitle: { fontWeight: '800', fontSize: 15 },
  bannerText: { marginTop: 4, fontWeight: '600', fontSize: 13, lineHeight: 18 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalTitle: { fontSize: 20, fontWeight: '900', marginBottom: 8 },
  input: {
    marginTop: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
});
