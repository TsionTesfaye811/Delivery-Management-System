import { Link } from "react-router-dom";
import { ClipboardCheck, MapPin, Package, RefreshCw, Trash2, Truck, User, UtensilsCrossed } from "lucide-react";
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
  const map = {
    assigned: "Assigned",
    picked_up: "Picked up",
    in_transit: "On the way",
    delivered: "Delivered",
  };
  return map[s] || s;
}


export default function DriverHistory() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deliveries, setDeliveries] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [hidingId, setHidingId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    const data = await api.driverGetDeliveries(token);
    setDeliveries(Array.isArray(data.deliveries) ? data.deliveries : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load deliveries");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    setError("");
    try {
      await load();
    } catch (e) {
      setError(e?.message || "Failed to refresh");
    } finally {
      setRefreshing(false);
    }
  };

  const sorted = useMemo(() => {
    return [...deliveries].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [deliveries]);

  useEffect(() => {
    const t = setInterval(() => {
      load().catch(() => {});
    }, 25000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="space-y-8 w-full min-w-0">
      <section className="relative overflow-hidden rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
        <div className="absolute -top-28 -right-28 h-64 w-64 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="absolute -bottom-28 -left-28 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 px-4 py-2 text-xs font-extrabold text-brand-800 dark:text-brand-200 w-fit">
            <Truck className="h-4 w-4" />
            Driver • My deliveries
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
                My deliveries
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-2xl">
                <span className="font-extrabold text-gray-900 dark:text-white">Completed</span> and{" "}
                <span className="font-extrabold text-gray-900 dark:text-white">delivered</span> orders only—your history. Anything still active stays on{" "}
                <span className="font-extrabold text-gray-900 dark:text-white">Assigned orders</span>. Cancelled orders are not listed.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm text-gray-600 dark:text-gray-300">
          Loading your deliveries...
        </section>
      ) : error ? (
        <section className="rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 sm:p-8 shadow-sm text-red-700 dark:text-red-200 font-semibold">
          {error}
        </section>
      ) : sorted.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-10 sm:p-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
            <ClipboardCheck className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-xl font-extrabold text-gray-900 dark:text-white">No deliveries yet</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            When you complete a delivery, it will show up here. Active jobs stay on Assigned orders until then.
          </p>
          <Link
            to="/driver"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-3 text-sm font-extrabold shadow-sm transition-colors"
          >
            Go to available orders
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sorted.map((d) => (
            <article
              key={`${d.deliveryId}-${d.orderId}`}
              className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Order
                  </div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-gray-900 dark:text-white truncate">
                    #{d.orderId}
                  </div>
                  {d.customerName ? (
                    <div className="mt-2 flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
                      <User className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
                      <span className="truncate">{d.customerName}</span>
                    </div>
                  ) : null}
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Updated {formatWhen(d.updatedAt)}
                  </div>
                  <div
                    className={[
                      "mt-2 inline-flex rounded-full px-3 py-1 text-xs font-extrabold",
                      d.orderStatus === "completed"
                        ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200"
                        : "bg-brand-100 dark:bg-brand-950/40 text-brand-800 dark:text-brand-200",
                    ].join(" ")}
                  >
                    {d.orderStatus === "completed" ? "Done" : "In progress"}
                  </div>
                </div>
                <div className="text-right space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Total
                  </div>
                  <div className="text-xl font-extrabold text-gray-900 dark:text-white">{formatPrice(d.totalPrice)}</div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="inline-flex rounded-full bg-violet-100 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 px-3 py-1 text-xs font-extrabold">
                      Order: {orderStatusLabel(d.orderStatus)}
                    </span>
                    <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 px-3 py-1 text-xs font-extrabold">
                      Delivery: {deliveryStatusLabel(d.deliveryStatus)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 space-y-3">
                {d.itemsSummary ? (
                  <div className="flex items-start gap-3 pb-3 border-b border-gray-100 dark:border-gray-800/80">
                    <UtensilsCrossed className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Items
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                        {d.itemsSummary}
                      </div>
                      {d.itemsCount ? (
                        <div className="mt-1 text-xs font-bold text-gray-500 dark:text-gray-400">
                          {d.itemsCount} unit{d.itemsCount === 1 ? "" : "s"} total
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Dropoff
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white break-words">{d.address}</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Package className="h-4 w-4" />
                  Placed {formatWhen(d.createdAt)}
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <Link
                  to={`/driver/orders/${encodeURIComponent(d.orderId)}`}
                  className={[
                    "flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-extrabold shadow-sm transition-colors",
                    d.orderStatus === "completed"
                      ? "border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white"
                      : "bg-brand-600 hover:bg-brand-700 text-white",
                  ].join(" ")}
                >
                  {d.orderStatus === "completed" ? "View details" : "Continue delivery"}
                </Link>
                <button
                  type="button"
                  title="Remove from my list"
                  disabled={hidingId === d.orderId}
                  onClick={async () => {
                    if (!window.confirm("Remove this delivery from your list?")) return;
                    setHidingId(d.orderId);
                    setError("");
                    try {
                      await api.driverHideOrderFromList(d.orderId, token);
                      await load();
                    } catch (e) {
                      setError(e?.message || "Could not remove from list");
                    } finally {
                      setHidingId(null);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-extrabold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors disabled:opacity-50 sm:min-w-[120px]"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
