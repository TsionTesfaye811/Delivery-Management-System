import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/context/AuthContext';
import { storage } from '@/lib/storage';
import { brand } from '@/constants/brand';
import { href } from '@/lib/href';
import { TruckIcon } from '@/components/ui/TruckIcon';

export default function SplashScreen() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const t = setTimeout(async () => {
      if (isAuthenticated && user) {
        if (user.role === 'driver') {
          router.replace(href('/(driver)/(tabs)/assigned'));
        } else if (user.role === 'customer') {
          router.replace(href('/(customer)/(tabs)/home'));
        } else {
          router.replace(href('/(auth)/login'));
        }
        return;
      }

      const seen = await storage.getOnboardingSeen();
      if (seen) {
        router.replace(href('/(auth)/login'));
      } else {
        router.replace(href('/(onboarding)/onboarding-2'));
      }
    }, 1100);

    return () => clearTimeout(t);
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.logo}>
        <TruckIcon size={40} color="#fff" strokeWidth={1.75} />
      </View>
      <Text style={styles.title}>{brand.name}</Text>
      <Text style={styles.subtitle}>Food & local delivery</Text>
      <ActivityIndicator color="#fff" style={{ marginTop: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brand.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '600',
  },
});
