import { Link, Outlet, useLocation } from "react-router-dom";
import { LogOut, Search, ShoppingBag, Truck, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { useProducts } from "../context/ProductsContext";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { ThemeToggle } from "../context/ThemeContext";
import SiteFooter from "../components/SiteFooter";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function NavLink({ to, label, match = "prefix" }) {
  const location = useLocation();
  const active =
    match === "exact"
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={cx(
        "text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors py-2 px-1 min-h-[44px] min-w-[44px] sm:min-w-0 inline-flex items-center justify-center sm:justify-start touch-manipulation",
        active
          ? "text-brand-600 dark:text-brand-400"
          : "text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400"
      )}
    >
      {label}
    </Link>
  );
}

function SearchField({ q, setQ, location, searchResults, onPick }) {
  const hasQuery = q.trim().length > 0;
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className="h-4 w-4 text-gray-400" />
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search foods..."
        autoComplete="off"
        className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm text-base sm:text-sm"
      />

      {hasQuery && location.pathname === "/" && (
        <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-30 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg overflow-hidden max-h-[min(70vh,24rem)] overflow-y-auto">
          {searchResults.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">No results.</div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {searchResults.map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.id}`}
                  state={p.venue?.slug ? { fromPlace: p.venue.slug } : undefined}
                  className="block px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  onClick={onPick}
                >
                  <div className="flex items-center justify-between gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {p.name}
                      </div>
                      {p.venue?.name && (
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                          {p.venue.name}
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 shrink-0">
                      {p.category}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const MainLayout = () => {
  const [q, setQ] = useState("");
  const location = useLocation();
  const { products } = useProducts();
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();

  const searchResults = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    return products
      .filter((p) => String(p.name || "").toLowerCase().includes(query))
      .slice(0, 6);
  }, [q, products]);

  const cartTo = isAuthenticated ? "/cart" : `/login?next=${encodeURIComponent("/cart")}`;

  const authCluster = (
    <>
      {!isAuthenticated ? (
        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3 sm:px-4 py-2.5 min-h-[44px] text-sm font-bold shadow-sm transition-colors touch-manipulation"
        >
          <UserRound className="h-4 w-4 shrink-0" />
          <span>Login</span>
        </Link>
      ) : null}

      <Link to={cartTo} className="relative touch-manipulation" aria-label={`Shopping cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}>
        <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 px-3 sm:px-4 py-2.5 min-h-[44px] text-sm font-bold text-gray-900 dark:text-white shadow-sm transition-colors">
          <ShoppingBag className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
          <span className="hidden min-[400px]:inline">Cart</span>
        </span>
        {itemCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 text-white text-[10px] font-extrabold px-1.5 shadow">
            {itemCount}
          </span>
        )}
      </Link>

      {isAuthenticated ? (
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white px-2 sm:px-4 py-2.5 min-h-[44px] max-w-[140px] sm:max-w-[220px] text-sm font-bold shadow-sm transition-colors touch-manipulation"
          title={user?.name ? `Logged in as ${user.name}` : "Logged in"}
        >
          <LogOut className="h-4 w-4 text-gray-600 dark:text-gray-300 shrink-0" />
          <span className="truncate hidden sm:inline">{user?.name ? user.name : "Logout"}</span>
        </button>
      ) : null}
    </>
  );

  return (
    <div className="flex min-h-[100dvh] flex-col bg-gray-50 dark:bg-gray-900 overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-gray-200/70 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur pt-safe">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 py-3 sm:py-4">
          {/* Mobile / small tablet */}
          <div className="lg:hidden space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <Link
                to="/"
                className="flex min-w-0 items-center gap-2 text-gray-900 dark:text-white touch-manipulation"
                aria-label="SpeedyDelivery home"
              >
                <Truck className="h-6 w-6 shrink-0 text-brand-600 dark:text-brand-500" />
                <span className="truncate font-extrabold tracking-tight text-base sm:text-lg">SpeedyDelivery</span>
              </Link>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <ThemeToggle />
                {authCluster}
              </div>
            </div>

            <SearchField
              q={q}
              setQ={setQ}
              location={location}
              searchResults={searchResults}
              onPick={() => setQ("")}
            />

            <nav
              className="flex items-center justify-around gap-2 border-t border-gray-200/80 dark:border-gray-800 pt-3 -mx-1"
              aria-label="Main"
            >
              <NavLink to="/" label="Menu" match="exact" />
              <NavLink to="/orders" label="Orders" />
            </nav>
          </div>

          {/* Desktop */}
          <div className="hidden lg:flex items-center justify-between gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 text-gray-900 dark:text-white touch-manipulation"
              aria-label="SpeedyDelivery home"
            >
              <Truck className="text-brand-600 dark:text-brand-500" />
              <span className="font-extrabold tracking-tight">SpeedyDelivery</span>
            </Link>

            <div className="relative flex-1 max-w-md min-w-0">
              <SearchField
                q={q}
                setQ={setQ}
                location={location}
                searchResults={searchResults}
                onPick={() => setQ("")}
              />
            </div>

            <nav className="flex items-center gap-5 xl:gap-6 shrink-0">
              <NavLink to="/" label="Menu" match="exact" />
              <NavLink to="/orders" label="Orders" />
              <div className="flex items-center gap-3 pl-2 border-l border-gray-200 dark:border-gray-700">
                <ThemeToggle />
                {authCluster}
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-3 py-6 sm:px-6 sm:py-8 pb-safe">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
};

export default MainLayout;
