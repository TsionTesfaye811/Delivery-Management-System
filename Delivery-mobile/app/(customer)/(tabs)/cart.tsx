import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';
import { mediaUrl } from '@/lib/mediaUrl';
import { savePendingRoute } from '@/lib/pendingRoute';
import { clearDirectCheckout } from '@/lib/checkoutSession';
import { clampQuantity } from '@/lib/validation';

export default function CartScreen() {
  const { items, updateQuantity, removeFromCart, clearCart, totalPrice } = useCart();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Your cart</Text>
        {items.length > 0 ? (
          <TouchableOpacity onPress={clearCart}>
            <Text style={[styles.clear, { color: c.danger }]}>Clear</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon="cart-outline"
          title="Cart is empty"
          subtitle="Add dishes from a place to get started."
          actionLabel="Browse menu"
          onAction={() => router.push(href('/(customer)/(tabs)/home'))}
        />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.list}>
            {items.map((item) => (
              <View
                key={item.id}
                style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}
              >
                {item.imageUrl ? (
                  <Image source={{ uri: mediaUrl(item.imageUrl) }} style={styles.image} />
                ) : (
                  <View
                    style={[
                      styles.image,
                      styles.fallback,
                      { backgroundColor: c.primarySoft },
                    ]}
                  >
                    <Ionicons name="fast-food-outline" size={20} color={c.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: c.text }]}>{item.name}</Text>
                  <Text style={[styles.price, { color: c.primaryDark }]}>
                    {formatEtb(item.price)} each
                  </Text>
                  <Text style={[styles.lineTotal, { color: c.text }]}>
                    Line total {formatEtb(item.price * item.quantity)}
                  </Text>
                  <View style={styles.qtyRow}>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { backgroundColor: c.bg, borderColor: c.border }]}
                      onPress={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Ionicons name="remove" size={16} color={c.text} />
                    </TouchableOpacity>
                    <Text style={[styles.qty, { color: c.text }]}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { backgroundColor: c.bg, borderColor: c.border }]}
                      onPress={() => updateQuantity(item.id, clampQuantity(item.quantity + 1))}
                    >
                      <Ionicons name="add" size={16} color={c.text} />
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                  <Ionicons name="trash-outline" size={20} color={c.danger} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.border }]}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: c.textMuted }]}>Subtotal</Text>
              <Text style={[styles.totalValue, { color: c.text }]}>{formatEtb(totalPrice)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: c.textMuted }]}>Delivery</Text>
              <Text style={[styles.metaValue, { color: c.success }]}>Free</Text>
            </View>
            <View style={[styles.totalRow, { marginBottom: 12 }]}>
              <Text style={[styles.totalLabel, { color: c.textMuted }]}>Payment</Text>
              <Text style={[styles.metaValue, { color: c.text }]}>Pay on delivery</Text>
            </View>
            <PrimaryButton
              title="Checkout"
              onPress={async () => {
                await clearDirectCheckout();
                if (!isAuthenticated) {
                  await savePendingRoute('/(customer)/checkout');
                  router.push(href('/(auth)/login'));
                  return;
                }
                router.push(href('/(customer)/checkout'));
              }}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 26, fontWeight: '900' },
  clear: { fontWeight: '700' },
  list: { padding: 20, paddingBottom: 140 },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  image: { width: 68, height: 68, borderRadius: 16 },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800' },
  price: { marginTop: 2, fontWeight: '700' },
  lineTotal: { marginTop: 2, fontSize: 13, fontWeight: '700' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontWeight: '800', minWidth: 16, textAlign: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    borderTopWidth: 1,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  totalLabel: { fontWeight: '600' },
  totalValue: { fontSize: 18, fontWeight: '900' },
  metaValue: { fontWeight: '800', fontSize: 14 },
});
