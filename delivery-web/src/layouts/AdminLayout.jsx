import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Shield,
  ShoppingBag,
  Store,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";

function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

const nav = [
  { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/places", label: "Places", icon: Store },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/issues", label: "Driver reports", icon: AlertTriangle },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-[100dvh] bg-gray-50 text-gray-900 dark:bg-slate-950 dark:text-slate-100 overflow-x-hidden">
      {/* Mobile overlay */}
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cx(
          "fixed left-0 top-0 z-50 flex h-full w-[min(100vw-3rem,280px)] flex-col border-r border-gray-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xl transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 dark:border-slate-800 px-4 py-4">
          <Link
            to="/admin"
            className="flex items-center gap-2 min-w-0"
            onClick={() => setOpen(false)}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-900/40">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold tracking-tight text-gray-900 dark:text-white truncate">Admin</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-500">
                SpeedyDelivery
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden rounded-xl p-2 text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white"
            onClick={() => setOpen(false)}
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cx(
                    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition-colors min-h-[48px]",
                    isActive
                      ? "bg-brand-600/15 text-brand-700 dark:bg-brand-600/20 dark:text-brand-300 ring-1 ring-brand-500/40"
                      : "text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800/80 hover:text-gray-900 dark:hover:text-white"
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0 opacity-90" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-gray-200 dark:border-slate-800 p-3 space-y-2">
          <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 px-3 py-2 text-xs">
            <div className="font-bold text-gray-800 dark:text-slate-200 truncate">{user?.name || "Admin"}</div>
            <div className="text-gray-500 dark:text-slate-500 truncate">{user?.email}</div>
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">Theme</span>
            <ThemeToggle />
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <Truck className="h-4 w-4" />
            Customer site
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      <div className="lg:pl-[280px]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 px-3 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-white"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
            Menu
          </button>
          <span className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-slate-500 truncate max-w-[40%]">
            {nav.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label ||
              "Admin"}
          </span>
          <ThemeToggle />
        </header>

        <main className="px-3 py-6 sm:px-6 sm:py-8 pb-safe max-w-7xl mx-auto w-full min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
