import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

async function setItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch {}
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

async function getItem(key: string) {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return AsyncStorage.getItem(key);
  }
}

async function removeItem(key: string) {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem(key);
    } catch {}
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    await AsyncStorage.removeItem(key);
  }
}

const AUTH_TOKEN = 'auth_token';
const AUTH_USER = 'auth_user';
const ONBOARDING_SEEN = 'onboarding_seen';

export const storage = {
  async setAuth(token: string, user: object) {
    await setItem(AUTH_TOKEN, token);
    await setItem(AUTH_USER, JSON.stringify(user));
  },
  async getAuth(): Promise<{ token: string; user: any } | null> {
    const token = await getItem(AUTH_TOKEN);
    const raw = await getItem(AUTH_USER);
    if (!token || !raw) return null;
    try {
      return { token, user: JSON.parse(raw) };
    } catch {
      return null;
    }
  },
  async clearAuth() {
    await removeItem(AUTH_TOKEN);
    await removeItem(AUTH_USER);
  },
  async setOnboardingSeen() {
    await setItem(ONBOARDING_SEEN, '1');
  },
  async getOnboardingSeen() {
    const v = await getItem(ONBOARDING_SEEN);
    return v === '1';
  },
};
