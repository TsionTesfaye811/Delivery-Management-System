import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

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
  const location = useLocation();
  const cartKey = useMemo(() => getCartKey(user), [user]);
  const [cart, setCart] = useState({ items: [] });

  useEffect(() => {
    if (isAuthenticated) {
      setCart(readCart(cartKey));
    } else {
      setCart({ items: [] });
    }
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
        if (!isAuthenticated) {
          const next = `${location.pathname}${location.search || ""}`;
          navigate(`/login?next=${encodeURIComponent(next)}`);
          return false;
        }
        const qty = Math.max(1, Number(quantity || 1));
        const id = String(product.id);
        setCart((prev) => {
          const idx = prev.items.findIndex((it) => String(it.productId) === id);
          if (idx === -1) {
            return {
              items: [
                ...prev.items,
                {
                  productId: id,
                  name: product.name,
                  price: Number(product.price),
                  image_url: product.image_url,
                  quantity: qty,
                },
              ],
            };
          }
          const merged = [...prev.items];
          merged[idx] = { ...merged[idx], quantity: Number(merged[idx].quantity || 0) + qty };
          return { items: merged };
        });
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
    [cart, itemCount, isAuthenticated, navigate, location.pathname, location.search]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

