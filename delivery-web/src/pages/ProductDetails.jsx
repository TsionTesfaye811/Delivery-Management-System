import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Flame,
  ImageOff,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { saveDirectCheckout } from "../lib/checkoutSession";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { mediaUrl } from "../lib/mediaUrl";
import { validateQuantity } from "../lib/validation";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

function Pill({ icon: Icon, label, tone = "neutral" }) {
  const tones = {
    neutral:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 border-gray-200/70 dark:border-gray-700",
    brand:
      "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200 border-brand-200/60 dark:border-brand-800/60",
    hot: "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-200 border-orange-200/60 dark:border-orange-800/60",
    good: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200 border-emerald-200/60 dark:border-emerald-800/60",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${tones[tone]}`}>
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {label}
    </span>
  );
}

/** Home lists a venue’s menu at `/?place=<slug>` */
function placeMenuHref(venueSlug) {
  if (!venueSlug) return "/";
  return `/?place=${encodeURIComponent(venueSlug)}`;
}

function resolveBackToMenu(product, navState) {
  const slug = product?.venue?.slug || navState?.fromPlace;
  return placeMenuHref(slug);
}

const ProductDetails = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [qtyError, setQtyError] = useState("");
  const [addedMsg, setAddedMsg] = useState("");
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  // clear success message when product changes
  useEffect(() => {
    setAddedMsg("");
    setQty(1);
  }, [id]);

  // Keep product detail at the top (home list scroll must not carry over).
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setProduct(null);
    api
      .getProduct(id)
      .then((data) => {
        if (!alive) return;
        setProduct(data.product || null);
      })
      .catch((err) => {
        if (!alive) return;
        setProduct(null);
        setError(err?.message || "Failed to load product");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        window.scrollTo(0, 0);
      });

    return () => {
      alive = false;
    };
  }, [id]);

  const backToMenuHref = useMemo(
    () => resolveBackToMenu(product, location.state),
    [product, location.state]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Link
          to={backToMenuHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 text-gray-600 dark:text-gray-300">
          Loading...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to={backToMenuHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
        <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 text-red-700 dark:text-red-200">
          {error}
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="space-y-4">
        <Link
          to={backToMenuHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
        <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 text-red-700 dark:text-red-200">
          Product not found.
        </div>
      </div>
    );
  }

  const isPopular = Array.isArray(product.tags) && product.tags.includes("popular");
  const isHot = Array.isArray(product.tags) && product.tags.includes("hot");

  return (
    <div className="space-y-6">
      <Link
        to={backToMenuHref}
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to menu
      </Link>

      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-8 shadow-sm">
        <div className="absolute -top-28 -right-28 h-64 w-64 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="absolute -bottom-28 -left-28 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />

        <div className="relative flex flex-col gap-6">
          {/* Image */}
          <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
            <div className="relative h-56 sm:h-72 w-full bg-gray-100 dark:bg-gray-800">
              <img
                src={mediaUrl(product.image_url)}
                alt={product.name}
                className="relative z-10 h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <div className="absolute inset-0 z-0 flex items-center justify-center bg-gray-100/70 dark:bg-gray-800/60">
                <div className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
                  <ImageOff className="h-4 w-4" />
                  Image unavailable
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/0" />
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between min-w-0">
                <div className="text-white min-w-0">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-white/80">
                    {product.category}
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl md:text-3xl font-extrabold break-words">
                    {product.name}
                  </div>
                </div>
                <div className="shrink-0 self-start sm:self-auto rounded-2xl bg-white/90 backdrop-blur text-gray-900 px-4 py-2.5 sm:px-5 sm:py-3 text-base sm:text-lg font-extrabold">
                  {formatPrice(product.price)}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <p className="mt-3 text-gray-600 dark:text-gray-400 max-w-2xl">
                {product.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Pill icon={UtensilsCrossed} label={product.category} tone="neutral" />
                {product.venue ? (
                  <Link to={`/?place=${encodeURIComponent(product.venue.slug)}`}>
                    <Pill icon={Building2} label={product.venue.name} tone="brand" />
                  </Link>
                ) : null}
                {isPopular ? <Pill icon={Star} label="Popular" tone="good" /> : null}
                {isHot ? <Pill icon={Flame} label="Hot" tone="hot" /> : null}
                <Pill icon={BadgeCheck} label="Made fresh" tone="brand" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 p-5">
              <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                About this item
              </div>
              <ul className="mt-3 space-y-2 text-sm text-gray-700 dark:text-gray-200">
                <li>
                  <span className="font-bold">Perfect for:</span> lunch, dinner, or a quick bite.
                </li>
                <li>
                  <span className="font-bold">Delivery:</span> fast dispatch in your area.
                </li>
                <li>
                  <span className="font-bold">Checkout:</span> add to cart or continue below.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-brand-200/70 bg-gradient-to-b from-white via-white to-brand-50/40 p-5 shadow-lg shadow-brand-500/10 dark:border-brand-800/60 dark:from-gray-900 dark:via-gray-900 dark:to-brand-950/25 dark:shadow-none">
              <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300">
                <ShoppingBag className="h-5 w-5 shrink-0" />
                <span className="text-xs font-extrabold uppercase tracking-wide">Order</span>
              </div>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Add to cart to order later via the cart page, or continue to checkout for this item only.
              </p>

              <div className="mt-5">
                <label htmlFor="qty-detail" className="text-xs font-bold text-gray-500 dark:text-gray-400">
                  Quantity
                </label>
                <input
                  id="qty-detail"
                  type="number"
                  min={1}
                  max={99}
                  value={qty}
                  onChange={(e) => {
                    const next = e.target.value;
                    const n = Math.max(1, Math.min(99, Number(next || 1)));
                    setQty(Number.isFinite(n) ? n : 1);
                    setQtyError(validateQuantity(n));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-center text-lg font-extrabold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                {qtyError ? (
                  <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">{qtyError}</p>
                ) : null}
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const qErr = validateQuantity(qty);
                    setQtyError(qErr);
                    if (qErr) return;
                    const ok = addItem(product, qty);
                    if (ok) setAddedMsg(`Added ${qty} × ${product.name} to cart.`);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-600 bg-white py-3.5 min-h-[48px] text-sm font-extrabold text-brand-700 shadow-sm transition-colors hover:bg-brand-50 dark:border-brand-500 dark:bg-gray-900 dark:text-brand-300 dark:hover:bg-brand-950/40 touch-manipulation"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const qErr = validateQuantity(qty);
                    setQtyError(qErr);
                    if (qErr) return;
                    saveDirectCheckout([
                      {
                        productId: String(product.id),
                        name: product.name,
                        price: Number(product.price),
                        image_url: product.image_url,
                        quantity: qty,
                      },
                    ]);
                    if (!isAuthenticated) {
                      navigate(`/login?next=${encodeURIComponent("/checkout")}`);
                      return;
                    }
                    navigate("/checkout", { state: { checkoutMode: "direct" } });
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 min-h-[48px] text-sm font-extrabold text-white shadow-md shadow-brand-600/25 transition-colors hover:bg-brand-500 dark:shadow-brand-500/20 touch-manipulation"
                >
                  Continue to checkout
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {addedMsg && (
                <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                  {addedMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProductDetails;

