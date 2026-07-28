import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { clearDirectCheckout } from "../lib/checkoutSession";
import { mediaUrl } from "../lib/mediaUrl";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

export default function CartPage() {
  const { cart, itemCount, removeItem, setQuantity, clear } = useCart();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    clearDirectCheckout();
  }, []);

  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent("/cart")}`} replace />;
  }

  const subtotal = cart.items.reduce(
    (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0),
    0
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
      </div>

      <section className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              Your Cart
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              For {user?.name || "your account"} • {itemCount} item(s)
            </p>
          </div>

          {cart.items.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white px-4 py-2 text-sm font-bold shadow-sm transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Clear cart
            </button>
          )}
        </div>

        {cart.items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/30 p-8 sm:p-10 text-center">
            <p className="text-gray-600 dark:text-gray-300 font-semibold">
              Your cart is empty. Add something from the menu.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-extrabold shadow-sm transition-colors"
            >
              Browse menu
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {cart.items.map((it) => (
                <div
                  key={it.productId}
                  className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5"
                >
                  <div className="flex gap-4">
                    <div className="h-20 w-24 sm:h-24 sm:w-32 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800 shrink-0">
                      {it.image_url ? (
                        <img
                          src={mediaUrl(it.image_url)}
                          alt={it.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-extrabold text-gray-900 dark:text-white truncate">
                            {it.name}
                          </div>
                          <div className="mt-1 text-sm font-semibold text-gray-600 dark:text-gray-400">
                            {formatPrice(it.price)} each
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(it.productId)}
                          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 px-3 py-2 text-sm font-bold text-gray-900 dark:text-white transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>

                      <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="inline-flex items-center rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setQuantity(it.productId, Math.max(1, Number(it.quantity) - 1))}
                            className="px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <div className="px-4 py-2 text-sm font-extrabold text-gray-900 dark:text-white">
                            {it.quantity}
                          </div>
                          <button
                            type="button"
                            onClick={() => setQuantity(it.productId, Number(it.quantity) + 1)}
                            className="px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="text-sm font-extrabold text-gray-900 dark:text-white">
                          Line total:{" "}
                          <span className="text-brand-700 dark:text-brand-200">
                            {formatPrice(Number(it.price) * Number(it.quantity))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-fit">
              <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Summary
              </div>
              <div className="mt-3 flex items-center justify-between text-sm font-bold text-gray-700 dark:text-gray-200">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm font-bold text-gray-700 dark:text-gray-200">
                <span>Delivery</span>
                <span className="text-emerald-700 dark:text-emerald-400">Free</span>
              </div>

              <div className="mt-4 border-t border-gray-200 dark:border-gray-800 pt-4 flex items-center justify-between">
                <span className="text-sm font-extrabold text-gray-900 dark:text-white">Total</span>
                <span className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <Link
                to="/checkout"
                state={{ checkoutMode: "cart" }}
                className="mt-5 w-full inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors"
              >
                Continue to checkout
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

