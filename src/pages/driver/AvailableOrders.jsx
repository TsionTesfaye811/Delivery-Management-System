import { useNavigate } from "react-router-dom";
import { ClipboardList, MapPin, Package, RefreshCw, Sparkles, Trash2, User, UtensilsCrossed } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `ETB ${Math.round(n).toLocaleString("en-US")}`;
}

function formatWhen(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { timeStyle: "short", dateStyle: "medium" });
  } catch {
    return iso;
  }
}

function orderStatusLabel(s) {
  const map = {
    pending: "Pending",
    accepted: "Accepted",
    preparing: "Preparing",
    delivering: "Delivering",
    completed: "Completed",
    cancelled: "Cancelled",
  };
  return map[s] || s;
}

function deliveryStatusLabel(s) {
  if (!s) return null;
  const map = {
    assigned: "Assigned",
    picked_up: "Picked up",
    in_transit: "On the way",
    delivered: "Delivered",
  };
  return map[s] || s;
}

export default function AvailableOrders() {
  const [q, setQ] = useState("");
  const { token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ordersRaw, setOrdersRaw] = useState([]);
  const [hidingId, setHidingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    const data = await api.driverGetAvailableOrders(token);
    setOrdersRaw(Array.isArray(data.orders) ? data.orders : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    fetchOrders()
      .then(() => {
        if (!alive) return;
      })
      .catch((e) => {
        if (!alive) return;
        const msg = e?.message || "Failed to load orders";
        setError(
          /403|Driver access/i.test(msg)
            ? "Driver access required. Sign in with a driver account (Login as: Driver)."
            : msg
        );
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [fetchOrders]);

  useEffect(() => {
    const id = setInterval(() => {
      fetchOrders().catch(() => {});
    }, 20000);
    return () => clearInterval(id);
  }, [fetchOrders]);

  async function onRefresh() {
    setRefreshing(true);
    setError("");
    try {
      await fetchOrders();
    } catch (e) {
      setError(e?.message || "Failed to refresh");
    } finally {
      setRefreshing(false);
    }
  }

  const orders = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return ordersRaw;
    return ordersRaw.filter(
      (o) =>
        String(o.id).includes(query) ||
        String(o.pickup || "")
          .toLowerCase()
          .includes(query) ||
        String(o.dropoff || "")
          .toLowerCase()
          .includes(query) ||
        String(o.status || "")
          .toLowerCase()
          .includes(query) ||
        String(o.deliveryStatus || "")
          .toLowerCase()
          .includes(query) ||
        String(o.itemsSummary || "")
          .toLowerCase()
          .includes(query) ||
        String(o.customerName || "")
          .toLowerCase()
          .includes(query)
    );
  }, [q, ordersRaw]);

  return (
    <div className="space-y-8 w-full min-w-0">
      <section className="relative overflow-hidden rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
        <div className="absolute -top-28 -right-28 h-64 w-64 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="absolute -bottom-28 -left-28 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 px-4 py-2 text-xs font-extrabold text-brand-800 dark:text-brand-200 w-fit">
            <Sparkles className="h-4 w-4" />
            Driver • Assigned to you
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
                My active deliveries
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-2xl">
                New customer orders go to the <span className="font-extrabold text-gray-900 dark:text-white">admin</span>{" "}
                first. You only see orders an admin has assigned to you. Update progress from each card. Completed work
                appears under <span className="font-extrabold text-gray-900 dark:text-white">My deliveries</span>.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto lg:items-center">
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              <div className="w-full lg:w-[360px]">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by order id, customer, pickup, dropoff…"
                  className="w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm text-gray-600 dark:text-gray-300">
          Loading assigned orders...
        </section>
      ) : error ? (
        <section className="rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 sm:p-8 shadow-sm text-red-700 dark:text-red-200 font-semibold">
          {error}
        </section>
      ) : orders.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-10 sm:p-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
            <ClipboardList className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-xl font-extrabold text-gray-900 dark:text-white">No assigned orders yet</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            When an administrator assigns you a delivery, it will appear here. Until then, new orders stay in the admin
            panel only.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {orders.map((o) => (
            <article
              key={o.id}
              className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Order
                  </div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-gray-900 dark:text-white truncate">
                    #{o.id}
                  </div>
                  {o.customerName ? (
                    <div className="mt-2 flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
                      <User className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
                      <span className="truncate">{o.customerName}</span>
                    </div>
                  ) : null}
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">{formatWhen(o.createdAt)}</div>
                </div>
                <div className="text-right space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Total
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-gray-900 dark:text-white">{formatPrice(o.total)}</div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="inline-flex rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 px-3 py-1 text-xs font-extrabold">
                      Assigned to you
                    </span>
                    <span className="inline-flex rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-3 py-1 text-xs font-extrabold">
                      Order: {orderStatusLabel(o.status)}
                    </span>
                    {o.deliveryStatus ? (
                      <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 px-3 py-1 text-xs font-extrabold">
                        Delivery: {deliveryStatusLabel(o.deliveryStatus)}
                      </span>
                    ) : null}
                    <span className="inline-flex rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-bold text-gray-700 dark:text-gray-200">
                      {o.itemsCount} items
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 space-y-3">
                {o.itemsSummary ? (
                  <div className="flex items-start gap-3 pb-1 border-b border-gray-100 dark:border-gray-800/80">
                    <UtensilsCrossed className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Items
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                        {o.itemsSummary}
                      </div>
                    </div>
                  </div>
                ) : null}
                <div className="flex items-start gap-3">
                  <Package className="h-5 w-5 text-brand-600 dark:text-brand-400 mt-0.5" />
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Pickup
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white">{o.pickup}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Dropoff
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white truncate">{o.dropoff}</div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/driver/orders/${encodeURIComponent(o.id)}`)}
                  className="flex-1 inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors"
                >
                  Open delivery
                </button>
                <button
                  type="button"
                  title="Remove from my list"
                  disabled={hidingId === o.id}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        "Hide this order from your active list? It will stay assigned to you unless an admin changes it."
                      )
                    ) {
                      return;
                    }
                    setHidingId(o.id);
                    setError("");
                    try {
                      await api.driverHideOrderFromList(o.id, token);
                      await fetchOrders();
                    } catch (e) {
                      setError(e?.message || "Could not remove from list");
                    } finally {
                      setHidingId(null);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-extrabold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors disabled:opacity-50 sm:min-w-[120px]"
                >
                  <Trash2 className="h-4 w-4" />
                  Hide
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
