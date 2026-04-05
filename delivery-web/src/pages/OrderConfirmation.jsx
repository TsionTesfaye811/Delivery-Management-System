import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Home, ReceiptText, Route } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

export default function OrderConfirmation() {
  const { id } = useParams();
  const { token } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .getOrder(id, token)
      .then((data) => {
        if (!alive) return;
        setOrder(data.order || null);
      })
      .catch(() => {
        if (!alive) return;
        setOrder(null);
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, token]);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-10 shadow-sm">
        <div className="absolute -top-32 -right-32 h-72 w-72 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="flex items-start gap-3 min-w-0">
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
                  Order placed
                </h1>
                <p className="mt-1 text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                  We received your order — it goes to our team first. When a driver is assigned, your status will
                  update to <span className="font-bold text-gray-900 dark:text-white">driver assigned</span> and you
                  can track it live. Current status:{" "}
                  <span className="font-bold text-gray-900 dark:text-white">awaiting dispatch</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:justify-end w-full sm:w-auto">
              <Link
                to={`/orders/${encodeURIComponent(id)}`}
                className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white px-4 py-2.5 min-h-[44px] text-sm font-bold shadow-sm transition-colors touch-manipulation"
              >
                <Route className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                Track order
              </Link>
              <Link
                to="/"
                className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2.5 min-h-[44px] text-sm font-bold shadow-sm transition-colors touch-manipulation"
              >
                <Home className="h-4 w-4" />
                Back to menu
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
              <ReceiptText className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Order ID: <span className="text-gray-700 dark:text-gray-200">{id}</span>
            </div>

            {loading ? (
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                Loading order details...
              </p>
            ) : !order ? (
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                Order details are not available.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 p-4">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Items
                  </div>
                  <div className="mt-3 space-y-3">
                    {(order.items || []).map((it) => (
                      <div key={`${it.product_id || it.productId}-${it.product_name || it.name}`} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-gray-900 dark:text-white truncate">
                            {it.product_name || it.name}
                          </div>
                          <div className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                            {it.quantity} × {formatPrice(it.unit_price || it.price)}
                          </div>
                        </div>
                        <div className="text-sm font-extrabold text-gray-900 dark:text-white">
                          {formatPrice(Number(it.unit_price || it.price) * Number(it.quantity))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-4">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Delivery
                  </div>
                  <div className="mt-3 space-y-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                    <div>
                      <span className="font-bold">Name:</span> {order.full_name || order.fullName}
                    </div>
                    <div>
                      <span className="font-bold">Phone:</span> {order.phone}
                    </div>
                    <div>
                      <span className="font-bold">Address:</span> {order.address}
                    </div>
                    <div className="pt-2 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                      <span className="font-extrabold">Total</span>
                      <span className="font-extrabold text-gray-900 dark:text-white">
                        {formatPrice(order.total_price ?? order?.totals?.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

