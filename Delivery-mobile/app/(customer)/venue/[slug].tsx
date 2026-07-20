import React, { useCallback, useMemo, useState } from 'react';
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
import { api } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { ProductCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function VenueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const [venue, setVenue] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      setError('');
      const data = await api.getVenue(slug);
      const v = data.venue || data;
      setVenue(v);
      let list: any[] = [];
      if (Array.isArray(v.categories)) {
        for (const group of v.categories) {
          if (Array.isArray(group.products)) list.push(...group.products);
        }
      }
      if (!list.length) {
        list = data.products || v.products || [];
      }
      if (!list.length) {
        const all = await api.getProducts();
        const productsAll = all.products || all || [];
        list = productsAll.filter((p: any) => Number(p.venue_id) === Number(v.id));
      }
      setProducts(list);
    } catch (e: any) {
      setError(e.message || 'Failed to load venue');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  const filtered = useMemo(() => {
    if (category === 'All') return products;
    return products.filter((p) => p.category === category);
  }, [products, category]);

  return (
    <View style={styles.safe}>
      <Stack.Screen options={{ title: venue?.name || 'Menu' }} />
      <StatusBar style="dark" />
      {loading ? (
        <ActivityIndicator color={brand.colors.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState title="Couldn’t load place" subtitle={error} actionLabel="Retry" onAction={load} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {venue?.image_url ? (
            <Image source={{ uri: venue.image_url }} style={styles.hero} />
          ) : (
            <View style={[styles.hero, styles.heroFallback]} />
          )}
          <Text style={styles.name}>{venue?.name}</Text>
          {venue?.description ? <Text style={styles.desc}>{venue.description}</Text> : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {categories.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, category === c && styles.chipActive]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {filtered.length === 0 ? (
            <EmptyState title="No dishes" subtitle="This place has no menu items yet." />
          ) : (
            filtered.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onPress={() => router.push(href(`/(customer)/product/${p.id}`))}
                onAdd={() => addToCart(p, 1)}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: brand.colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  hero: { width: '100%', height: 180, borderRadius: brand.radii.lg, marginBottom: 14 },
  heroFallback: { backgroundColor: brand.colors.primarySoft },
  name: { fontSize: 24, fontWeight: '900', color: brand.colors.text },
  desc: { marginTop: 6, color: brand.colors.textMuted, lineHeight: 20, marginBottom: 8 },
  chips: { marginVertical: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: brand.colors.surface,
    borderWidth: 1,
    borderColor: brand.colors.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: brand.colors.primary, borderColor: brand.colors.primary },
  chipText: { fontWeight: '700', color: brand.colors.textMuted, fontSize: 13 },
  chipTextActive: { color: '#fff' },
});
