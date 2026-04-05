import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2, Circle, Clock, Truck, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const STATUS_OPTIONS = [
  { key: "accepted", label: "Accepted", icon: CheckCircle2, tone: "brand" },
  { key: "preparing", label: "Preparing", icon: Clock, tone: "neutral" },
  { key: "delivering", label: "Delivering", icon: Truck, tone: "good" },
  { key: "completed", label: "Completed", icon: CheckCircle2, tone: "good" },
];

function Pill({ tone = "neutral", children }) {
  const tones = {
    neutral:
      "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white",
    brand: "border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 text-brand-800 dark:text-brand-200",
    good: "border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200",
    danger: "border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200",
  };
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Derive UI step from order row + delivery row */
function deriveUiStatus(order, delivery) {
  const os = order?.status;
  const ds = delivery?.status;
  if (os === "cancelled") return "cancelled";
  if (os === "completed" || ds === "delivered") return "completed";
  if (os === "preparing") return "preparing";
  if (os === "delivering" || ds === "picked_up" || ds === "in_transit") return "delivering";
  return "accepted";
}

export default function UpdateStatus() {
  const { id } = useParams();
  const { token } = useAuth();
  const [status, setStatus] = useState("accepted");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [issueNote, setIssueNote] = useState("");
  const [issueSending, setIssueSending] = useState(false);
  const [issueMsg, setIssueMsg] = useState("");
  const [issueErr, setIssueErr] = useState("");

  async function load() {
    const data = await api.driverGetOrder(id, token);
    setOrder(data.order || null);
    const next = deriveUiStatus(data.order, data.delivery);
    setStatus(next);
    return data;
  }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load order");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, token]);

  const statusLabel = useMemo(() => {
    if (status === "pending") return "Pending";
    if (status === "cancelled") return "Cancelled";
    return STATUS_OPTIONS.find((s) => s.key === status)?.label || status;
  }, [status]);

  const readOnly = status === "cancelled" || order?.status === "cancelled";
  const canReportIssue =
    !readOnly && order?.status !== "completed" && order?.status !== "cancelled";

  return (
    <div className="space-y-6 w-full min-w-0">
      <Link
        to="/driver"
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>

      {loading ? (
        <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-8 shadow-sm text-gray-600 dark:text-gray-300">
          Loading delivery...
        </section>
      ) : error ? (
        <section className="rounded-2xl sm:rounded-3xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 p-5 sm:p-8 shadow-sm text-red-900 dark:text-red-100 font-semibold">
          {error}
        </section>
      ) : (
        <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-8 shadow-sm">
          {readOnly ? (
            <div className="mb-6 rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 p-4 flex gap-3">
              <XCircle className="h-6 w-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-red-900 dark:text-red-100">This order was cancelled.</p>
                <p className="mt-1 text-sm text-red-800/90 dark:text-red-200/90">
                  You cannot update delivery status. Return to available orders when you are ready.
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
                Update delivery status
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Order <span className="font-mono font-extrabold text-gray-900 dark:text-white">#{id}</span>
                {order?.full_name ? (
                  <>
                    {" "}
                    · Customer:{" "}
                    <span className="font-extrabold text-gray-900 dark:text-white">{order.full_name}</span>
                  </>
                ) : null}{" "}
                · Current:{" "}
                <span className="font-extrabold text-brand-600 dark:text-brand-400">{statusLabel}</span>
                {order?.status ? (
                  <span className="text-gray-500 dark:text-gray-500">
                    {" "}
                    (order: <span className="font-mono font-bold">{order.status}</span>)
                  </span>
                ) : null}
              </p>

              {!readOnly ? (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STATUS_OPTIONS.map((s) => {
                    const Icon = s.icon;
                    const selected = status === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setStatus(s.key)}
                        className={[
                          "flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors",
                          selected
                            ? "border-brand-500 bg-brand-50 dark:bg-brand-950/30"
                            : "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50",
                        ].join(" ")}
                      >
                        {selected ? (
                          <CheckCircle2 className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                        ) : (
                          <Circle className="h-5 w-5 text-gray-400" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                            <div className="font-extrabold text-gray-900 dark:text-white">{s.label}</div>
                          </div>
                          <div className="mt-1">
                            <Pill tone={s.tone}>{s.key.toUpperCase()}</Pill>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="w-full lg:w-[380px] space-y-5">
              {!readOnly ? (
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5 h-fit">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Save status
                  </div>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Preparing updates the customer order to <span className="font-bold">preparing</span>. Delivering / completed use
                    delivery tracking.
                  </p>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setMsg("");
                      setErr("");
                      setSaving(true);
                      try {
                        if (status === "preparing") {
                          await api.driverUpdateOrderStatus(id, "preparing", token);
                        } else if (status === "accepted") {
                          await api.driverUpdateDeliveryStatus(id, "assigned", token);
                        } else if (status === "delivering") {
                          await api.driverUpdateDeliveryStatus(id, "in_transit", token);
                        } else if (status === "completed") {
                          await api.driverUpdateDeliveryStatus(id, "delivered", token);
                        }
                        const data = await load();
                        const os = data?.order?.status;
                        setMsg(
                          os ? `Saved · customer order status is now: ${os}` : "Saved"
                        );
                      } catch (e) {
                        setErr(e?.message || "Failed to save");
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="mt-5 w-full inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {saving ? "Saving..." : "Save status"}
                  </button>

                  {err && (
                    <div className="mt-4 rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 p-3 text-sm font-semibold text-red-800 dark:text-red-200">
                      {err}
                    </div>
                  )}
                  {msg && (
                    <div className="mt-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                      {msg}
                    </div>
                  )}
                </div>
              ) : null}

              {canReportIssue ? (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/25 p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
                        Can&apos;t deliver or report issue
                      </div>
                      <p className="mt-1 text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                        This is sent to <span className="font-bold">admin only</span>. The customer app is not notified and order
                        status does not change automatically.
                      </p>
                    </div>
                  </div>
                  <label className="mt-4 block text-xs font-extrabold uppercase tracking-wide text-amber-900/80 dark:text-amber-200/80">
                    Details (optional)
                  </label>
                  <textarea
                    value={issueNote}
                    onChange={(e) => setIssueNote(e.target.value)}
                    rows={3}
                    placeholder="e.g. Address not found, customer unreachable…"
                    className="mt-2 w-full rounded-xl border border-amber-200/80 dark:border-amber-800 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    disabled={issueSending}
                    onClick={async () => {
                      setIssueErr("");
                      setIssueMsg("");
                      setIssueSending(true);
                      try {
                        await api.driverReportIssue(id, issueNote, token);
                        setIssueMsg("Report sent to admin.");
                        setIssueNote("");
                      } catch (e) {
                        setIssueErr(e?.message || "Failed to send report");
                      } finally {
                        setIssueSending(false);
                      }
                    }}
                    className="mt-3 w-full inline-flex items-center justify-center rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-4 py-3 text-sm font-extrabold shadow-sm transition-colors disabled:opacity-60"
                  >
                    {issueSending ? "Sending…" : "Send to admin"}
                  </button>
                  {issueErr ? (
                    <div className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">{issueErr}</div>
                  ) : null}
                  {issueMsg ? (
                    <div className="mt-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">{issueMsg}</div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
