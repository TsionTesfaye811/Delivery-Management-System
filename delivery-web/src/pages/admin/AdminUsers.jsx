import { Pencil, Trash2, Users as UsersIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const ROLES = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customer" },
  { value: "driver", label: "Driver" },
  { value: "admin", label: "Admin" },
];

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
  } catch {
    return iso;
  }
}

export default function AdminUsers() {
  const { token, user: me, setAuth } = useAuth();
  const [roleFilter, setRoleFilter] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("customer");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const data = await api.adminGetUsers(token, roleFilter || undefined);
    setUsers(Array.isArray(data.users) ? data.users : []);
  }, [token, roleFilter]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load users");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  function startEdit(u) {
    setEditingId(u.id);
    setEditName(u.name || "");
    setEditRole(u.role || "customer");
  }

  function cancelEdit() {
    setEditingId(null);
  }

  return (
    <div className="space-y-6 w-full min-w-0">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Users</h1>
          <p className="mt-1 text-sm text-slate-400">View and update accounts. You cannot delete your own account.</p>
        </div>
        <div className="flex items-center gap-2">
          <UsersIcon className="h-5 w-5 text-slate-500" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {ROLES.map((r) => (
              <option key={r.value || "all"} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error ? (
        <div className="rounded-2xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-200">{error}</div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50 shadow-xl">
        {loading ? (
          <div className="p-10 text-center text-slate-400">Loading…</div>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-bold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {users.map((u) => (
                <tr key={u.id} className="text-slate-200">
                  <td className="px-4 py-3 font-mono text-slate-400">{u.id}</td>
                  <td className="px-4 py-3">
                    {editingId === u.id ? (
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full min-w-[8rem] rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm text-white focus:border-brand-500 focus:outline-none"
                      />
                    ) : (
                      <span className="font-semibold">{u.name}</span>
                    )}
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-slate-400">{u.email}</td>
                  <td className="px-4 py-3">
                    {editingId === u.id ? (
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value)}
                        className="rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm text-white"
                      >
                        <option value="customer">customer</option>
                        <option value="driver">driver</option>
                        <option value="admin">admin</option>
                      </select>
                    ) : (
                      <span
                        className={[
                          "inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                          u.role === "admin"
                            ? "bg-violet-500/20 text-violet-200"
                            : u.role === "driver"
                              ? "bg-sky-500/20 text-sky-200"
                              : "bg-slate-700 text-slate-200",
                        ].join(" ")}
                      >
                        {u.role}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {editingId === u.id ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={async () => {
                              setBusyId(u.id);
                              setError("");
                              try {
                                const data = await api.adminUpdateUser(
                                  u.id,
                                  { name: editName.trim(), role: editRole },
                                  token
                                );
                                if (u.id === me?.id && data?.user) setAuth(token, data.user);
                                await load();
                                setEditingId(null);
                              } catch (e) {
                                setError(e?.message || "Save failed");
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === u.id || u.id === me?.id}
                            title={u.id === me?.id ? "Cannot delete yourself" : "Delete user"}
                            onClick={async () => {
                              if (!window.confirm(`Delete user ${u.email}?`)) return;
                              setBusyId(u.id);
                              setError("");
                              try {
                                await api.adminDeleteUser(u.id, token);
                                await load();
                              } catch (e) {
                                setError(e?.message || "Delete failed");
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-950/40 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && users.length === 0 ? (
          <div className="p-10 text-center text-slate-500">No users match this filter.</div>
        ) : null}
      </div>
    </div>
  );
}
