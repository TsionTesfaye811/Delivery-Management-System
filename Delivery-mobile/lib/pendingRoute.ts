import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_ROUTE_KEY = 'pending_post_login_route_v1';

/** Save a path to open after the guest signs in (e.g. checkout). */
export async function savePendingRoute(path: string) {
  if (!path) return;
  try {
    await AsyncStorage.setItem(PENDING_ROUTE_KEY, path);
  } catch {}
}

/** Read and clear the pending post-login route. */
export async function takePendingRoute(): Promise<string | null> {
  try {
    const v = await AsyncStorage.getItem(PENDING_ROUTE_KEY);
    if (v) await AsyncStorage.removeItem(PENDING_ROUTE_KEY);
    return v || null;
  } catch {
    return null;
  }
}
