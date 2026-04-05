import {
  AlertTriangle,
  ArrowRight,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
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
          ? "border-slate-800 bg-slate-900/80 hover:border-brand-500/40 hover:shadow-lg hover:shadow-brand-900/20"
          : "border-slate-800 bg-slate-900/60",
      ].join(" ")}
    >
      <div
        className={[
          "mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl",
          accent || "bg-brand-500/15 text-brand-300",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-3xl font-extrabold tabular-nums text-white">{value ?? "—"}</div>
      <div className="mt-1 text-sm font-bold text-slate-400">{label}</div>
      {hint ? <div className="mt-2 text-xs text-slate-500">{hint}</div> : null}
      {to ? (
        <div className="mt-4 flex items-center gap-1 text-xs font-bold text-brand-400 opacity-0 transition-opacity group-hover:opacity-100">
          Open <ArrowRight className="h-3.5 w-3.5" />
        </div>
      ) : null}
    </div>
  );
  return to ? (
    <Link to={to} className="block min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-2xl">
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
        <p className="text-xs font-bold uppercase tracking-wider text-brand-400/90">Overview</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Hi, {user?.name?.split?.(" ")?.[0] || "Admin"}
        </h1>
        <p className="max-w-xl text-sm text-slate-400">
          Monitor your delivery network, users, catalog, and live orders from one place.
        </p>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-slate-400">Loading dashboard…</div>
      ) : error ? (
        <div className="rounded-2xl border border-red-900/50 bg-red-950/30 p-6 text-red-200">{error}</div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={Users}
              label="Customers"
              value={s.customers}
              to="/admin/users"
              accent="bg-sky-500/15 text-sky-300"
            />
            <StatCard
              icon={TrendingUp}
              label="Drivers"
              value={s.drivers}
              hint="Assign from Orders"
              to="/admin/users"
              accent="bg-violet-500/15 text-violet-300"
            />
            <StatCard
              icon={Package}
              label="Products"
              value={s.products}
              to="/admin/products"
              accent="bg-emerald-500/15 text-emerald-300"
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
              accent="bg-amber-500/15 text-amber-300"
            />
            <StatCard
              icon={AlertTriangle}
              label="Open driver reports"
              value={s.issues_open}
              to="/admin/issues"
              accent="bg-red-500/15 text-red-300"
            />
            <StatCard
              icon={Users}
              label="Admin accounts"
              value={s.admins}
              accent="bg-slate-600/40 text-slate-200"
            />
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-white">Quick actions</h2>
                <p className="text-sm text-slate-500">Jump to the tools you use most.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-brand-500"
              >
                <Users className="h-4 w-4" />
                Manage users
              </Link>
              <Link
                to="/admin/places"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                <Store className="h-4 w-4" />
                Places
              </Link>
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                <Package className="h-4 w-4" />
                Edit menu
              </Link>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                <ShoppingBag className="h-4 w-4" />
                Orders & drivers
              </Link>
              <Link
                to="/admin/issues"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-900/50 bg-amber-950/30 px-4 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-950/50"
              >
                <AlertTriangle className="h-4 w-4" />
                Driver reports
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-white">Open driver reports</h2>
              <Link to="/admin/issues" className="text-sm font-bold text-brand-400 hover:text-brand-300">
                View all →
              </Link>
            </div>
            {issuesPreview.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No open reports. Drivers will appear here if they flag an issue.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {issuesPreview.map((i) => (
                  <li
                    key={i.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 px-4 py-3 text-sm"
                  >
                    <span className="font-mono font-bold text-white">#{i.order_id}</span>
                    <span className="text-slate-400">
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
