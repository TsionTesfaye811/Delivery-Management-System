import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/context/AuthContext';
import { clampQuantity } from '@/lib/validation';

export interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
  venueId?: number | null;
}

interface CartContextType {
  items: CartItem[];
  ready: boolean;
  addToCart: (product: any, quantity?: number) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | null>(null);
const CART_KEY_PREFIX = 'cart_v1';

function cartKeyFor(userId: string | number | null | undefined) {
  return `${CART_KEY_PREFIX}:${userId != null && userId !== '' ? String(userId) : 'guest'}`;
}

function safeParseItems(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.items)) return [];
    return parsed.items
      .map((it: any) => ({
        id: Number(it.id),
        name: String(it.name || ''),
        price: Number(it.price || 0),
        quantity: clampQuantity(it.quantity || 1),
        imageUrl: it.imageUrl ?? it.image_url ?? null,
        venueId: it.venueId != null ? Number(it.venueId) : it.venue_id != null ? Number(it.venue_id) : null,
      }))
      .filter((it: CartItem) => Number.isFinite(it.id) && it.id > 0);
  } catch {
    return [];
  }
}

function normalizeProduct(product: any, quantity: number): CartItem {
  const id = Number(product.id ?? product._id);
  return {
    id,
    name: product.name,
    price: Number(product.price || 0),
    quantity: clampQuantity(quantity),
    imageUrl: product.image_url || product.imageUrl || null,
    venueId: product.venue_id != null ? Number(product.venue_id) : product.venueId ?? null,
  };
}

function mergeItems(prev: CartItem[], line: CartItem): CartItem[] {
  const existing = prev.find((item) => item.id === line.id);
  if (existing) {
    return prev.map((item) =>
      item.id === line.id
        ? { ...item, quantity: clampQuantity(item.quantity + line.quantity) }
        : item
    );
  }
  return [...prev, line];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const keyRef = useRef(cartKeyFor(null));
  const skipNextPersist = useRef(false);

  const userId = isAuthenticated && user?.id != null ? user.id : null;
  const storageKey = cartKeyFor(userId);

  useEffect(() => {
    let alive = true;
    (async () => {
      setReady(false);
      const prevKey = keyRef.current;
      const nextKey = storageKey;

      let nextItems = safeParseItems(await AsyncStorage.getItem(nextKey));

      // Logging in: merge guest cart into the user cart once.
      if (prevKey.endsWith(':guest') && nextKey !== prevKey) {
        const guestItems = safeParseItems(await AsyncStorage.getItem(prevKey));
        if (guestItems.length) {
          let merged = nextItems;
          for (const g of guestItems) merged = mergeItems(merged, g);
          nextItems = merged;
          await AsyncStorage.setItem(nextKey, JSON.stringify({ items: nextItems }));
          await AsyncStorage.setItem(prevKey, JSON.stringify({ items: [] }));
        }
      }

      // Logging out: show empty guest cart (don't keep previous user's items).
      if (!prevKey.endsWith(':guest') && nextKey.endsWith(':guest') && prevKey !== nextKey) {
        nextItems = [];
        await AsyncStorage.setItem(nextKey, JSON.stringify({ items: [] }));
      }

      if (!alive) return;
      keyRef.current = nextKey;
      skipNextPersist.current = true;
      setItems(nextItems);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }
    AsyncStorage.setItem(storageKey, JSON.stringify({ items })).catch(() => {});
  }, [items, ready, storageKey]);

  const addToCart = useCallback((product: any, quantity: number = 1) => {
    const line = normalizeProduct(product, quantity);
    if (!Number.isFinite(line.id) || line.id <= 0) return;
    setItems((prev) => mergeItems(prev, line));
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const updateQuantity = useCallback(
    (productId: number, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(productId);
        return;
      }
      const qty = clampQuantity(quantity);
      setItems((prev) =>
        prev.map((item) => (item.id === productId ? { ...item, quantity: qty } : item))
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        ready,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
