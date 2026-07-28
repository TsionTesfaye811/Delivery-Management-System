import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatEtb } from '@/constants/brand';
import { useColors, useTheme } from '@/context/ThemeContext';
import { mediaUrl } from '@/lib/mediaUrl';

type VenueProps = {
  venue: {
    id?: number;
    slug: string;
    name: string;
    kind?: string;
    description?: string | null;
    image_url?: string | null;
    product_count?: number;
  };
  onPress: () => void;
  /** Horizontal rail card for home (default). Use "wide" for full-width stacks. */
  layout?: 'rail' | 'wide';
};

export function VenueCard({ venue, onPress, layout = 'rail' }: VenueProps) {
  const c = useColors();
  const { resolved } = useTheme();
  const img = mediaUrl(venue.image_url);
  const isRail = layout === 'rail';
  const dishLabel =
    venue.product_count != null
      ? `${venue.product_count} ${venue.product_count === 1 ? 'dish' : 'dishes'}`
      : 'Menu';

  return (
    <TouchableOpacity
      style={[
        isRail ? styles.venueRail : styles.venueWide,
        {
          backgroundColor: c.surface,
          borderColor: c.border,
          ...cardShadow(resolved),
        },
      ]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View
        style={[
          isRail ? styles.venueRailHero : styles.venueWideHero,
          { backgroundColor: c.primarySoft },
        ]}
      >
        {img ? (
          <Image source={{ uri: img }} style={styles.fillImg} />
        ) : (
          <View style={styles.centerFallback}>
            <Ionicons name="storefront-outline" size={28} color={c.primary} />
          </View>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(15,23,42,0.55)']}
          style={styles.heroFade}
        />
        {venue.kind ? (
          <View style={styles.kindChip}>
            <Text style={[styles.kindChipText, { color: c.primaryDark }]}>{venue.kind}</Text>
          </View>
        ) : null}
        <Text style={styles.venueNameOnImage} numberOfLines={1}>
          {venue.name}
        </Text>
      </View>

      <View style={styles.venueRailBody}>
        <Text style={[styles.venueMeta, { color: c.textMuted }]} numberOfLines={1}>
          {dishLabel} · Free delivery
        </Text>
      </View>
    </TouchableOpacity>
  );
}

type ProductProps = {
  product: {
    id: number;
    name: string;
    price: number;
    image_url?: string | null;
    category?: string;
  };
  onPress: () => void;
  onAdd?: () => void;
  variant?: 'row' | 'tile' | 'grid';
};

export function ProductCard({ product, onPress, onAdd, variant = 'row' }: ProductProps) {
  const c = useColors();
  const { resolved } = useTheme();
  const img = mediaUrl(product.image_url);

  if (variant === 'tile' || variant === 'grid') {
    const isGrid = variant === 'grid';
    return (
      <TouchableOpacity
        style={[
          isGrid ? styles.gridCard : styles.tile,
          {
            backgroundColor: c.surface,
            borderColor: c.border,
            ...cardShadow(resolved),
          },
        ]}
        onPress={onPress}
        activeOpacity={0.9}
      >
        <View style={[isGrid ? styles.gridImageWrap : styles.tileImageWrap, { backgroundColor: c.primarySoft }]}>
          {img ? (
            <Image source={{ uri: img }} style={styles.fillImg} />
          ) : (
            <View style={styles.centerFallback}>
              <Ionicons name="fast-food-outline" size={26} color={c.primary} />
            </View>
          )}
          <View style={[styles.pricePill, { backgroundColor: c.surface }]}>
            <Text style={[styles.pricePillText, { color: c.primaryDark }]}>
              {formatEtb(product.price)}
            </Text>
          </View>
        </View>
        <View style={styles.tileBody}>
          {product.category ? (
            <Text style={[styles.category, { color: c.primaryDark }]} numberOfLines={1}>
              {product.category}
            </Text>
          ) : null}
          <Text style={[styles.tileName, { color: c.text }]} numberOfLines={2}>
            {product.name}
          </Text>
          {onAdd ? (
            <TouchableOpacity
              style={[styles.addBtnWide, { backgroundColor: c.primary }]}
              onPress={onAdd}
              activeOpacity={0.85}
              hitSlop={6}
            >
              <Ionicons name="add" size={15} color="#fff" />
              <Text style={styles.addBtnWideText}>Add</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.productCard,
        {
          backgroundColor: c.surface,
          borderColor: c.border,
          ...cardShadow(resolved),
        },
      ]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={[styles.productImageWrap, { backgroundColor: c.primarySoft }]}>
        {img ? (
          <Image source={{ uri: img }} style={styles.fillImg} />
        ) : (
          <View style={styles.centerFallback}>
            <Ionicons name="fast-food-outline" size={22} color={c.primary} />
          </View>
        )}
      </View>
      <View style={styles.productBody}>
        {product.category ? (
          <Text style={[styles.category, { color: c.primaryDark }]} numberOfLines={1}>
            {product.category}
          </Text>
        ) : null}
        <Text style={[styles.name, { color: c.text }]} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={[styles.price, { color: c.primaryDark }]}>{formatEtb(product.price)}</Text>
      </View>
      {onAdd ? (
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.primary }]}
          onPress={onAdd}
          activeOpacity={0.85}
          hitSlop={8}
        >
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
}

function cardShadow(scheme: 'light' | 'dark') {
  if (scheme === 'dark') {
    return Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 2 },
      default: {},
    });
  }
  return Platform.select({
    ios: {
      shadowColor: '#0f172a',
      shadowOpacity: 0.07,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 2 },
    default: {},
  });
}

const styles = StyleSheet.create({
  venueRail: {
    width: 220,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    marginRight: 12,
  },
  venueWide: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  venueRailHero: {
    width: '100%',
    height: 118,
  },
  venueWideHero: {
    width: '100%',
    height: 140,
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  centerFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFade: {
    ...StyleSheet.absoluteFillObject,
  },
  kindChip: {
    position: 'absolute',
    left: 10,
    top: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  kindChipText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  venueNameOnImage: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  venueRailBody: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  venueMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  category: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 19,
  },
  price: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '800',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    marginBottom: 10,
    gap: 12,
  },
  productImageWrap: {
    width: 78,
    height: 78,
    borderRadius: 16,
    overflow: 'hidden',
  },
  productBody: { flex: 1, minWidth: 0 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 152,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginRight: 10,
  },
  gridCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    maxWidth: '48%',
  },
  tileImageWrap: {
    width: '100%',
    height: 100,
  },
  gridImageWrap: {
    width: '100%',
    height: 110,
  },
  pricePill: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pricePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  tileBody: {
    padding: 10,
    paddingTop: 8,
  },
  tileName: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
    minHeight: 34,
    lineHeight: 17,
  },
  addBtnWide: {
    marginTop: 8,
    height: 30,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  addBtnWideText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
});
