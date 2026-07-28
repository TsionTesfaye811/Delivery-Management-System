/** SpeedyDelivery brand — dark tokens aligned with web gray-900 / gray-800 surfaces. */

export const palettes = {
  light: {
    primary: '#f97316',
    primaryDark: '#ea580c',
    primarySoft: '#fff7ed',
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceElevated: '#ffffff',
    border: '#e5e7eb',
    text: '#111827',
    textMuted: '#6b7280',
    textSoft: '#9ca3af',
    success: '#059669',
    successSoft: '#ecfdf5',
    warning: '#d97706',
    warningSoft: '#fffbeb',
    danger: '#dc2626',
    dangerSoft: '#fef2f2',
    info: '#0284c7',
    infoSoft: '#f0f9ff',
    tabBar: '#ffffff',
    overlay: 'rgba(17,24,39,0.45)',
  },
  /** Same dark system as web: gray-900 page, gray-800 cards, gray-700 borders */
  dark: {
    primary: '#f97316',
    primaryDark: '#fb923c',
    primarySoft: '#431407',
    bg: '#111827',
    surface: '#1f2937',
    surfaceElevated: '#374151',
    border: '#374151',
    text: '#f9fafb',
    textMuted: '#9ca3af',
    textSoft: '#6b7280',
    success: '#34d399',
    successSoft: '#064e3b',
    warning: '#fbbf24',
    warningSoft: '#78350f',
    danger: '#f87171',
    dangerSoft: '#7f1d1d',
    info: '#38bdf8',
    infoSoft: '#0c4a6e',
    tabBar: '#111827',
    overlay: 'rgba(0,0,0,0.55)',
  },
} as const;

export type BrandColors = {
  primary: string;
  primaryDark: string;
  primarySoft: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textMuted: string;
  textSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  overlay: string;
};

export const brand = {
  name: 'SpeedyDelivery',
  primary: '#f97316',
  primaryDark: '#ea580c',
  colors: palettes.light,
  radii: {
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28,
    full: 999,
  },
  space: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
} as const;

export const orderStatusLabel: Record<string, string> = {
  pending: 'Awaiting dispatch',
  accepted: 'Driver assigned',
  preparing: 'Preparing',
  delivering: 'Out for delivery',
  completed: 'Delivered',
  cancelled: 'Cancelled',
};

export const trackingSteps = [
  {
    key: 'pending',
    label: 'Order received',
    description: 'Our team has your order; a driver will be assigned next',
  },
  {
    key: 'accepted',
    label: 'Driver assigned',
    description: 'A driver is on your order — kitchen prep or pickup continues',
  },
  {
    key: 'delivering',
    label: 'On the way',
    description: 'Driver is heading to your address',
  },
  {
    key: 'completed',
    label: 'Delivered',
    description: 'Handed off — enjoy your meal',
  },
] as const;

export function orderStatusColor(
  status: string,
  scheme: 'light' | 'dark' = 'light'
): { bg: string; text: string } {
  const dark = scheme === 'dark';
  const map: Record<string, { bg: string; text: string }> = {
    pending: { bg: dark ? '#78350f' : '#fffbeb', text: dark ? '#fcd34d' : '#d97706' },
    accepted: { bg: dark ? '#7c2d12' : '#fff7ed', text: dark ? '#fdba74' : '#ea580c' },
    preparing: { bg: dark ? '#0c4a6e' : '#f0f9ff', text: dark ? '#7dd3fc' : '#0284c7' },
    delivering: { bg: dark ? '#064e3b' : '#ecfdf5', text: dark ? '#6ee7b7' : '#059669' },
    completed: { bg: dark ? '#064e3b' : '#ecfdf5', text: dark ? '#34d399' : '#047857' },
    cancelled: { bg: dark ? '#7f1d1d' : '#fef2f2', text: dark ? '#fca5a5' : '#dc2626' },
  };
  return map[status] || { bg: dark ? '#374151' : '#f3f4f6', text: dark ? '#d1d5db' : '#4b5563' };
}

export const deliveryStatusLabel: Record<string, string> = {
  assigned: 'Assigned',
  picked_up: 'Picked up',
  in_transit: 'On the way',
  delivered: 'Delivered',
};

export function formatEtb(amount: number | string | null | undefined) {
  const n = Number(amount || 0);
  return `${Math.round(n).toLocaleString()} ETB`;
}

export function parseProductTags(product: { tags?: unknown }): string[] {
  const raw = product?.tags;
  if (Array.isArray(raw)) return raw.map((t) => String(t).toLowerCase().trim()).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((t) => String(t).toLowerCase().trim()).filter(Boolean);
      }
      return raw
        .split(',')
        .map((t) => t.toLowerCase().trim())
        .filter(Boolean);
    } catch {
      return raw
        .split(',')
        .map((t) => t.toLowerCase().trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function productHasPopularTag(product: { tags?: unknown }) {
  return parseProductTags(product).includes('popular');
}

export function productHasHotTag(product: { tags?: unknown }) {
  return parseProductTags(product).includes('hot');
}
