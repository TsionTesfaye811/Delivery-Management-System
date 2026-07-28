import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import {
  consumePendingCartAdd,
  mergeCartItem,
  savePendingCartAdd,
} from "../lib/pendingCartIntent";

const CartContext = createContext(null);
const CART_KEY_PREFIX = "cart_v1";

function safeParse(json) {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function getCartKey(user) {
  const userId = user?.id ? String(user.id) : "guest";
  return `${CART_KEY_PREFIX}:${userId}`;
}

function readCart(key) {
  const raw = localStorage.getItem(key);
  const parsed = safeParse(raw);
  if (!parsed || typeof parsed !== "object") return { items: [] };
  if (!Array.isArray(parsed.items)) return { items: [] };
  return { items: parsed.items };
}

function writeCart(key, cart) {
  localStorage.setItem(key, JSON.stringify(cart));
}

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const cartKey = useMemo(() => getCartKey(user), [user]);
  const [cart, setCart] = useState({ items: [] });

  useEffect(() => {
    if (!isAuthenticated) {
      setCart({ items: [] });
      return;
    }
    let next = readCart(cartKey);
    const pending = consumePendingCartAdd();
    if (pending) {
      next = mergeCartItem(next, pending);
      writeCart(cartKey, next);
    }
    setCart(next);
  }, [cartKey, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      writeCart(cartKey, cart);
    }
  }, [cart, cartKey, isAuthenticated]);

  const itemCount = useMemo(
    () => cart.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
    [cart.items]
  );

  const value = useMemo(
    () => ({
      cart,
      itemCount,
      cartKey,
      addItem: (product, quantity) => {
        const qty = Math.max(1, Number(quantity || 1));
        const line = {
          productId: String(product.id),
          name: product.name,
          price: Number(product.price),
          image_url: product.image_url,
          quantity: qty,
        };
        if (!isAuthenticated) {
          savePendingCartAdd(line);
          navigate(`/login?next=${encodeURIComponent("/cart")}`);
          return false;
        }
        setCart((prev) => mergeCartItem(prev, line));
        return true;
      },
      removeItem: (productId) => {
        if (!isAuthenticated) return;
        const id = String(productId);
        setCart((prev) => ({ items: prev.items.filter((it) => String(it.productId) !== id) }));
      },
      setQuantity: (productId, quantity) => {
        if (!isAuthenticated) return;
        const id = String(productId);
        const qty = Math.max(1, Number(quantity || 1));
        setCart((prev) => ({
          items: prev.items.map((it) =>
            String(it.productId) === id ? { ...it, quantity: qty } : it
          ),
        }));
      },
      clear: () => {
        if (!isAuthenticated) return;
        setCart({ items: [] });
      },
    }),
    [cart, itemCount, cartKey, isAuthenticated, navigate]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
