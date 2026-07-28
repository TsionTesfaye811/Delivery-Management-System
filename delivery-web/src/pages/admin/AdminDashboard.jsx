import {
  AlertTriangle,
  ArrowRight,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

function StatCard({ icon: Icon, label, value, hint, to, accent }) {
  const inner = (
    <div
      className={[
        "group relative overflow-hidden rounded-2xl border p-5 transition-all",
        to
          ? "border-gray-200 bg-white hover:border-brand-400/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-brand-500/40 dark:hover:shadow-lg dark:hover:shadow-brand-900/20"
          : "border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-900/60",
      ].join(" ")}
    >
      <div
        className={[
          "mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl",
          accent || "bg-brand-500/15 text-brand-700 dark:text-brand-300",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-3xl font-extrabold tabular-nums text-gray-900 dark:text-white">{value ?? "—"}</div>
      <div className="mt-1 text-sm font-bold text-gray-600 dark:text-slate-400">{label}</div>
      {hint ? <div className="mt-2 text-xs text-gray-500 dark:text-slate-500">{hint}</div> : null}
      {to ? (
        <div className="mt-4 flex items-center gap-1 text-xs font-bold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-brand-400">
          Open <ArrowRight className="h-3.5 w-3.5" />
        </div>
      ) : null}
    </div>
  );
  return to ? (
    <Link
      to={to}
      className="block min-w-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}

export default function AdminDashboard() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [issuesPreview, setIssuesPreview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [statsRes, issuesRes] = await Promise.all([
      api.adminGetStats(token),
      api.adminGetDeliveryIssues(token),
    ]);
    setStats(statsRes.stats || null);
    const all = Array.isArray(issuesRes.issues) ? issuesRes.issues : [];
    setIssuesPreview(all.filter((i) => i.status === "open").slice(0, 4));
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load dashboard");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  const s = stats || {};

  return (
    <div className="space-y-8 w-full min-w-0">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400/90">
          Overview
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
          Hi, {user?.name?.split?.(" ")?.[0] || "Admin"}
        </h1>
        <p className="max-w-xl text-sm text-gray-600 dark:text-slate-400">
          Monitor your delivery network, users, catalog, and live orders from one place.
        </p>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
          Loading dashboard…
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={Users}
              label="Customers"
              value={s.customers}
              to="/admin/users"
              accent="bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
            />
            <StatCard
              icon={TrendingUp}
              label="Drivers"
              value={s.drivers}
              hint="Create drivers under Users"
              to="/admin/users"
              accent="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
            />
            <StatCard
              icon={Package}
              label="Products"
              value={s.products}
              to="/admin/products"
              accent="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
            />
            <StatCard
              icon={ShoppingBag}
              label="Orders (all time)"
              value={s.orders}
              hint={
                s.orders_awaiting_assignment > 0
                  ? `${s.orders_active ?? 0} active · ${s.orders_awaiting_assignment} need driver`
                  : `${s.orders_active ?? 0} active`
              }
              to="/admin/orders"
              accent="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
            />
            <StatCard
              icon={AlertTriangle}
              label="Open driver reports"
              value={s.issues_open}
              to="/admin/issues"
              accent="bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
            />
            <StatCard
              icon={Users}
              label="Admin accounts"
              value={s.admins}
              to="/admin/users"
              accent="bg-gray-100 text-gray-700 dark:bg-slate-600/40 dark:text-slate-200"
            />
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-none">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">Quick actions</h2>
                <p className="text-sm text-gray-500 dark:text-slate-500">Jump to the tools you use most.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-brand-500"
              >
                <UserPlus className="h-4 w-4" />
                Add driver / admin
              </Link>
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Users className="h-4 w-4" />
                Manage users
              </Link>
              <Link
                to="/admin/places"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Store className="h-4 w-4" />
                Places
              </Link>
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Package className="h-4 w-4" />
                Edit menu
              </Link>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <ShoppingBag className="h-4 w-4" />
                Orders & drivers
              </Link>
              <Link
                to="/admin/issues"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-950/50"
              >
                <AlertTriangle className="h-4 w-4" />
                Driver reports
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/30 dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">Open driver reports</h2>
              <Link
                to="/admin/issues"
                className="text-sm font-bold text-brand-600 hover:text-brand-500 dark:text-brand-400 dark:hover:text-brand-300"
              >
                View all →
              </Link>
            </div>
            {issuesPreview.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500 dark:text-slate-500">
                No open reports. Drivers will appear here if they flag an issue.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {issuesPreview.map((i) => (
                  <li
                    key={i.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm dark:border-slate-800/80 dark:bg-slate-950/40"
                  >
                    <span className="font-mono font-bold text-gray-900 dark:text-white">#{i.order_id}</span>
                    <span className="text-gray-600 dark:text-slate-400">
                      {i.driver_name} ·{" "}
                      {i.message
                        ? String(i.message).length > 48
                          ? `${String(i.message).slice(0, 48)}…`
                          : i.message
                        : "No message"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
