import React, { useCallback, useRef, useState } from 'react';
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
import { useAuth } from '@/context/AuthContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand, formatEtb, productHasHotTag, productHasPopularTag } from '@/constants/brand';
import { href } from '@/lib/href';
import { mediaUrl } from '@/lib/mediaUrl';
import { savePendingRoute } from '@/lib/pendingRoute';
import { saveDirectCheckout } from '@/lib/checkoutSession';
import { clampQuantity } from '@/lib/validation';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const c = useColors();
  const { resolved } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [product, setProduct] = useState<any>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedMsg, setAddedMsg] = useState('');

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
      setQty(1);
      setAddedMsg('');
      load();
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
    }, [load])
  );

  if (loading) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.safe, { backgroundColor: c.bg }]}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <EmptyState title="Product not found" subtitle={error} actionLabel="Retry" onAction={load} />
      </View>
    );
  }

  const image = mediaUrl(product.image_url);
  const venue = product.venue;
  const isPopular = productHasPopularTag(product);
  const isHot = productHasHotTag(product);

  const onAddToCart = () => {
    addToCart(product, qty);
    setAddedMsg(`Added ${qty} to cart`);
    setTimeout(() => setAddedMsg(''), 2200);
  };

  const onBuyNow = async () => {
    await saveDirectCheckout([
      {
        id: Number(product.id),
        name: product.name,
        price: Number(product.price || 0),
        quantity: clampQuantity(qty),
        imageUrl: product.image_url || null,
        venueId: product.venue_id != null ? Number(product.venue_id) : null,
      },
    ]);
    if (!isAuthenticated) {
      await savePendingRoute('/(customer)/checkout');
      router.push(href('/(auth)/login'));
      return;
    }
    router.push(href('/(customer)/checkout'));
  };

  return (
    <View style={[styles.safe, { backgroundColor: c.bg }]}>
      <Stack.Screen
        options={{ title: product.name, headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text }}
      />
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        {image ? (
          <Image source={{ uri: image }} style={[styles.image, { backgroundColor: c.primarySoft }]} />
        ) : (
          <View style={[styles.image, styles.fallback, { backgroundColor: c.primarySoft }]}>
            <Ionicons name="fast-food-outline" size={40} color={c.primary} />
          </View>
        )}
        <View style={[styles.pricePill, { backgroundColor: c.primary }]}>
          <Text style={styles.price}>{formatEtb(product.price)}</Text>
        </View>

        <View style={styles.tagRow}>
          {product.category ? (
            <View style={[styles.tag, { backgroundColor: c.primarySoft }]}>
              <Text style={[styles.tagText, { color: c.primaryDark }]}>{product.category}</Text>
            </View>
          ) : null}
          {isPopular ? (
            <View style={[styles.tag, { backgroundColor: c.successSoft }]}>
              <Ionicons name="star" size={12} color={c.success} />
              <Text style={[styles.tagText, { color: c.success }]}>Popular</Text>
            </View>
          ) : null}
          {isHot ? (
            <View style={[styles.tag, { backgroundColor: c.warningSoft }]}>
              <Ionicons name="flame" size={12} color={c.warning} />
              <Text style={[styles.tagText, { color: c.warning }]}>Hot</Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.name, { color: c.text }]}>{product.name}</Text>

        {venue?.slug || venue?.name ? (
          <TouchableOpacity
            style={styles.venueLink}
            onPress={() => {
              if (venue?.slug) router.push(href(`/(customer)/venue/${venue.slug}`));
            }}
            disabled={!venue?.slug}
          >
            <Ionicons name="storefront-outline" size={16} color={c.primary} />
            <Text style={[styles.venueLinkText, { color: c.primaryDark }]}>
              {venue.name || 'View place'}
            </Text>
            {venue?.slug ? <Ionicons name="chevron-forward" size={14} color={c.primary} /> : null}
          </TouchableOpacity>
        ) : null}

        {product.description ? (
          <Text style={[styles.desc, { color: c.textMuted }]}>{product.description}</Text>
        ) : null}

        {addedMsg ? (
          <View style={[styles.addedBanner, { backgroundColor: c.successSoft }]}>
            <Ionicons name="checkmark-circle" size={16} color={c.success} />
            <Text style={{ color: c.success, fontWeight: '700', flex: 1 }}>{addedMsg}</Text>
            <TouchableOpacity onPress={() => router.push(href('/(customer)/(tabs)/cart'))}>
              <Text style={{ color: c.primaryDark, fontWeight: '800' }}>View cart</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.qtyRow}>
          <Text style={[styles.qtyLabel, { color: c.text }]}>Quantity</Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity
              style={[styles.qtyBtn, { borderColor: c.border, backgroundColor: c.surface }]}
              onPress={() => setQty((q) => Math.max(1, q - 1))}
            >
              <Ionicons name="remove" size={18} color={c.text} />
            </TouchableOpacity>
            <Text style={[styles.qty, { color: c.text }]}>{qty}</Text>
            <TouchableOpacity
              style={[styles.qtyBtn, { borderColor: c.border, backgroundColor: c.surface }]}
              onPress={() => setQty((q) => Math.min(99, q + 1))}
            >
              <Ionicons name="add" size={18} color={c.text} />
            </TouchableOpacity>
          </View>
        </View>
        <Text style={[styles.qtyHint, { color: c.textSoft }]}>Max 99 per dish</Text>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.border }]}>
        <PrimaryButton title="Add to cart" variant="secondary" onPress={onAddToCart} style={{ flex: 1 }} />
        <PrimaryButton title="Buy now" onPress={onBuyNow} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  image: {
    width: '100%',
    height: 240,
    borderRadius: brand.radii.lg,
  },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  pricePill: {
    alignSelf: 'flex-start',
    marginTop: -22,
    marginLeft: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  price: { color: '#fff', fontWeight: '900', fontSize: 16 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  name: { marginTop: 10, fontSize: 26, fontWeight: '900' },
  venueLink: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  venueLinkText: { fontWeight: '800', fontSize: 14 },
  desc: { marginTop: 10, lineHeight: 22 },
  addedBanner: {
    marginTop: 14,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyRow: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyLabel: { fontWeight: '800' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontSize: 18, fontWeight: '900', minWidth: 20, textAlign: 'center' },
  qtyHint: { marginTop: 6, fontSize: 12, fontWeight: '600' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
  },
});
