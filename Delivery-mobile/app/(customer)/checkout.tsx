import React, { useCallback, useMemo, useState } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';
import { savePendingRoute } from '@/lib/pendingRoute';
import {
  clearDirectCheckout,
  readDirectCheckout,
  type CheckoutLine,
} from '@/lib/checkoutSession';
import {
  firstError,
  validateName,
  validateNotes,
  validatePhone,
  validateRequiredText,
} from '@/lib/validation';

export default function CheckoutScreen() {
  const { isAuthenticated, user } = useAuth();
  const { items, clearCart } = useCart();
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();
  const [mode, setMode] = useState<'cart' | 'direct'>('cart');
  const [directItems, setDirectItems] = useState<CheckoutLine[]>([]);
  const [ready, setReady] = useState(false);
  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [street, setStreet] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const direct = await readDirectCheckout();
        if (!alive) return;
        if (direct?.length) {
          setMode('direct');
          setDirectItems(direct);
        } else {
          setMode('cart');
          setDirectItems([]);
        }
        setReady(true);
      })();
      return () => {
        alive = false;
      };
    }, [])
  );

  const lineItems = useMemo(
    () => (mode === 'direct' ? directItems : items),
    [mode, directItems, items]
  );

  const totalPrice = useMemo(
    () => lineItems.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0), 0),
    [lineItems]
  );

  const goSignIn = async () => {
    await savePendingRoute('/(customer)/checkout');
    router.push(href('/(auth)/login'));
  };

  if (!isAuthenticated) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          title="Sign in to checkout"
          subtitle="You need an account to place an order. We’ll bring you back here after you sign in."
          actionLabel="Sign in"
          onAction={goSignIn}
        />
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      </View>
    );
  }

  if (lineItems.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          icon="cart-outline"
          title={mode === 'direct' ? 'Nothing to checkout' : 'Cart is empty'}
          subtitle={
            mode === 'direct'
              ? 'Open a product and use Buy now again.'
              : 'Add items to your cart, then checkout.'
          }
          actionLabel="Browse"
          onAction={() => router.push(href('/(customer)/(tabs)/home'))}
        />
      </View>
    );
  }

  const buildAddress = () => {
    const parts = [
      area.trim() && `Area: ${area.trim()}`,
      street.trim() && `Street: ${street.trim()}`,
      houseNo.trim() && `House No.: ${houseNo.trim()}`,
    ].filter(Boolean);
    return parts.join(', ');
  };

  const placeOrder = async () => {
    const nextErrors = {
      fullName: validateName(fullName),
      phone: validatePhone(phone),
      area: validateRequiredText(area, 'Area', { min: 2, max: 80 }),
      street: validateRequiredText(street, 'Street', { min: 2, max: 120 }),
      houseNo: validateRequiredText(houseNo, 'House No.', { min: 1, max: 40 }),
      notes: validateNotes(notes),
    };
    setFieldErrors(nextErrors);
    const msg = firstError(Object.values(nextErrors));
    if (msg) {
      Alert.alert('Check your details', msg);
      return;
    }
    setLoading(true);
    try {
      const data = await api.createOrder({
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: buildAddress(),
        notes: notes.trim(),
        checkoutSource: mode,
        items: lineItems.map((it) => ({ productId: it.id, quantity: it.quantity })),
      });
      const orderId = data.order?.id || data.id;
      await clearDirectCheckout();
      if (mode === 'cart') clearCart();
      router.replace(href(`/(customer)/confirmation?id=${orderId}`));
    } catch (e: any) {
      Alert.alert('Order failed', e.message || 'Try again');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (key: string) => [
    styles.input,
    {
      backgroundColor: c.surface,
      borderColor: fieldErrors[key] ? c.danger : c.border,
      color: c.text,
    },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {mode === 'direct' ? (
          <View style={[styles.modeBanner, { backgroundColor: c.infoSoft }]}>
            <Text style={{ color: c.info, fontWeight: '700', fontSize: 13 }}>
              Buying this item only — your cart is unchanged.
            </Text>
          </View>
        ) : null}

        <Text style={[styles.section, { color: c.text }]}>Delivery details</Text>
        <Text style={[styles.label, { color: c.text }]}>Full name</Text>
        <TextInput
          style={inputStyle('fullName')}
          value={fullName}
          onChangeText={setFullName}
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.fullName ? (
          <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.fullName}</Text>
        ) : null}

        <Text style={[styles.label, { color: c.text }]}>Phone</Text>
        <TextInput
          style={inputStyle('phone')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="09xxxxxxxx"
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.phone ? (
          <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.phone}</Text>
        ) : null}

        <Text style={[styles.label, { color: c.text }]}>Area</Text>
        <TextInput
          style={inputStyle('area')}
          value={area}
          onChangeText={setArea}
          placeholder="Neighborhood / area"
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.area ? <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.area}</Text> : null}

        <Text style={[styles.label, { color: c.text }]}>Street</Text>
        <TextInput
          style={inputStyle('street')}
          value={street}
          onChangeText={setStreet}
          placeholder="Street name"
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.street ? (
          <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.street}</Text>
        ) : null}

        <Text style={[styles.label, { color: c.text }]}>House No.</Text>
        <TextInput
          style={inputStyle('houseNo')}
          value={houseNo}
          onChangeText={setHouseNo}
          placeholder="Building / house number"
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.houseNo ? (
          <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.houseNo}</Text>
        ) : null}

        <Text style={[styles.label, { color: c.text }]}>Notes (optional)</Text>
        <TextInput
          style={[...inputStyle('notes'), styles.multiline]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Gate code, landmarks…"
          placeholderTextColor={c.textSoft}
        />
        {fieldErrors.notes ? (
          <Text style={[styles.err, { color: c.danger }]}>{fieldErrors.notes}</Text>
        ) : null}

        <Text style={[styles.section, { color: c.text, marginTop: 20 }]}>Summary</Text>
        {lineItems.map((it) => (
          <View key={it.id} style={styles.line}>
            <Text style={[styles.lineName, { color: c.textMuted }]}>
              {it.name} × {it.quantity}
            </Text>
            <Text style={[styles.linePrice, { color: c.text }]}>
              {formatEtb(it.price * it.quantity)}
            </Text>
          </View>
        ))}

        <View style={[styles.metaRow, { borderTopColor: c.border }]}>
          <Text style={[styles.metaLabel, { color: c.textMuted }]}>Delivery</Text>
          <Text style={[styles.metaValue, { color: c.success }]}>Free</Text>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.payRow}>
            <Ionicons name="cash-outline" size={18} color={c.primary} />
            <Text style={[styles.metaLabel, { color: c.textMuted }]}>Payment</Text>
          </View>
          <Text style={[styles.metaValue, { color: c.text }]}>Pay on delivery</Text>
        </View>
        <View style={[styles.totalRow, { borderTopColor: c.border }]}>
          <Text style={[styles.totalLabel, { color: c.textMuted }]}>Total</Text>
          <Text style={[styles.totalValue, { color: c.primaryDark }]}>{formatEtb(totalPrice)}</Text>
        </View>

        <PrimaryButton title="Place order" onPress={placeOrder} loading={loading} style={{ marginTop: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  modeBanner: { borderRadius: 12, padding: 12, marginBottom: 12 },
  section: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 10 },
  input: {
    minHeight: 50,
    borderRadius: brand.radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  err: { marginTop: 6, fontSize: 12, fontWeight: '600' },
  line: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  lineName: { flex: 1, paddingRight: 12 },
  linePrice: { fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaLabel: { fontWeight: '600' },
  metaValue: { fontWeight: '800' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  totalLabel: { fontWeight: '700' },
  totalValue: { fontSize: 18, fontWeight: '900' },
});
