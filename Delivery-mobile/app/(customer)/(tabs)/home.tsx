import React, { useCallback, useMemo, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useColors, useTheme } from '@/context/ThemeContext';
import { VenueCard, ProductCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/EmptyState';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { brand, productHasPopularTag } from '@/constants/brand';
import { href } from '@/lib/href';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart, totalItems } = useCart();
  const c = useColors();
  const { resolved } = useTheme();
  const [venues, setVenues] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [dishCategory, setDishCategory] = useState('All');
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
    if (!q) return products;
    return products.filter(
      (p) => p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
    );
  }, [products, query]);

  const popularProducts = useMemo(() => {
    return filteredProducts.filter(productHasPopularTag).slice(0, 10);
  }, [filteredProducts]);

  const dishCategories = useMemo(() => {
    const set = new Set<string>();
    filteredProducts.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return ['All', ...Array.from(set).sort()];
  }, [filteredProducts]);

  React.useEffect(() => {
    if (!dishCategories.includes(dishCategory)) {
      setDishCategory('All');
    }
  }, [dishCategories, dishCategory]);

  const menuDishes = useMemo(() => {
    const list =
      dishCategory === 'All'
        ? filteredProducts
        : filteredProducts.filter((p) => p.category === dishCategory);
    return list.slice(0, 30);
  }, [filteredProducts, dishCategory]);

  const firstName = user?.name ? user.name.split(' ')[0] : '';
  const topVenue = filteredVenues[0];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top']}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <ScrollView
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
              {firstName ? `Hi, ${firstName}` : 'Welcome'}
            </Text>
            <Text style={[styles.brand, { color: c.text }]}>{brand.name}</Text>
          </View>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: c.surface, borderColor: c.border }]}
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
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={c.textSoft} />
            </TouchableOpacity>
          ) : null}
        </View>

        <LinearGradient
          colors={['#ea580c', '#f97316', '#fb923c']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroOrbRight} />
          <View style={styles.heroOrbLeft} />
          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              <Ionicons name="bicycle" size={12} color="#fff7ed" />
              <Text style={styles.heroBadgeText}>Free delivery today</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>Craving something{'\n'}delicious?</Text>
          <Text style={styles.heroSub}>Browse places near you and order in minutes.</Text>
          <View style={styles.heroBottom}>
            <TouchableOpacity
              style={styles.heroCta}
              activeOpacity={0.9}
              onPress={() => {
                if (topVenue?.slug) {
                  router.push(href(`/(customer)/venue/${topVenue.slug}`));
                }
              }}
            >
              <Text style={styles.heroCtaText} numberOfLines={1}>
                {topVenue ? `Open ${topVenue.name}` : 'Explore menu'}
              </Text>
              <Ionicons name="arrow-forward" size={15} color="#9a3412" />
            </TouchableOpacity>
            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Text style={styles.heroStatValue}>{venues.length || '—'}</Text>
                <Text style={styles.heroStatLabel}>Places</Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStat}>
                <Text style={styles.heroStatValue}>{products.length || '—'}</Text>
                <Text style={styles.heroStatLabel}>Dishes</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {loading ? (
          <ActivityIndicator color={c.primary} style={{ marginTop: 36 }} />
        ) : error ? (
          <EmptyState title="Couldn’t load menu" subtitle={error} actionLabel="Retry" onAction={load} />
        ) : (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.section, { color: c.text }]}>Places</Text>
              <Text style={[styles.sectionCount, { color: c.textSoft }]}>{filteredVenues.length}</Text>
            </View>

            {filteredVenues.length === 0 ? (
              <EmptyState title="No places found" subtitle="Try a different search." />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hRow}
                decelerationRate="fast"
                snapToInterval={232}
                snapToAlignment="start"
              >
                {filteredVenues.map((v) => (
                  <VenueCard
                    key={v.id || v.slug}
                    venue={v}
                    layout="rail"
                    onPress={() => router.push(href(`/(customer)/venue/${v.slug}`))}
                  />
                ))}
              </ScrollView>
            )}

            {popularProducts.length > 0 ? (
              <>
                <View style={styles.sectionRow}>
                  <Text style={[styles.section, { color: c.text }]}>Popular</Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hRow}
                  decelerationRate="fast"
                >
                  {popularProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      variant="tile"
                      onPress={() => router.push(href(`/(customer)/product/${p.id}`))}
                      onAdd={() => addToCart(p, 1)}
                    />
                  ))}
                </ScrollView>
              </>
            ) : null}

            <View style={styles.sectionRow}>
              <View>
                <Text style={[styles.section, { color: c.text }]}>Menu</Text>
                <Text style={[styles.sectionHint, { color: c.textSoft }]}>
                  Filter by category and add to cart
                </Text>
              </View>
              <Text style={[styles.sectionCount, { color: c.textSoft }]}>{menuDishes.length}</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {dishCategories.map((cat) => {
                const active = dishCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setDishCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? c.primary : c.surface,
                        borderColor: active ? c.primary : c.border,
                      },
                    ]}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={{
                        fontWeight: '800',
                        fontSize: 13,
                        color: active ? '#fff' : c.textMuted,
                      }}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {menuDishes.length === 0 ? (
              <EmptyState title="No dishes in this category" subtitle="Try another filter." />
            ) : (
              <View style={styles.menuList}>
                {menuDishes.map((p) => (
                  <ProductCard
                    key={`menu-${p.id}`}
                    product={p}
                    variant="row"
                    onPress={() => router.push(href(`/(customer)/product/${p.id}`))}
                    onAdd={() => addToCart(p, 1)}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingTop: 8,
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hello: {
    fontSize: 13,
    fontWeight: '600',
  },
  brand: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  searchWrap: {
    marginTop: 12,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  search: { flex: 1, fontSize: 15, paddingVertical: 0 },
  hero: {
    marginTop: 14,
    marginHorizontal: 16,
    borderRadius: 22,
    padding: 16,
    paddingBottom: 14,
    overflow: 'hidden',
  },
  heroOrbRight: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    right: -30,
    top: -36,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroOrbLeft: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    left: -24,
    bottom: -28,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroBadgeText: {
    color: '#fff7ed',
    fontSize: 11,
    fontWeight: '800',
  },
  heroTitle: {
    marginTop: 12,
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  heroSub: {
    marginTop: 6,
    color: 'rgba(255,247,237,0.92)',
    fontSize: 13,
    lineHeight: 18,
    maxWidth: '92%',
  },
  heroBottom: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxWidth: '58%',
  },
  heroCtaText: {
    color: '#9a3412',
    fontWeight: '800',
    fontSize: 13,
    flexShrink: 1,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  heroStat: {
    alignItems: 'center',
    minWidth: 36,
  },
  heroStatValue: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  heroStatDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: 8,
  },
  sectionRow: {
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  section: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionHint: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  hRow: {
    paddingHorizontal: 16,
    paddingBottom: 2,
  },
  chipRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginRight: 8,
  },
  menuList: {
    paddingHorizontal: 16,
  },
});
