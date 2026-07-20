import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatEtb, brand } from '@/constants/brand';
import { useColors } from '@/context/ThemeContext';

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
  featured?: boolean;
};

export function VenueCard({ venue, onPress, featured }: VenueProps) {
  const c = useColors();
  const height = featured ? 200 : 168;

  return (
    <TouchableOpacity
      style={[
        styles.venueCard,
        {
          backgroundColor: c.surface,
          borderColor: c.border,
          height,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.92}
    >
      {venue.image_url ? (
        <ImageBackground source={{ uri: venue.image_url }} style={styles.venueImage} imageStyle={styles.venueImageRadius}>
          <LinearGradient
            colors={['transparent', 'rgba(17,24,39,0.15)', 'rgba(17,24,39,0.88)']}
            style={styles.venueGradient}
          >
            <View style={styles.venueBottom}>
              {venue.kind ? (
                <View style={[styles.kindPill, { backgroundColor: 'rgba(249,115,22,0.92)' }]}>
                  <Text style={styles.kindPillText}>{venue.kind}</Text>
                </View>
              ) : null}
              <Text style={styles.venueName} numberOfLines={1}>
                {venue.name}
              </Text>
              {venue.description ? (
                <Text style={styles.venueDesc} numberOfLines={1}>
                  {venue.description}
                </Text>
              ) : null}
              {venue.product_count != null ? (
                <Text style={styles.venueMeta}>{venue.product_count} dishes available</Text>
              ) : null}
            </View>
          </LinearGradient>
        </ImageBackground>
      ) : (
        <View style={[styles.venueFallback, { backgroundColor: c.primarySoft }]}>
          <Ionicons name="storefront-outline" size={32} color={c.primary} />
          <Text style={[styles.venueNameDark, { color: c.text }]}>{venue.name}</Text>
        </View>
      )}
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
  variant?: 'row' | 'tile';
};

export function ProductCard({ product, onPress, onAdd, variant = 'row' }: ProductProps) {
  const c = useColors();

  if (variant === 'tile') {
    return (
      <TouchableOpacity
        style={[styles.tile, { backgroundColor: c.surface, borderColor: c.border }]}
        onPress={onPress}
        activeOpacity={0.92}
      >
        {product.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.tileImage} />
        ) : (
          <View style={[styles.tileImage, { backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }]}>
            <Ionicons name="fast-food-outline" size={28} color={c.primary} />
          </View>
        )}
        <View style={styles.tileBody}>
          {product.category ? (
            <Text style={[styles.kind, { color: c.primaryDark }]} numberOfLines={1}>
              {product.category}
            </Text>
          ) : null}
          <Text style={[styles.tileName, { color: c.text }]} numberOfLines={2}>
            {product.name}
          </Text>
          <View style={styles.tileFooter}>
            <Text style={[styles.price, { color: c.primaryDark }]}>{formatEtb(product.price)}</Text>
            {onAdd ? (
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: c.primary }]}
                onPress={onAdd}
                hitSlop={8}
              >
                <Ionicons name="add" size={18} color="#fff" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.productCard, { backgroundColor: c.surface, borderColor: c.border }]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {product.image_url ? (
        <Image source={{ uri: product.image_url }} style={styles.productImage} />
      ) : (
        <View
          style={[
            styles.productImage,
            { backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
          ]}
        >
          <Ionicons name="fast-food-outline" size={22} color={c.primary} />
        </View>
      )}
      <View style={styles.productBody}>
        {product.category ? (
          <Text style={[styles.kind, { color: c.primaryDark }]}>{product.category}</Text>
        ) : null}
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={[styles.price, { color: c.primaryDark }]}>{formatEtb(product.price)}</Text>
      </View>
      {onAdd ? (
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.primary }]}
          onPress={onAdd}
          hitSlop={8}
        >
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  venueCard: {
    borderRadius: brand.radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 14,
  },
  venueImage: { flex: 1, width: '100%' },
  venueImageRadius: { borderRadius: brand.radii.xl },
  venueGradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  venueBottom: { gap: 4 },
  kindPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 6,
  },
  kindPillText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  venueName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  venueDesc: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
  },
  venueMeta: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
  venueFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 20,
  },
  venueNameDark: { fontSize: 18, fontWeight: '900' },
  kind: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  name: { fontSize: 16, fontWeight: '800' },
  price: { marginTop: 4, fontSize: 15, fontWeight: '800' },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  productImage: {
    width: 72,
    height: 72,
    borderRadius: 16,
  },
  productBody: { flex: 1 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 168,
    borderRadius: brand.radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginRight: 12,
  },
  tileImage: {
    width: '100%',
    height: 112,
  },
  tileBody: {
    padding: 12,
  },
  tileName: {
    fontSize: 15,
    fontWeight: '800',
    minHeight: 38,
  },
  tileFooter: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
