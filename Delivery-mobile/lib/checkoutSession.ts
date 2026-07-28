import AsyncStorage from '@react-native-async-storage/async-storage';

const CHECKOUT_DIRECT_KEY = 'checkout_direct_v1';

export type CheckoutLine = {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
  venueId?: number | null;
};

export async function saveDirectCheckout(items: CheckoutLine[]) {
  const payload = {
    mode: 'direct',
    items: Array.isArray(items) ? items : [],
  };
  try {
    await AsyncStorage.setItem(CHECKOUT_DIRECT_KEY, JSON.stringify(payload));
  } catch {}
}

export async function clearDirectCheckout() {
  try {
    await AsyncStorage.removeItem(CHECKOUT_DIRECT_KEY);
  } catch {}
}

export async function readDirectCheckout(): Promise<CheckoutLine[] | null> {
  try {
    const raw = await AsyncStorage.getItem(CHECKOUT_DIRECT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data?.mode === 'direct' && Array.isArray(data.items) && data.items.length > 0) {
      return data.items as CheckoutLine[];
    }
    return null;
  } catch {
    return null;
  }
}
