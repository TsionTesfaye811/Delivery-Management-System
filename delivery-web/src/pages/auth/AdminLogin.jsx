import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, ArrowRight, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { firstError, validateEmail } from "../../lib/validation";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") || "/admin";
  const justRegistered = searchParams.get("registered") === "1";

  useEffect(() => {
    document.title = "Admin sign in · SpeedyDelivery";
  }, []);

  function validateForm() {
    const nextErrors = {
      email: validateEmail(email),
      password: !String(password || "") ? "Password is required." : "",
    };
    setFieldErrors(nextErrors);
    return firstError([nextErrors.email, nextErrors.password]);
  }

  return (
    <div className="w-full">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-900/30">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">Admin</h2>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">SpeedyDelivery console</p>
          </div>
        </div>

        <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
          Sign in with an admin account to manage users, products, orders, and driver reports.
        </p>

        {justRegistered && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
            Your admin account was created. Sign in with the email and password you just used.
          </div>
        )}

        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (validateForm()) return;
            setLoading(true);
            try {
              const data = await api.login({ email: email.trim(), password });
              if (data?.user?.role !== "admin") {
                throw new Error("This account is not an admin account.");
              }
              setAuth(data.token, data.user);
              navigate(next.startsWith("/") ? next : "/admin", { replace: true });
            } catch (err) {
              setError(err?.message || "Login failed");
            } finally {
              setLoading(false);
            }
          }}
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="email"
                className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: validateEmail(e.target.value) }));
                  }
                }}
                autoComplete="email"
                required
              />
            </div>
            {fieldErrors.email ? (
              <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="password"
                className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: !e.target.value ? "Password is required." : "",
                    }));
                  }
                }}
                autoComplete="current-password"
                required
              />
            </div>
            {fieldErrors.password ? (
              <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.password}</p>
            ) : null}
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full transform items-center justify-center gap-2 rounded-xl border border-transparent bg-brand-600 py-3 px-4 text-sm font-bold text-white shadow-md transition-all hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-900"
          >
            {loading ? "Signing in…" : "Enter dashboard"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-8 space-y-3 border-t border-gray-200 pt-6 dark:border-gray-800">
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Need a new admin account?{" "}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-500">
              Register
            </Link>{" "}
            and choose <span className="font-semibold">Admin</span>.
          </p>
          <p className="text-center text-sm text-gray-500 dark:text-gray-500">
            <Link to="/login" className="font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-300 dark:hover:text-brand-400">
              Customer / driver sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
