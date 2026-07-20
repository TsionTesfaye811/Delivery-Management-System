import { Link, Outlet, useLocation } from "react-router-dom";
import { ClipboardList, LogOut, Truck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function NavLink({ to, label, shortLabel }) {
  const location = useLocation();
  const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={cx(
        "text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors py-2 px-1 min-h-[44px] inline-flex items-center touch-manipulation",
        active
          ? "text-brand-600 dark:text-brand-400"
          : "text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400"
      )}
    >
      <span className="sm:hidden">{shortLabel || label}</span>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}

export default function DriverLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-[100dvh] bg-gray-50 dark:bg-gray-900 overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-gray-200/70 dark:border-gray-800 bg-white/90 dark:bg-gray-900/85 backdrop-blur pt-safe">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 py-3 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0">
            <Link
              to="/driver"
              className="flex items-start sm:items-center gap-2 text-gray-900 dark:text-white min-w-0 touch-manipulation"
            >
              <Truck className="h-6 w-6 shrink-0 text-brand-600 dark:text-brand-500 mt-0.5 sm:mt-0" />
              <div className="leading-tight min-w-0">
                <div className="font-extrabold tracking-tight truncate text-base sm:text-lg">SpeedyDelivery</div>
                <div className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
                  Driver portal
                </div>
              </div>
            </Link>

            <nav
              className="flex items-center justify-between sm:justify-end gap-2 sm:gap-6 w-full sm:w-auto border-t border-gray-200/80 dark:border-gray-800 pt-3 sm:pt-0 sm:border-0"
              aria-label="Driver"
            >
              <NavLink to="/driver" label="Assigned orders" shortLabel="Assigned" />
              <NavLink to="/driver/history" label="My deliveries" shortLabel="Deliveries" />
            </nav>

            <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto border-t border-gray-200/80 dark:border-gray-800 pt-3 sm:pt-0 sm:border-0 sm:min-w-0">
              <div className="hidden md:flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-bold text-gray-900 dark:text-white min-w-0 max-w-[200px]">
                <ClipboardList className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0" />
                <span className="truncate">{user?.name ? user.name : "Driver"}</span>
              </div>
              <ThemeToggle />
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-900 dark:text-white px-4 py-2.5 min-h-[44px] text-sm font-bold shadow-sm transition-colors touch-manipulation ml-auto sm:ml-0"
                title="Logout"
              >
                <LogOut className="h-4 w-4 text-gray-600 dark:text-gray-300 shrink-0" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8 pb-safe w-full min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
