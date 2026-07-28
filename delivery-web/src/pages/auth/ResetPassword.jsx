import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Lock } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { firstError, validatePassword, validatePasswordConfirm } from "../../lib/validation";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";
  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  function validateAll() {
    const next = {
      token: !String(token || "").trim() ? "Reset token is missing. Use the link from password reset." : "",
      password: validatePassword(password),
      confirm: validatePasswordConfirm(password, confirm),
    };
    setFieldErrors(next);
    return firstError([next.token, next.password, next.confirm]);
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Set new password</h2>
        <p className="text-gray-500 dark:text-gray-400">Choose a new password for your SpeedyDelivery account.</p>
      </div>

      {success ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
            {success}
          </div>
          <button
            type="button"
            onClick={() => navigate("/login", { replace: true })}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-brand-600 hover:bg-brand-700"
          >
            Go to sign in
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            const msg = validateAll();
            if (msg) return;
            setLoading(true);
            try {
              const data = await api.resetPassword({
                token: token.trim(),
                password,
              });
              setSuccess(data?.message || "Password updated.");
            } catch (err) {
              setError(err?.message || "Could not reset password.");
            } finally {
              setLoading(false);
            }
          }}
        >
          {!tokenFromUrl ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Reset token
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="block w-full px-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm text-sm"
                placeholder="Paste reset token"
                required
              />
              {fieldErrors.token ? (
                <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.token}</p>
              ) : null}
            </div>
          ) : null}

          <div>
            <label htmlFor="reset-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              New password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="reset-password"
                type="password"
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validatePassword(e.target.value),
                    confirm: confirm ? validatePasswordConfirm(e.target.value, confirm) : prev.confirm,
                  }));
                }}
                autoComplete="new-password"
                required
              />
            </div>
            {fieldErrors.password ? (
              <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.password}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Confirm password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="reset-confirm"
                type="password"
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
                placeholder="Repeat new password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirm: validatePasswordConfirm(password, e.target.value),
                  }));
                }}
                autoComplete="new-password"
                required
              />
            </div>
            {fieldErrors.confirm ? (
              <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.confirm}</p>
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
            className="mt-2 w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : "Update password"}
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            <Link to="/forgot-password" className="font-semibold text-brand-600 hover:text-brand-500">
              Request a new reset link
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
