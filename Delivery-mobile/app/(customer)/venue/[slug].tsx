import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { useColors, useTheme } from '@/context/ThemeContext';
import { ProductCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/EmptyState';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';
import { mediaUrl } from '@/lib/mediaUrl';

export default function VenueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const c = useColors();
  const { resolved } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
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
      setCategory('All');
      load();
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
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

  const hero = mediaUrl(venue?.image_url);

  return (
    <View style={[styles.safe, { backgroundColor: c.bg }]}>
      <Stack.Screen
        options={{
          title: venue?.name || 'Menu',
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.text,
        }}
      />
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      {loading ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState title="Couldn’t load place" subtitle={error} actionLabel="Retry" onAction={load} />
      ) : (
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
          {hero ? (
            <Image source={{ uri: hero }} style={styles.hero} />
          ) : (
            <View style={[styles.hero, { backgroundColor: c.primarySoft }]} />
          )}
          <Text style={[styles.name, { color: c.text }]}>{venue?.name}</Text>
          {venue?.description ? (
            <Text style={[styles.desc, { color: c.textMuted }]}>{venue.description}</Text>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? c.primary : c.surface,
                      borderColor: active ? c.primary : c.border,
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={{ fontWeight: '700', color: active ? '#fff' : c.textMuted, fontSize: 13 }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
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
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  hero: { width: '100%', height: 180, borderRadius: brand.radii.lg, marginBottom: 14 },
  name: { fontSize: 24, fontWeight: '900' },
  desc: { marginTop: 6, lineHeight: 20, marginBottom: 8 },
  chips: { marginVertical: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
});
