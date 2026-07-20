import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { VenueCard, ProductCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/EmptyState';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { TruckIcon } from '@/components/ui/TruckIcon';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart, totalItems } = useCart();
  const c = useColors();
  const { resolved } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [placesY, setPlacesY] = useState(0);
  const [venues, setVenues] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const [vData, pData] = await Promise.all([api.getVenues(), api.getProducts()]);
      setVenues(vData.venues || vData || []);
      setProducts(pData.products || pData || []);
    } catch (e: any) {
      setError(e.message || 'Failed to load menu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return venues;
    return venues.filter(
      (v) =>
        v.name?.toLowerCase().includes(q) ||
        v.kind?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q)
    );
  }, [venues, query]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!q) return true;
      return p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
    });
    return list.slice(0, 10);
  }, [products, query]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.hello, { color: c.textMuted }]}>
              Hello{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </Text>
            <Text style={[styles.brand, { color: c.text }]}>{brand.name}</Text>
          </View>
          <TouchableOpacity
            style={[styles.cartChip, { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={() => router.push(href('/(customer)/(tabs)/cart'))}
          >
            <Ionicons name="cart-outline" size={20} color={c.primary} />
            {totalItems > 0 ? (
              <View style={[styles.cartBadge, { backgroundColor: c.primary }]}>
                <Text style={styles.cartBadgeText}>{totalItems > 9 ? '9+' : totalItems}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <ThemeToggle />
        </View>

        <View style={[styles.searchWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Ionicons name="search" size={18} color={c.textSoft} />
          <TextInput
            style={[styles.search, { color: c.text }]}
            placeholder="Search places or dishes"
            placeholderTextColor={c.textSoft}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <View style={styles.hero}>
          <View style={styles.heroGlowRight} />
          <View style={styles.heroGlowLeft} />
          <View style={styles.heroInner}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={14} color="#fde68a" />
              <Text style={styles.heroBadgeText}>Fast • Fresh • Local</Text>
            </View>

            <Text style={styles.heroTitle}>
              Order your favorite food,{' '}
              <Text style={styles.heroTitleAccent}>delivered fast.</Text>
            </Text>
            <Text style={styles.heroSub}>
              Discover partner restaurants and popular dishes below.
            </Text>

            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.heroCta}
                onPress={() => scrollRef.current?.scrollTo({ y: placesY, animated: true })}
                activeOpacity={0.9}
              >
                <Text style={styles.heroCtaText}>Browse restaurants</Text>
                <Ionicons name="arrow-forward" size={16} color="#9a3412" />
              </TouchableOpacity>
            </View>

            <View style={styles.heroTrust}>
              <View style={styles.heroTrustIcon}>
                <TruckIcon size={28} color="#fff" strokeWidth={1.75} />
              </View>
              <Text style={styles.heroTrustText}>Local delivery you can trust</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
        ) : error ? (
          <EmptyState title="Couldn’t load menu" subtitle={error} actionLabel="Retry" onAction={load} />
        ) : (
          <>
            <View
              style={styles.sectionRow}
              onLayout={(e) => setPlacesY(e.nativeEvent.layout.y)}
            >
              <Text style={[styles.section, { color: c.text }]}>Places</Text>
              <Text style={[styles.sectionCount, { color: c.textSoft }]}>
                {filteredVenues.length} nearby
              </Text>
            </View>

            {filteredVenues.length === 0 ? (
              <EmptyState title="No places found" subtitle="Try a different search." />
            ) : (
              filteredVenues.map((v, idx) => (
                <VenueCard
                  key={v.id || v.slug}
                  venue={v}
                  featured={idx === 0 && !query}
                  onPress={() => router.push(href(`/(customer)/venue/${v.slug}`))}
                />
              ))
            )}

            <View style={[styles.sectionRow, { marginTop: 10 }]}>
              <Text style={[styles.section, { color: c.text }]}>Popular dishes</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.popularRow}
            >
              {filteredProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  variant="tile"
                  onPress={() => router.push(href(`/(customer)/product/${p.id}`))}
                  onAdd={() => addToCart(p, 1)}
                />
              ))}
            </ScrollView>

            <Text style={[styles.section, { color: c.text, marginTop: 8 }]}>All dishes</Text>
            {filteredProducts.map((p) => (
              <ProductCard
                key={`row-${p.id}`}
                product={p}
                onPress={() => router.push(href(`/(customer)/product/${p.id}`))}
                onAdd={() => addToCart(p, 1)}
              />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 48 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  hello: { fontSize: 13, fontWeight: '600' },
  brand: { fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  cartChip: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  searchWrap: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: brand.radii.lg,
    paddingHorizontal: 14,
    height: 52,
  },
  search: { flex: 1, fontSize: 15 },
  hero: {
    marginTop: 16,
    marginBottom: 8,
    borderRadius: brand.radii.xl,
    overflow: 'hidden',
    backgroundColor: '#c2410c',
  },
  heroGlowRight: {
    position: 'absolute',
    right: -40,
    top: -50,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(251,146,60,0.28)',
  },
  heroGlowLeft: {
    position: 'absolute',
    left: -50,
    bottom: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(249,115,22,0.22)',
  },
  heroInner: {
    padding: 20,
    paddingVertical: 22,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroBadgeText: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  heroTitle: {
    marginTop: 16,
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  heroTitleAccent: {
    color: '#fde68a',
  },
  heroSub: {
    marginTop: 10,
    color: 'rgba(255,237,213,0.95)',
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 320,
  },
  heroActions: {
    marginTop: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  heroCtaText: {
    color: '#9a3412',
    fontWeight: '800',
    fontSize: 14,
  },
  heroTrust: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 14,
  },
  heroTrustIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTrustText: {
    flex: 1,
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '700',
    fontSize: 14,
  },
  sectionRow: {
    marginTop: 18,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  section: {
    fontSize: 18,
    fontWeight: '800',
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  popularRow: {
    paddingBottom: 8,
    paddingRight: 8,
  },
});
