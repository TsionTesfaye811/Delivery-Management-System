import { Stack } from 'expo-router';
import { brand } from '@/constants/brand';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: brand.colors.bg },
        animation: 'slide_from_right',
      }}
    />
  );
}
