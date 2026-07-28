import { ChevronDown, ChevronRight, MapPin, Phone, RefreshCw, ShoppingBag, StickyNote } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const ORDER_STATUSES = ["pending", "accepted", "preparing", "delivering", "completed", "cancelled"];

function formatEtb(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

function formatWhen(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

const selectClass =
  "rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-bold text-gray-900 focus:border-brand-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

export default function AdminOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [detailCache, setDetailCache] = useState({});
  const [detailLoading, setDetailLoading] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [o, d] = await Promise.all([api.adminGetOrders(token), api.adminGetDrivers(token)]);
    setOrders(Array.isArray(o.orders) ? o.orders : []);
    setDrivers(Array.isArray(d.drivers) ? d.drivers : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load orders");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  async function loadDetail(orderId) {
    setDetailLoading(orderId);
    setError("");
    try {
      const data = await api.adminGetOrder(orderId, token);
      setDetailCache((prev) => ({
        ...prev,
        [orderId]: { order: data.order, items: data.items || [] },
      }));
    } catch (e) {
      setError(e?.message || "Failed to load order lines");
    } finally {
      setDetailLoading(null);
    }
  }

  function toggleExpand(orderId) {
    if (expandedId === orderId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(orderId);
    if (!detailCache[orderId]) {
      loadDetail(orderId);
    }
  }

  async function updateStatus(orderId, status) {
    setBusyOrderId(orderId);
    setError("");
    try {
      await api.adminUpdateOrderStatus(orderId, status, token);
      await load();
      if (detailCache[orderId]) {
        setDetailCache((prev) => ({
          ...prev,
          [orderId]: prev[orderId]
            ? { ...prev[orderId], order: { ...prev[orderId].order, status } }
            : prev[orderId],
        }));
      }
    } catch (e) {
      setError(e?.message || "Update failed");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function assignDriver(orderId, driverId) {
    if (!driverId) return;
    setBusyOrderId(orderId);
    setError("");
    try {
      await api.adminAssignDriver(orderId, Number(driverId), token);
      await load();
      if (expandedId === orderId) await loadDetail(orderId);
    } catch (e) {
      setError(e?.message || "Assign failed");
    } finally {
      setBusyOrderId(null);
    }
  }

  const sortedOrders = useMemo(() => {
    const list = Array.isArray(orders) ? [...orders] : [];
    list.sort((a, b) => {
      const aAwait = a.status === "pending" && (a.driverId == null || a.driverId === "");
      const bAwait = b.status === "pending" && (b.driverId == null || b.driverId === "");
      if (aAwait !== bAwait) return aAwait ? -1 : 1;
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return tb - ta;
    });
    return list;
  }, [orders]);

  return (
    <div className="w-full min-w-0 space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
            New orders arrive as <span className="font-bold text-gray-800 dark:text-slate-300">pending</span> and are
            only visible to drivers after you assign one here. Then the driver fulfills delivery from their app.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || refreshing}
          onClick={() => {
            setRefreshing(true);
            setError("");
            load()
              .catch((e) => setError(e?.message || "Refresh failed"))
              .finally(() => setRefreshing(false));
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-xl">
        {loading ? (
          <div className="p-10 text-center text-gray-500 dark:text-slate-400">Loading…</div>
        ) : (
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-bold uppercase tracking-wide text-gray-500 dark:border-slate-800 dark:text-slate-500">
                <th className="w-10 px-2 py-3" />
                <th className="px-3 py-3">#</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Total</th>
                <th className="px-3 py-3">Items</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Assign driver</th>
                <th className="px-3 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {sortedOrders.map((o) => (
                <Fragment key={o.id}>
                  <tr
                    className={
                      o.status === "pending" && (o.driverId == null || o.driverId === "")
                        ? "bg-amber-50 text-gray-800 dark:bg-amber-950/25 dark:text-slate-200"
                        : "text-gray-800 dark:text-slate-200"
                    }
                  >
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => toggleExpand(o.id)}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        aria-expanded={expandedId === o.id}
                        title="Details"
                      >
                        {expandedId === o.id ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-3 font-mono font-bold text-gray-900 dark:text-white">#{o.id}</td>
                    <td className="max-w-[200px] px-3 py-3">
                      <div className="truncate font-semibold text-gray-900 dark:text-white">
                        {o.customerAccountName || o.fullName}
                      </div>
                      <div className="truncate text-xs text-gray-500 dark:text-slate-500">{o.customerEmail}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums font-semibold text-emerald-700 dark:text-emerald-300/90">
                      {formatEtb(o.totalPrice)}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-gray-600 dark:text-slate-400">{o.itemsCount ?? 0}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1">
                        <select
                          value={o.status}
                          disabled={busyOrderId === o.id || o.status === "completed" || o.status === "cancelled"}
                          onChange={(e) => updateStatus(o.id, e.target.value)}
                          className={`max-w-[11rem] ${selectClass}`}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {o.status === "pending" && (o.driverId == null || o.driverId === "") ? (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400/90">
                            Awaiting driver
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-[10rem] flex-col gap-1">
                        <select
                          value={o.driverId || ""}
                          disabled={
                            busyOrderId === o.id || o.status === "completed" || o.status === "cancelled"
                          }
                          onChange={(e) => assignDriver(o.id, e.target.value)}
                          className={`font-semibold ${selectClass}`}
                        >
                          <option value="">Assign driver…</option>
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} (#{d.id})
                            </option>
                          ))}
                        </select>
                        {o.driverName ? (
                          <span className="text-[10px] text-gray-500 dark:text-slate-500">
                            {o.driverName}
                            {o.deliveryStatus ? ` · ${o.deliveryStatus}` : ""}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-500 dark:text-slate-500">
                      {formatWhen(o.createdAt)}
                    </td>
                  </tr>
                  {expandedId === o.id ? (
                    <tr className="bg-gray-50 dark:bg-slate-950/60">
                      <td colSpan={8} className="px-4 py-4 text-sm text-gray-700 dark:text-slate-300">
                        {detailLoading === o.id ? (
                          <p className="text-gray-500 dark:text-slate-500">Loading details…</p>
                        ) : detailCache[o.id] ? (
                          <div className="grid gap-4 lg:grid-cols-2">
                            <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
                              <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-slate-500">
                                Delivery &amp; contact
                              </div>
                              <p className="flex items-start gap-2 text-sm text-gray-800 dark:text-slate-200">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                                <span>{detailCache[o.id].order.address || o.address || "—"}</span>
                              </p>
                              <p className="flex items-start gap-2 text-sm text-gray-800 dark:text-slate-200">
                                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                                <span>{detailCache[o.id].order.phone || o.phone || "—"}</span>
                              </p>
                              <p className="flex items-start gap-2 text-sm text-gray-800 dark:text-slate-200">
                                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                <span>{detailCache[o.id].order.notes || o.notes || "—"}</span>
                              </p>
                            </div>
                            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
                              <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-slate-500">
                                Line items
                              </div>
                              <ul className="mt-3 space-y-2">
                                {(detailCache[o.id].items || []).length === 0 ? (
                                  <li className="text-gray-500 dark:text-slate-500">No line items.</li>
                                ) : (
                                  (detailCache[o.id].items || []).map((it) => (
                                    <li
                                      key={it.id}
                                      className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2 text-sm last:border-0 dark:border-slate-800/80"
                                    >
                                      <span className="min-w-0 font-semibold text-gray-900 dark:text-white">
                                        {it.quantity}× {it.productName}
                                      </span>
                                      <span className="shrink-0 tabular-nums text-gray-600 dark:text-slate-400">
                                        {it.unitPrice != null ? formatEtb(it.unitPrice) : "—"} ea
                                      </span>
                                    </li>
                                  ))
                                )}
                              </ul>
                            </div>
                          </div>
                        ) : (
                          <p className="text-gray-500 dark:text-slate-500">Open row again to load.</p>
                        )}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
        {!loading && orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-gray-500 dark:text-slate-500">
            <ShoppingBag className="h-10 w-10 opacity-40" />
            <p>No orders yet.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
