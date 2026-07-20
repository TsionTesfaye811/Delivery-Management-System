import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb } from '@/constants/brand';
import { href } from '@/lib/href';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<any>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await api.getProduct(id);
      setProduct(data.product || data);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) {
    return <ActivityIndicator color={brand.colors.primary} style={{ marginTop: 40 }} />;
  }

  if (error || !product) {
    return <EmptyState title="Product not found" subtitle={error} actionLabel="Retry" onAction={load} />;
  }

  return (
    <View style={styles.safe}>
      <Stack.Screen options={{ title: product.name }} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        {product.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.fallback]}>
            <Ionicons name="fast-food-outline" size={40} color={brand.colors.primary} />
          </View>
        )}
        <View style={styles.pricePill}>
          <Text style={styles.price}>{formatEtb(product.price)}</Text>
        </View>
        {product.category ? <Text style={styles.category}>{product.category}</Text> : null}
        <Text style={styles.name}>{product.name}</Text>
        {product.description ? <Text style={styles.desc}>{product.description}</Text> : null}

        <View style={styles.qtyRow}>
          <Text style={styles.qtyLabel}>Quantity</Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty((q) => Math.max(1, q - 1))}>
              <Ionicons name="remove" size={18} color={brand.colors.text} />
            </TouchableOpacity>
            <Text style={styles.qty}>{qty}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty((q) => q + 1)}>
              <Ionicons name="add" size={18} color={brand.colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          title="Add to cart"
          variant="secondary"
          onPress={() => {
            addToCart(product, qty);
            router.push(href('/(customer)/(tabs)/cart'));
          }}
          style={{ flex: 1 }}
        />
        <PrimaryButton
          title="Buy now"
          onPress={() => {
            addToCart(product, qty);
            router.push(href('/(customer)/checkout'));
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  content: { padding: 20, paddingBottom: 120 },
  image: {
    width: '100%',
    height: 240,
    borderRadius: brand.radii.lg,
    backgroundColor: brand.colors.primarySoft,
  },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  pricePill: {
    alignSelf: 'flex-start',
    marginTop: -22,
    marginLeft: 12,
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  price: { color: '#fff', fontWeight: '900', fontSize: 16 },
  category: {
    marginTop: 16,
    fontSize: 12,
    fontWeight: '800',
    color: brand.colors.primaryDark,
    textTransform: 'uppercase',
  },
  name: { marginTop: 6, fontSize: 26, fontWeight: '900', color: brand.colors.text },
  desc: { marginTop: 10, color: brand.colors.textMuted, lineHeight: 22 },
  qtyRow: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyLabel: { fontWeight: '800', color: brand.colors.text },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: brand.colors.border,
    backgroundColor: brand.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontSize: 18, fontWeight: '900', color: brand.colors.text, minWidth: 20, textAlign: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: brand.colors.surface,
    borderTopWidth: 1,
    borderTopColor: brand.colors.border,
  },
});
