import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';

export default function CheckoutScreen() {
  const { isAuthenticated, user } = useAuth();
  const { items, totalPrice, clearCart } = useCart();
  const router = useRouter();
  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isAuthenticated) {
    return (
      <EmptyState
        title="Sign in to checkout"
        subtitle="You need an account to place an order."
        actionLabel="Sign in"
        onAction={() => router.push(href('/(auth)/login'))}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon="cart-outline"
        title="Cart is empty"
        actionLabel="Browse"
        onAction={() => router.push(href('/(customer)/(tabs)/home'))}
      />
    );
  }

  const placeOrder = async () => {
    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Missing info', 'Name, phone, and address are required.');
      return;
    }
    setLoading(true);
    try {
      const data = await api.createOrder({
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        checkoutSource: 'cart',
        items: items.map((it) => ({ productId: it.id, quantity: it.quantity })),
      });
      const orderId = data.order?.id || data.id;
      clearCart();
      router.replace(href(`/(customer)/confirmation?id=${orderId}`));
    } catch (e: any) {
      Alert.alert('Order failed', e.message || 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.safe}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Delivery details</Text>
        <Text style={styles.label}>Full name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />
        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="09..."
          placeholderTextColor={brand.colors.textSoft}
        />
        <Text style={styles.label}>Address</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={address}
          onChangeText={setAddress}
          multiline
          placeholder="Street, building, area"
          placeholderTextColor={brand.colors.textSoft}
        />
        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Gate code, landmarks…"
          placeholderTextColor={brand.colors.textSoft}
        />

        <Text style={[styles.section, { marginTop: 20 }]}>Summary</Text>
        {items.map((it) => (
          <View key={it.id} style={styles.line}>
            <Text style={styles.lineName}>
              {it.name} × {it.quantity}
            </Text>
            <Text style={styles.linePrice}>{formatEtb(it.price * it.quantity)}</Text>
          </View>
        ))}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total (COD)</Text>
          <Text style={styles.totalValue}>{formatEtb(totalPrice)}</Text>
        </View>

        <PrimaryButton title="Place order" onPress={placeOrder} loading={loading} style={{ marginTop: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  section: { fontSize: 18, fontWeight: '800', color: brand.colors.text, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: brand.colors.text, marginBottom: 8, marginTop: 10 },
  input: {
    minHeight: 50,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    borderColor: brand.colors.border,
    backgroundColor: brand.colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: brand.colors.text,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  line: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  lineName: { color: brand.colors.textMuted, flex: 1, paddingRight: 12 },
  linePrice: { fontWeight: '700', color: brand.colors.text },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: brand.colors.border,
  },
  totalLabel: { fontWeight: '700', color: brand.colors.textMuted },
  totalValue: { fontSize: 18, fontWeight: '900', color: brand.colors.primaryDark },
});
