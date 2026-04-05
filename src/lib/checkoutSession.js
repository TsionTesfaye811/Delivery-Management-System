/** Single-item / buy-now checkout — separate from the shopping cart */

export const CHECKOUT_DIRECT_STORAGE_KEY = "checkout_direct_v1";

export function safeParse(json) {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Save line items for “Continue to checkout” from product page (does not touch cart). */
export function saveDirectCheckout(items) {
  const payload = {
    mode: "direct",
    items: Array.isArray(items) ? items : [],
  };
  sessionStorage.setItem(CHECKOUT_DIRECT_STORAGE_KEY, JSON.stringify(payload));
}

export function clearDirectCheckout() {
  sessionStorage.removeItem(CHECKOUT_DIRECT_STORAGE_KEY);
}

/** Read stored direct checkout if present */
export function readDirectCheckout() {
  const data = safeParse(sessionStorage.getItem(CHECKOUT_DIRECT_STORAGE_KEY));
  if (data?.mode === "direct" && Array.isArray(data.items) && data.items.length > 0) {
    return data.items;
  }
  return null;
}

/**
 * Cart checkout: state.checkoutMode === 'cart' → use cart items only.
 * Direct checkout: state + sessionStorage → only those items (not merged with cart).
 */
export function resolveCheckoutLineItems(cartItems, locationState) {
  const state = locationState;
  if (state?.checkoutMode === "cart") {
    return { mode: "cart", items: cartItems };
  }
  if (state?.checkoutMode === "direct") {
    const direct = readDirectCheckout();
    return { mode: "direct", items: direct || [] };
  }
  const direct = readDirectCheckout();
  if (direct) {
    return { mode: "direct", items: direct };
  }
  return { mode: "cart", items: cartItems };
}
