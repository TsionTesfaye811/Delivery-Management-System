import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

function formatWhen(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export default function AdminIssues() {
  const { token } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    const data = await api.adminGetDeliveryIssues(token);
    setIssues(Array.isArray(data.issues) ? data.issues : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load issues");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  const openCount = issues.filter((i) => i.status === "open").length;

  return (
    <div className="space-y-6 w-full min-w-0">
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
          Driver reports
        </h1>
        <p className="max-w-2xl text-sm text-gray-600 dark:text-slate-400">
          When drivers report delivery problems, entries appear here. Customers are not notified automatically.{" "}
          <span className="font-bold text-amber-700 dark:text-amber-300/90">Open: {openCount}</span>
        </p>
      </header>

      {loading ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-8 text-gray-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
          Loading…
        </section>
      ) : error ? (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-6 font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </section>
      ) : issues.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center text-gray-500 dark:border-slate-700 dark:bg-slate-900/30 dark:text-slate-500">
          No driver reports yet.
        </section>
      ) : (
        <ul className="space-y-4">
          {issues.map((i) => (
            <li
              key={i.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-lg dark:shadow-black/20"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-500/15">
                    <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 gap-y-1">
                      <span className="font-mono text-sm font-extrabold text-gray-900 dark:text-white">
                        Order #{i.order_id}
                      </span>
                      <span
                        className={[
                          "inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                          i.status === "open"
                            ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/30"
                            : "bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-200",
                        ].join(" ")}
                      >
                        {i.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-500">
                      {formatWhen(i.created_at)} · Driver:{" "}
                      <span className="font-semibold text-gray-800 dark:text-slate-300">{i.driver_name}</span> (
                      {i.driver_email})
                    </p>
                    <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
                      Customer:{" "}
                      <span className="font-bold text-gray-900 dark:text-slate-200">{i.customer_name || "—"}</span> ·
                      Order status:{" "}
                      <span className="font-mono font-bold text-brand-700 dark:text-brand-300">{i.order_status}</span>
                    </p>
                    {i.message ? (
                      <p className="mt-3 whitespace-pre-wrap border-l-2 border-amber-500/60 pl-3 text-sm font-semibold text-gray-800 dark:text-slate-100">
                        {i.message}
                      </p>
                    ) : (
                      <p className="mt-3 text-sm italic text-gray-500 dark:text-slate-500">No extra details.</p>
                    )}
                    <Link
                      to={`/admin/orders`}
                      className="mt-2 inline-block text-xs font-bold text-brand-600 hover:text-brand-500 dark:text-brand-400 dark:hover:text-brand-300"
                    >
                      Manage in Orders →
                    </Link>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  {i.status === "open" ? (
                    <button
                      type="button"
                      disabled={updatingId === i.id}
                      onClick={async () => {
                        setUpdatingId(i.id);
                        setError("");
                        try {
                          await api.adminUpdateIssueStatus(i.id, "resolved", token);
                          await load();
                        } catch (e) {
                          setError(e?.message || "Update failed");
                        } finally {
                          setUpdatingId(null);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {updatingId === i.id ? "Saving…" : "Mark resolved"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingId === i.id}
                      onClick={async () => {
                        setUpdatingId(i.id);
                        setError("");
                        try {
                          await api.adminUpdateIssueStatus(i.id, "open", token);
                          await load();
                        } catch (e) {
                          setError(e?.message || "Update failed");
                        } finally {
                          setUpdatingId(null);
                        }
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-extrabold text-gray-800 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
