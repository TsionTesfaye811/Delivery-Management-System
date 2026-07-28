import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  Package,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { formatOrderStatus } from "../lib/ordersLocal";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `ETB ${Math.round(n).toLocaleString("en-US")}`;
}

function formatWhen(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default function OrderHistory() {
  const { isAuthenticated, user, token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!isAuthenticated) return;
    setLoading(true);
    setLoadError("");
    setActionError("");
    api
      .getOrders(token)
      .then((data) => {
        if (!alive) return;
        setOrders(data.orders || []);
      })
      .catch((e) => {
        if (!alive) return;
        setLoadError(e?.message || "Failed to load orders");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated, token]);

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 sm:p-10 shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Order history
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Log in to see your past orders and track deliveries.
          </p>
          <Link
            to={`/login?next=${encodeURIComponent("/orders")}`}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-extrabold shadow-sm transition-colors"
          >
            Continue to login
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to menu
          </Link>
          <h1 className="mt-4 text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
            Order history
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-xl">
            Every order you’ve placed while logged in as{" "}
            <span className="font-bold text-gray-800 dark:text-gray-200">{user?.name || "your account"}</span>. New
            orders stay with our team until a driver is assigned — then tracking updates as usual.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 px-4 py-2 text-xs font-extrabold text-brand-800 dark:text-brand-200">
          <Sparkles className="h-3.5 w-3.5" />
          Live status on the next screen
        </div>
      </div>

      {loading ? (
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm text-gray-600 dark:text-gray-300">
          Loading orders...
        </section>
      ) : loadError ? (
        <section className="rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 sm:p-8 shadow-sm text-red-700 dark:text-red-200 font-semibold">
          {loadError}
        </section>
      ) : orders.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-10 sm:p-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
            <ClipboardList className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-xl font-extrabold text-gray-900 dark:text-white">No orders yet</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            When you checkout, your orders will show up here. You can open any order to see delivery tracking.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-extrabold shadow-sm transition-colors"
          >
            Browse menu
          </Link>
        </section>
      ) : (
        <>
          {actionError ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-200"
            >
              {actionError}
            </div>
          ) : null}
          <ul className="space-y-4">
          {orders.map((order) => {
            const total = order?.total_price ?? order?.totals?.total ?? 0;
            const status = order?.status || "pending";
            const canCancel = status === "pending";
            const canRemove = status === "completed" || status === "cancelled";
            const isLocked = status === "accepted" || status === "preparing" || status === "delivering";
            const when = order?.created_at || order?.createdAt;
            const itemCountRaw = order?.items_count ?? order?.itemsCount;
            const itemCount = itemCountRaw != null && itemCountRaw !== "" ? Number(itemCountRaw) : NaN;
            const summary = order?.items_summary || order?.itemsSummary;
            return (
              <li key={order.id} className="flex flex-col sm:flex-row gap-3 sm:items-stretch">
                <Link
                  to={`/orders/${encodeURIComponent(order.id)}`}
                  className="group flex flex-1 flex-col sm:flex-row sm:items-center gap-4 rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm transition-all hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-md"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/20">
                    <Package className="h-7 w-7" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 gap-y-1">
                      <span className="font-mono text-sm font-extrabold text-gray-900 dark:text-white truncate">
                        {order.id}
                      </span>
                      <span className="inline-flex rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-0.5 text-xs font-bold text-gray-700 dark:text-gray-200">
                        {formatOrderStatus(status)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {formatWhen(when)}
                      {Number.isFinite(itemCount)
                        ? ` · ${itemCount} item${itemCount === 1 ? "" : "s"}`
                        : ""}
                    </p>
                    {summary ? (
                      <p className="mt-1 text-sm font-semibold text-gray-700 dark:text-gray-300 line-clamp-2">
                        {summary}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-8 border-t border-gray-100 dark:border-gray-800 pt-4 sm:pt-0 sm:border-0">
                    <div className="text-right">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Total
                      </div>
                      <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                        {formatPrice(total)}
                      </div>
                    </div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 group-hover:bg-brand-600 group-hover:text-white transition-colors">
                      <ChevronRight className="h-5 w-5" />
                    </span>
                  </div>
                </Link>
                {canCancel ? (
                  <button
                    type="button"
                    title="Cancel order"
                    disabled={cancellingId === order.id}
                    onClick={async (e) => {
                      e.preventDefault();
                      if (!window.confirm("Cancel this order? You can cancel only before admin accepts it.")) {
                        return;
                      }
                      setCancellingId(order.id);
                      setActionError("");
                      try {
                        const data = await api.cancelOrder(order.id, token);
                        const nextStatus = data?.order?.status || "cancelled";
                        setOrders((prev) =>
                          prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
                        );
                      } catch (err) {
                        setActionError(err?.message || "Could not cancel order");
                      } finally {
                        setCancellingId(null);
                      }
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-2 self-center rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm font-extrabold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/50 transition-colors disabled:opacity-50"
                  >
                    {cancellingId === order.id ? "Cancelling..." : "Cancel order"}
                  </button>
                ) : null}
                {canRemove ? (
                  <button
                    type="button"
                    title="Remove from list"
                    disabled={removingId === order.id}
                    onClick={async (e) => {
                      e.preventDefault();
                      if (!window.confirm("Remove this order from your history?")) {
                        return;
                      }
                      setRemovingId(order.id);
                      setActionError("");
                      try {
                        await api.deleteOrder(order.id, token);
                        setOrders((prev) => prev.filter((o) => o.id !== order.id));
                      } catch (err) {
                        setActionError(err?.message || "Could not remove order");
                      } finally {
                        setRemovingId(null);
                      }
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-2 self-center rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm font-extrabold text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="h-5 w-5" />
                    Remove
                  </button>
                ) : null}
                {isLocked ? (
                  <div className="inline-flex shrink-0 items-center justify-center self-center rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 px-4 py-3 text-xs font-bold text-gray-600 dark:text-gray-300">
                    Cannot cancel/remove while accepted or in delivery
                  </div>
                ) : null}
              </li>
            );
          })}
          </ul>
        </>
      )}
    </div>
  );
}
