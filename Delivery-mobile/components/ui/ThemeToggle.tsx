import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { brand } from '@/constants/brand';

export function ThemeToggle({ size = 44 }: { size?: number }) {
  const { resolved, toggle, colors } = useTheme();
  const isDark = resolved === 'dark';
  return (
    <TouchableOpacity
      onPress={toggle}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={[
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: brand.radii.md,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Ionicons
        name={isDark ? 'sunny' : 'moon'}
        size={20}
        color={isDark ? colors.primary : colors.primaryDark}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
