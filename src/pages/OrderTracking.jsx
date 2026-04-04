import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Clock,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import {
  TRACKING_STEPS,
  formatOrderStatus,
  getStepVisualState,
  getTrackingStepIndex,
} from "../lib/ordersLocal";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `ETB ${Math.round(n).toLocaleString("en-US")}`;
}

function formatWhen(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default function OrderTracking() {
  const { orderId } = useParams();
  const { isAuthenticated, token } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    api
      .getOrder(orderId, token)
      .then((data) => {
        if (!alive) return;
        setOrder(data.order || null);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load order");
        setOrder(null);
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated, token, orderId]);

  // Poll status only (keeps it future-proof).
  useEffect(() => {
    if (!isAuthenticated) return;
    if (!orderId) return;
    const t = window.setInterval(() => {
      api
        .getOrderStatus(orderId, token)
        .then((data) => {
          const status = data?.order?.status;
          if (!status) return;
          setOrder((prev) => (prev ? { ...prev, status } : prev));
        })
        .catch(() => {});
    }, 8000);
    return () => window.clearInterval(t);
  }, [isAuthenticated, token, orderId]);

  const activeIndex = order ? getTrackingStepIndex(order.status) : -1;

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Order history
        </Link>
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 shadow-sm">
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">Track order</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Log in to view live order status.</p>
          <Link
            to={`/login?next=${encodeURIComponent(`/orders/${orderId || ""}`)}`}
            className="mt-6 inline-flex rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-extrabold shadow-sm transition-colors"
          >
            Continue to login
          </Link>
        </section>
      </div>
    );
  }

  if (!loading && error) {
    return (
      <div className="space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Order history
        </Link>
        <section className="rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 p-8 sm:p-10 shadow-sm text-red-900 dark:text-red-100">
          {error}
        </section>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Order history
        </Link>
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 shadow-sm text-gray-600 dark:text-gray-300">
          Loading tracking...
        </section>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Order history
        </Link>
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 sm:p-10 shadow-sm text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h1 className="mt-4 text-2xl font-extrabold text-gray-900 dark:text-white">Order not found</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            We couldn’t find this order on your account. Check the ID or open it from your history.
          </p>
          <Link
            to="/orders"
            className="mt-6 inline-flex rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-extrabold shadow-sm transition-colors"
          >
            View order history
          </Link>
        </section>
      </div>
    );
  }

  const cancelled = order.status === "cancelled";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 min-w-0">
        <div className="min-w-0">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            Order history
          </Link>
          <h1 className="mt-4 text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
            Track order
          </h1>
          <p className="mt-1 font-mono text-sm font-bold text-brand-600 dark:text-brand-400 break-all">
            {order.id}
          </p>
        </div>
        <div
          className={`inline-flex shrink-0 items-center gap-2 self-start rounded-2xl px-4 py-2 text-sm font-extrabold ${
            cancelled
              ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
              : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
          }`}
        >
          {cancelled ? <XCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
          {formatOrderStatus(order.status)}
        </div>
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400 -mt-4">
        Placed {formatWhen(order.created_at || order.createdAt)}
      </p>

      {!cancelled && order.status === "pending" ? (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-950 dark:text-amber-100">
          <span className="font-extrabold">Waiting for dispatch.</span> Your order is with our team — it does not go
          to a driver until an administrator assigns one. Refresh this page to see updates.
        </div>
      ) : null}

      {cancelled ? (
        <section className="rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 p-6 text-red-900 dark:text-red-100">
          <p className="font-extrabold">This order was cancelled.</p>
          <p className="mt-1 text-sm opacity-90">Contact support if you were charged in error.</p>
        </section>
      ) : (
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm overflow-hidden">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Delivery progress
          </h2>
          <div className="mt-8 relative">
            <div className="absolute left-[19px] top-3 bottom-3 w-0.5 bg-gray-200 dark:bg-gray-700 md:left-1/2 md:-translate-x-px md:w-1 md:bg-gray-200" />
            <ol className="relative space-y-10 md:space-y-0 md:grid md:grid-cols-4 md:gap-4 md:space-y-0">
              {TRACKING_STEPS.map((step, i) => {
                const visual = getStepVisualState(i, activeIndex, order.status);
                const done = visual === "done";
                const current = visual === "current";
                return (
                  <li key={step.key} className="flex gap-4 md:flex-col md:items-center md:text-center md:gap-3">
                    <div
                      className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                        done
                          ? "border-brand-600 bg-brand-600 text-white"
                          : current
                            ? "border-brand-600 bg-white dark:bg-gray-900 text-brand-600 ring-4 ring-brand-500/20"
                            : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-400"
                      }`}
                    >
                      {done ? (
                        <Check className="h-5 w-5" />
                      ) : current ? (
                        <Truck className="h-5 w-5" />
                      ) : (
                        <span className="text-xs font-extrabold">{i + 1}</span>
                      )}
                    </div>
                    <div className="pt-0.5 md:pt-0">
                      <div className="font-extrabold text-gray-900 dark:text-white">{step.title}</div>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Items
          </h2>
          <ul className="mt-4 space-y-4">
            {(order.items || []).map((it) => (
              <li
                key={`${it.product_id || it.productId}-${it.product_name || it.name}`}
                className="flex items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-4 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-gray-900 dark:text-white truncate">
                    {it.product_name || it.name}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {it.quantity} × {formatPrice(it.unit_price || it.price)}
                  </div>
                </div>
                <div className="font-extrabold text-gray-900 dark:text-white">
                  {formatPrice(Number(it.unit_price || it.price) * Number(it.quantity))}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between border-t border-gray-200 dark:border-gray-800 pt-4 text-lg font-extrabold text-gray-900 dark:text-white">
            <span>Total</span>
            <span>{formatPrice(order.total_price ?? order.totals?.total ?? 0)}</span>
          </div>
        </section>

        <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Delivery details
          </h2>
          <div className="flex gap-3 text-gray-800 dark:text-gray-200">
            <User className="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold uppercase text-gray-500 dark:text-gray-400">Name</div>
              <div className="font-semibold">{order.full_name || order.fullName}</div>
            </div>
          </div>
          <div className="flex gap-3 text-gray-800 dark:text-gray-200">
            <Phone className="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold uppercase text-gray-500 dark:text-gray-400">Phone</div>
              <div className="font-semibold">{order.phone}</div>
            </div>
          </div>
          <div className="flex gap-3 text-gray-800 dark:text-gray-200">
            <MapPin className="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold uppercase text-gray-500 dark:text-gray-400">Address</div>
              <div className="font-semibold leading-relaxed">{order.address}</div>
            </div>
          </div>
          {order.notes ? (
            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800/80 p-4 text-sm text-gray-700 dark:text-gray-300">
              <span className="font-bold">Note:</span> {order.notes}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
