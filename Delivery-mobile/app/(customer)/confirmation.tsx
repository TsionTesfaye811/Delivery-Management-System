import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';

export default function ConfirmationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.icon}>
        <Ionicons name="checkmark-circle" size={56} color={brand.colors.success} />
      </View>
      <Text style={styles.title}>Order placed</Text>
      <Text style={styles.sub}>
        Your order #{id} is awaiting dispatch. An admin will assign a driver soon.
      </Text>
      <PrimaryButton
        title="Track order"
        onPress={() => router.replace(href(`/(customer)/track/${id}`))}
        style={{ marginTop: 28, alignSelf: 'stretch' }}
      />
      <PrimaryButton
        title="Back to menu"
        variant="secondary"
        onPress={() => router.replace(href('/(customer)/(tabs)/home'))}
        style={{ marginTop: 12, alignSelf: 'stretch' }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: brand.colors.bg,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: brand.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: '900', color: brand.colors.text },
  sub: {
    marginTop: 10,
    textAlign: 'center',
    color: brand.colors.textMuted,
    lineHeight: 22,
    paddingHorizontal: 12,
  },
});
