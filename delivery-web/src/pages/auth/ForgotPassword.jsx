import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { validateEmail } from "../../lib/validation";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [done, setDone] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Forgot password</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Enter the email on your account and we&apos;ll help you set a new password.
        </p>
      </div>

      {done ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
            {done.message}
          </div>
          {done.resetToken ? (
            <button
              type="button"
              onClick={() =>
                navigate(`/reset-password?token=${encodeURIComponent(done.resetToken)}`, {
                  replace: true,
                })
              }
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 transition-all"
            >
              Continue to set new password
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              If you don&apos;t see a next step, check that the email matches your account and try again.
            </p>
          )}
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500">
              Back to sign in
            </Link>
          </p>
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const emailMsg = validateEmail(email);
            setFieldError(emailMsg);
            setError("");
            if (emailMsg) return;
            setLoading(true);
            try {
              const data = await api.forgotPassword({ email: email.trim() });
              setDone({
                message: data?.message || "If that email is registered, you can continue.",
                resetToken: data?.resetToken || "",
              });
            } catch (err) {
              setError(err?.message || "Could not start password reset.");
            } finally {
              setLoading(false);
            }
          }}
        >
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="forgot-email"
                type="email"
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError(validateEmail(e.target.value));
                }}
                onBlur={() => setFieldError(validateEmail(email))}
                autoComplete="email"
                required
              />
            </div>
            {fieldError ? <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldError}</p> : null}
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
            {loading ? "Checking..." : "Continue"}
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            Remembered it?{" "}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
