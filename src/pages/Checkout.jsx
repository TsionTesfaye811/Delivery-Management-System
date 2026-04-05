import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { clearDirectCheckout, resolveCheckoutLineItems } from "../lib/checkoutSession";
import { api } from "../lib/api";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, token } = useAuth();
  const { cart, clear } = useCart();

  const [fullName, setFullName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  /** Cart checkout vs buy-now (direct) — direct items never include cart contents */
  const { mode: checkoutMode, items: lineItems } = useMemo(
    () => resolveCheckoutLineItems(cart.items, location.state),
    [cart.items, location.state]
  );

  useEffect(() => {
    if (location.state?.checkoutMode === "cart") {
      clearDirectCheckout();
    }
  }, [location.state]);

  const subtotal = useMemo(
    () =>
      lineItems.reduce(
        (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0),
        0
      ),
    [lineItems]
  );

  const checkoutItemCount = useMemo(
    () => lineItems.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
    [lineItems]
  );

  if (lineItems.length === 0) {
    const emptyTitle =
      checkoutMode === "direct" ? "Nothing to checkout" : "Your cart is empty";
    const emptyHint =
      checkoutMode === "direct"
        ? "Open a product and use Continue to checkout again, or add items to your cart."
        : "Add items to your cart, then use Continue to checkout from the cart page.";
    return (
      <div className="space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>

        <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            {emptyTitle}
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">{emptyHint}</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-bold shadow-sm transition-colors"
          >
            Browse menu
          </Link>
        </div>
      </div>
    );
  }

  // Require login for placing orders
  if (!isAuthenticated) {
    const next = location.pathname;
    const backTo = checkoutMode === "direct" ? "/" : "/cart";
    const backLabel = checkoutMode === "direct" ? "Back to menu" : "Back to cart";
    return (
      <div className="space-y-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>

        <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Login required
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Please login to place your order.
          </p>
          <Link
            to={`/login?next=${encodeURIComponent(next)}`}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-bold shadow-sm transition-colors"
          >
            Continue to login
          </Link>
        </div>
      </div>
    );
  }

  async function placeOrder() {
    if (placing) return;
    setError("");
    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      setError("Please fill full name, phone, and address.");
      return;
    }

    setPlacing(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        checkoutSource: checkoutMode,
        items: lineItems.map((it) => ({
          productId: it.productId,
          quantity: it.quantity,
        })),
      };

      const data = await api.createOrder(payload, token);
      const orderId = data?.order?.id;
      if (!orderId) throw new Error("Order created but missing id");

      clearDirectCheckout();
      if (checkoutMode === "cart") {
        clear();
      }
      navigate(`/order-confirmation/${encodeURIComponent(orderId)}`, {
        replace: true,
      });
    } catch (e) {
      setError(e?.message || "Failed to place order.");
    } finally {
      setPlacing(false);
    }
  }

  const backHref = checkoutMode === "direct" ? "/" : "/cart";
  const backLabel = checkoutMode === "direct" ? "Back to menu" : "Back to cart";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={backHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
      </div>

      <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 min-w-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
              Checkout
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {checkoutMode === "direct"
                ? "You’re checking out this selection only (not your saved cart)."
                : "Confirm your delivery details and place the order from your cart."}
            </p>

            {error && (
              <div className="mt-5 rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-4 text-red-700 dark:text-red-200 text-sm font-semibold">
                {error}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-200">
                  Full name
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-200">
                  Phone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="09..."
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-200">
                  Delivery address
                </label>
                <div className="mt-2 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MapPin className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-9 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    placeholder="City, area, street, house number..."
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-200">
                  Notes (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-2 w-full min-h-24 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Gate code, call on arrival, no onions..."
                />
              </div>
            </div>
          </div>

          <div className="w-full min-w-0 lg:w-[420px] lg:max-w-[420px] rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-fit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Order summary
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                Secure checkout
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {lineItems.slice(0, 8).map((it) => (
                <div key={`${it.productId}-${it.name}`} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-gray-900 dark:text-white truncate">
                      {it.name}
                    </div>
                    <div className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                      {it.quantity} × {formatPrice(it.price)}
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-gray-900 dark:text-white">
                    {formatPrice(Number(it.price) * Number(it.quantity))}
                  </div>
                </div>
              ))}
              {lineItems.length > 8 && (
                <div className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                  +{lineItems.length - 8} more item(s)
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-gray-200 dark:border-gray-800 pt-4 space-y-2">
              <div className="flex items-center justify-between text-sm font-bold text-gray-700 dark:text-gray-200">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-bold text-gray-700 dark:text-gray-200">
                <span>Delivery</span>
                <span className="text-gray-500 dark:text-gray-400">Calculated later</span>
              </div>
              <div className="flex items-center justify-between text-sm font-extrabold text-gray-900 dark:text-white pt-2">
                <span>Total</span>
                <span className="text-lg">{formatPrice(subtotal)}</span>
              </div>
            </div>

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Your order is sent to our team first. A driver is only assigned after we confirm it — you will not be
              matched to a driver until then.
            </p>
            <button
              type="button"
              onClick={placeOrder}
              disabled={placing}
              className="mt-4 w-full rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {placing ? "Placing order..." : "Place order"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

