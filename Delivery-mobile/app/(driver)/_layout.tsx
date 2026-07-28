import { Stack } from 'expo-router';
import { useColors } from '@/context/ThemeContext';

export default function DriverLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.bg },
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.text,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="order/[id]" options={{ headerShown: false, title: 'Delivery' }} />
    </Stack>
  );
}
