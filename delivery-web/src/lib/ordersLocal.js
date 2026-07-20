/**
 * Local order persistence (demo). Replace with API calls when backend is wired.
 */

function safeParse(json) {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getOrdersStorageKey(user) {
  const userId = user?.id ? String(user.id) : "guest";
  return `orders_v1:${userId}`;
}

export function readOrdersLocal(user) {
  const key = getOrdersStorageKey(user);
  const parsed = safeParse(localStorage.getItem(key));
  if (!parsed || typeof parsed !== "object") return { orders: [] };
  if (!Array.isArray(parsed.orders)) return { orders: [] };
  return { orders: parsed.orders };
}

export function writeOrdersLocal(user, value) {
  const key = getOrdersStorageKey(user);
  localStorage.setItem(key, JSON.stringify(value));
}

/** Remove legacy demo order keys (orders_v1:*) so UI matches empty API history. */
export function clearLegacyOrderStorage() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith("orders_v1:")) localStorage.removeItem(k);
  }
}

/** Sorted newest first */
export function listOrdersForUser(user) {
  const { orders } = readOrdersLocal(user);
  return [...orders].sort((a, b) => {
    const ta = new Date(a.createdAt || 0).getTime();
    const tb = new Date(b.createdAt || 0).getTime();
    return tb - ta;
  });
}

export function findOrderForUser(user, orderId) {
  const id = String(orderId || "");
  return listOrdersForUser(user).find((o) => String(o.id) === id) ?? null;
}

export {
  ORDER_STATUS_LABELS,
  TRACKING_STEPS,
  getTrackingStepIndex,
  formatOrderStatus,
} from "./statusLabels.js";

/** Per-step visual state for the stepper */
export function getStepVisualState(stepIndex, activeIndex, orderStatus) {
  if (orderStatus === "cancelled") return "cancelled";
  if (orderStatus === "completed") return "done";
  if (stepIndex < activeIndex) return "done";
  if (stepIndex === activeIndex) return "current";
  return "upcoming";
}
