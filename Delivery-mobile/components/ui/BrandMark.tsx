import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { brand } from '@/constants/brand';
import { useColors } from '@/context/ThemeContext';
import { TruckIcon } from '@/components/ui/TruckIcon';

type Props = {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  inverted?: boolean;
  style?: ViewStyle;
};

const sizes = {
  sm: { box: 36, icon: 20, text: 16 },
  md: { box: 44, icon: 24, text: 18 },
  lg: { box: 56, icon: 30, text: 22 },
};

/** Shared SpeedyDelivery mark — Lucide truck + wordmark (matches web). */
export function BrandMark({ size = 'md', showWordmark = true, inverted = false, style }: Props) {
  const c = useColors();
  const s = sizes[size];
  return (
    <View style={[styles.row, style]}>
      <View
        style={[
          styles.logo,
          {
            width: s.box,
            height: s.box,
            borderRadius: s.box * 0.32,
            backgroundColor: inverted ? 'rgba(255,255,255,0.2)' : c.primary,
          },
        ]}
      >
        <TruckIcon size={s.icon} color="#fff" strokeWidth={1.75} />
      </View>
      {showWordmark ? (
        <Text
          style={[
            styles.wordmark,
            { fontSize: s.text, color: inverted ? '#fff' : c.text },
          ]}
        >
          {brand.name}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontWeight: '900', letterSpacing: -0.4 },
});
