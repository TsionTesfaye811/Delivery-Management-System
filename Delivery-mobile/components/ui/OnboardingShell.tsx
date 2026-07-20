import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions, ImageSourcePropType } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { storage } from '@/lib/storage';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';
import { useColors, useTheme } from '@/context/ThemeContext';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const { width } = Dimensions.get('window');

export async function finishOnboarding(router: ReturnType<typeof useRouter>) {
  await storage.setOnboardingSeen();
  router.replace(href('/(auth)/login'));
}

type Props = {
  image: ImageSourcePropType;
  lines: string[];
  next?: string;
  isLast?: boolean;
};

export function OnboardingShell({ image, lines, next, isLast }: Props) {
  const router = useRouter();
  const c = useColors();
  const { resolved } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <ThemeToggle size={40} />
        <TouchableOpacity onPress={() => finishOnboarding(router)}>
          <Text style={[styles.skipText, { color: c.textMuted }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.imageContainer}>
        <Image source={image} style={styles.image} resizeMode="contain" />
      </View>

      <View style={styles.textContainer}>
        {lines.map((line) => (
          <Text key={line} style={[styles.title, { color: c.text }]}>
            {line}
          </Text>
        ))}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextButton, { backgroundColor: c.primary }]}
          onPress={() => {
            if (isLast) finishOnboarding(router);
            else if (next) router.push(href(next));
          }}
        >
          <Ionicons name={isLast ? 'checkmark' : 'arrow-forward'} size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    height: 56,
  },
  skipText: { fontSize: 16, fontWeight: '700' },
  imageContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  image: { width: width * 0.78, height: width * 0.78 },
  textContainer: { paddingHorizontal: 28, marginBottom: 24 },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.4,
    lineHeight: 34,
  },
  footer: { alignItems: 'flex-end', paddingHorizontal: 28, paddingBottom: 28 },
  nextButton: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
