import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  deliveryStatusLabel,
  orderStatusColor,
  orderStatusLabel,
} from '@/constants/brand';
import { useTheme } from '@/context/ThemeContext';

type Props = {
  status?: string | null;
  kind?: 'order' | 'delivery';
};

export function StatusBadge({ status, kind = 'order' }: Props) {
  const { resolved, colors } = useTheme();
  if (!status) return null;
  const label =
    kind === 'delivery'
      ? deliveryStatusLabel[status] || status
      : orderStatusLabel[status] || status;
  const tone =
    kind === 'order'
      ? orderStatusColor(status, resolved)
      : { bg: colors.primarySoft, text: colors.primaryDark };

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.text, { color: tone.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
