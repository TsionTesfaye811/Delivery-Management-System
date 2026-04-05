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

/** Labels align with backend ENUM — pending = admin queue; accepted+ = driver may be involved */
export const ORDER_STATUS_LABELS = {
  pending: "Awaiting dispatch",
  accepted: "Driver assigned",
  preparing: "Preparing",
  delivering: "Out for delivery",
  completed: "Delivered",
  cancelled: "Cancelled",
};

/** Timeline steps (order matters). Maps to status progression. */
export const TRACKING_STEPS = [
  {
    key: "pending",
    title: "Order received",
    description: "Our team has your order; a driver will be assigned next",
  },
  {
    key: "accepted",
    title: "Driver assigned",
    description: "A driver is on your order — kitchen prep or pickup continues",
  },
  {
    key: "delivering",
    title: "On the way",
    description: "Driver is heading to your address",
  },
  {
    key: "completed",
    title: "Delivered",
    description: "Handed off — enjoy your meal",
  },
];

/** Active / furthest timeline step (0–3). Used with TRACKING_STEPS. */
export function getTrackingStepIndex(status) {
  const s = String(status || "");
  if (s === "cancelled") return -1;
  if (s === "completed") return 3;
  if (s === "delivering") return 2;
  if (s === "accepted" || s === "preparing") return 1;
  return 0;
}

/** Per-step visual state for the stepper */
export function getStepVisualState(stepIndex, activeIndex, orderStatus) {
  if (orderStatus === "cancelled") return "cancelled";
  if (orderStatus === "completed") return "done";
  if (stepIndex < activeIndex) return "done";
  if (stepIndex === activeIndex) return "current";
  return "upcoming";
}

export function formatOrderStatus(status) {
  return ORDER_STATUS_LABELS[status] || status || "Unknown";
}
