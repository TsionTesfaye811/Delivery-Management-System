/** Queued cart line when a guest taps “Add to cart” before signing in. */

export const PENDING_CART_ADD_KEY = "pending_cart_add_v1";

function safeParse(json) {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * @param {{ productId: string, name: string, price: number, image_url?: string, quantity: number }} item
 */
export function savePendingCartAdd(item) {
  if (!item?.productId) return;
  sessionStorage.setItem(
    PENDING_CART_ADD_KEY,
    JSON.stringify({
      productId: String(item.productId),
      name: item.name,
      price: Number(item.price),
      image_url: item.image_url,
      quantity: Math.max(1, Number(item.quantity || 1)),
    })
  );
}

/** Read and clear a pending add (once). */
export function consumePendingCartAdd() {
  const data = safeParse(sessionStorage.getItem(PENDING_CART_ADD_KEY));
  sessionStorage.removeItem(PENDING_CART_ADD_KEY);
  if (!data?.productId) return null;
  return {
    productId: String(data.productId),
    name: data.name,
    price: Number(data.price),
    image_url: data.image_url,
    quantity: Math.max(1, Number(data.quantity || 1)),
  };
}

export function mergeCartItem(cart, item) {
  const id = String(item.productId);
  const qty = Math.max(1, Number(item.quantity || 1));
  const idx = cart.items.findIndex((it) => String(it.productId) === id);
  if (idx === -1) {
    return {
      items: [
        ...cart.items,
        {
          productId: id,
          name: item.name,
          price: Number(item.price),
          image_url: item.image_url,
          quantity: qty,
        },
      ],
    };
  }
  const merged = [...cart.items];
  merged[idx] = {
    ...merged[idx],
    quantity: Number(merged[idx].quantity || 0) + qty,
  };
  return { items: merged };
}
