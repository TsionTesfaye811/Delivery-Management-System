import { Platform } from 'react-native';
import Constants from 'expo-constants';

let BASE_URL = 'http://localhost:5000/api';

if (Constants.expoConfig?.hostUri) {
  const hostIp = Constants.expoConfig.hostUri.split(':')[0];
  BASE_URL = `http://${hostIp}:5000/api`;
} else if (Platform.OS === 'android') {
  BASE_URL = 'http://10.0.2.2:5000/api';
}

let apiToken: string | null = null;

export const setApiToken = (token: string | null) => {
  apiToken = token;
};

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (apiToken) {
    headers.set('Authorization', `Bearer ${apiToken}`);
  }

  const response = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(data?.error || data?.message || 'API request failed', response.status);
  }

  return data;
}

export const api = {
  login: (credentials: { email: string; password: string }) =>
    fetchWithAuth('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData: { name: string; email: string; password: string; role?: string }) =>
    fetchWithAuth('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  forgotPassword: (payload: { email: string }) =>
    fetchWithAuth('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload: { token: string; password: string }) =>
    fetchWithAuth('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProducts: () => fetchWithAuth('/products'),
  getProduct: (id: string | number) => fetchWithAuth(`/products/${id}`),
  getVenues: () => fetchWithAuth('/venues'),
  getVenue: (slug: string) => fetchWithAuth(`/venues/${slug}`),
  getMenu: () => fetchWithAuth('/venues/menu'),

  createOrder: (orderData: {
    fullName: string;
    phone: string;
    address: string;
    notes?: string;
    checkoutSource?: string;
    items: { productId: number; quantity: number }[];
  }) =>
    fetchWithAuth('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    }),

  getOrders: () => fetchWithAuth('/orders'),
  getOrder: (id: string | number) => fetchWithAuth(`/orders/${id}`),
  getOrderStatus: (id: string | number) => fetchWithAuth(`/orders/${id}/status`),
  cancelOrder: (id: string | number) =>
    fetchWithAuth(`/orders/${id}/cancel`, { method: 'POST' }),
  deleteOrder: (id: string | number) =>
    fetchWithAuth(`/orders/${id}`, { method: 'DELETE' }),

  driverGetAvailableOrders: () => fetchWithAuth('/driver/orders/available'),
  driverGetOrder: (id: string | number) => fetchWithAuth(`/driver/orders/${id}`),
  driverUpdateOrderStatus: (id: string | number, orderStatus: string) =>
    fetchWithAuth(`/driver/orders/${id}/order-status`, {
      method: 'PATCH',
      body: JSON.stringify({ orderStatus }),
    }),
  driverUpdateDeliveryStatus: (id: string | number, status: string) =>
    fetchWithAuth(`/driver/orders/${id}/delivery-status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  driverGetDeliveries: () => fetchWithAuth('/driver/deliveries'),
  driverHideOrder: (id: string | number) =>
    fetchWithAuth(`/driver/orders/${id}/hide-from-list`, { method: 'POST' }),
  driverReportIssue: (id: string | number, message: string) =>
    fetchWithAuth(`/driver/orders/${id}/report-issue`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};

export { BASE_URL };
