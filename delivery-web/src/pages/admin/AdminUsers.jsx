import { Pencil, Plus, Trash2, UserPlus, Users as UsersIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import {
  firstError,
  validateEmail,
  validateName,
  validatePassword,
} from "../../lib/validation";

const ROLES = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customer" },
  { value: "driver", label: "Driver" },
  { value: "admin", label: "Admin" },
];

const STAFF_ROLES = [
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

const inputClass =
  "w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

export default function AdminUsers() {
  const { token, user: me, setAuth } = useAuth();
  const [roleFilter, setRoleFilter] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("customer");
  const [busyId, setBusyId] = useState(null);

  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState("driver");
  const [creating, setCreating] = useState(false);
  const [createErrors, setCreateErrors] = useState({});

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

  function resetCreateForm() {
    setCreateName("");
    setCreateEmail("");
    setCreatePassword("");
    setCreateRole("driver");
    setCreateErrors({});
  }

  function validateCreate() {
    const next = {
      name: validateName(createName),
      email: validateEmail(createEmail),
      password: validatePassword(createPassword),
      role: createRole === "driver" || createRole === "admin" ? "" : "Choose driver or admin.",
    };
    setCreateErrors(next);
    return firstError(Object.values(next));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (validateCreate()) return;
    setCreating(true);
    try {
      const data = await api.adminCreateUser(
        {
          name: createName.trim(),
          email: createEmail.trim(),
          password: createPassword,
          role: createRole,
        },
        token
      );
      const created = data?.user;
      setSuccess(
        created
          ? `Created ${created.role} account for ${created.email}. Share the password securely — they can sign in with that email.`
          : "Staff account created."
      );
      resetCreateForm();
      setShowCreate(false);
      await load();
    } catch (err) {
      setError(err?.message || "Could not create user");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6 w-full min-w-0">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Users
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
            Create drivers and admins here. Customers register themselves on the public site.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <UsersIcon className="h-5 w-5 text-gray-400 dark:text-slate-500" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {ROLES.map((r) => (
              <option key={r.value || "all"} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setShowCreate((v) => !v);
              setError("");
              setSuccess("");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-500"
          >
            <UserPlus className="h-4 w-4" />
            {showCreate ? "Close form" : "Add driver / admin"}
          </button>
        </div>
      </header>

      {showCreate ? (
        <section className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 sm:p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-700 dark:text-brand-300">
              <Plus className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">Create staff account</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
                Set a temporary password and share it with the new driver or admin. They sign in with their email.
              </p>

              <form onSubmit={handleCreate} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-500 dark:text-slate-400">
                    Full name
                  </label>
                  <input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    className={inputClass}
                    placeholder="Driver or admin name"
                    autoComplete="off"
                  />
                  {createErrors.name ? (
                    <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">{createErrors.name}</p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-500 dark:text-slate-400">
                    Email
                  </label>
                  <input
                    type="email"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    className={inputClass}
                    placeholder="name@example.com"
                    autoComplete="off"
                  />
                  {createErrors.email ? (
                    <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">{createErrors.email}</p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-500 dark:text-slate-400">
                    Temporary password
                  </label>
                  <input
                    type="text"
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    className={inputClass}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />
                  {createErrors.password ? (
                    <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">
                      {createErrors.password}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-500 dark:text-slate-400">
                    Role
                  </label>
                  <select
                    value={createRole}
                    onChange={(e) => setCreateRole(e.target.value)}
                    className={inputClass}
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-60"
                  >
                    {creating ? "Creating…" : "Create account"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate(false);
                      resetCreateForm();
                    }}
                    className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      ) : null}

      {success ? (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 shadow-sm dark:shadow-xl">
        {loading ? (
          <div className="p-10 text-center text-gray-500 dark:text-slate-400">Loading…</div>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-slate-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {users.map((u) => (
                <tr key={u.id} className="text-gray-800 dark:text-slate-200">
                  <td className="px-4 py-3 font-mono text-gray-500 dark:text-slate-400">{u.id}</td>
                  <td className="px-4 py-3">
                    {editingId === u.id ? (
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full min-w-[8rem] rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-950 px-2 py-1.5 text-sm text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                      />
                    ) : (
                      <span className="font-semibold text-gray-900 dark:text-white">{u.name}</span>
                    )}
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-gray-500 dark:text-slate-400">{u.email}</td>
                  <td className="px-4 py-3">
                    {editingId === u.id ? (
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value)}
                        className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-950 px-2 py-1.5 text-sm text-gray-900 dark:text-white"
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
                            ? "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200"
                            : u.role === "driver"
                              ? "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200"
                              : "bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-200",
                        ].join(" ")}
                      >
                        {u.role}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-slate-500">{formatDate(u.created_at)}</td>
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
                              setSuccess("");
                              try {
                                const data = await api.adminUpdateUser(
                                  u.id,
                                  { name: editName.trim(), role: editRole },
                                  token
                                );
                                if (u.id === me?.id && data?.user) setAuth(token, data.user);
                                await load();
                                setEditingId(null);
                              } catch (err) {
                                setError(err?.message || "Save failed");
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
                            className="rounded-lg border border-gray-300 dark:border-slate-600 px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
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
                              setSuccess("");
                              try {
                                await api.adminDeleteUser(u.id, token);
                                await load();
                              } catch (err) {
                                setError(err?.message || "Delete failed");
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/50 px-3 py-1.5 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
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
          <div className="p-10 text-center text-gray-500 dark:text-slate-500">No users match this filter.</div>
        ) : null}
      </div>
    </div>
  );
}
