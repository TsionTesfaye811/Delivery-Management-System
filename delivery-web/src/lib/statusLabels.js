/** Shared SpeedyDelivery status copy — keep in sync with mobile `constants/brand.ts`. */

export const BRAND_NAME = "SpeedyDelivery";

/** Customer-facing order status (also used on driver lists for consistency). */
export const ORDER_STATUS_LABELS = {
  pending: "Awaiting dispatch",
  accepted: "Driver assigned",
  preparing: "Preparing",
  delivering: "Out for delivery",
  completed: "Delivered",
  cancelled: "Cancelled",
};

export const DELIVERY_STATUS_LABELS = {
  assigned: "Assigned",
  picked_up: "Picked up",
  in_transit: "On the way",
  delivered: "Delivered",
};

/** Timeline steps shown on order tracking (order matters). */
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

export function formatOrderStatus(status) {
  const key = String(status || "");
  return ORDER_STATUS_LABELS[key] || key || "Unknown";
}

export function formatDeliveryStatus(status) {
  const key = String(status || "");
  return DELIVERY_STATUS_LABELS[key] || key || "—";
}

export function getTrackingStepIndex(status) {
  const s = String(status || "");
  if (s === "cancelled") return -1;
  if (s === "completed") return 3;
  if (s === "delivering") return 2;
  if (s === "accepted" || s === "preparing") return 1;
  return 0;
}
