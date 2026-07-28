import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { firstError, validateEmail } from '../../lib/validation';

/** Saved after a successful login so the email field can pre-fill next time (browser autofill also uses autocomplete below). */
const LAST_LOGIN_EMAIL_KEY = 'delivery_last_login_email';

function readLastLoginEmail() {
  try {
    return localStorage.getItem(LAST_LOGIN_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

function roleHome(r) {
  if (r === 'driver') return '/driver';
  if (r === 'admin') return '/admin';
  return '/';
}

const Login = () => {
  const [email, setEmail] = useState(readLastLoginEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  const justRegistered = searchParams.get('registered') === '1';

  function validateForm() {
    const nextErrors = {
      email: validateEmail(email),
      password: !String(password || '') ? 'Password is required.' : '',
    };
    setFieldErrors(nextErrors);
    return firstError([nextErrors.email, nextErrors.password]);
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Welcome back</h2>
        <p className="text-gray-500 dark:text-gray-400">Please enter your credentials to sign in.</p>
      </div>

      {justRegistered && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
          Your account was created. Sign in with the email and password you just used — you&apos;ll be taken to the right
          area for your account automatically.
        </div>
      )}

      <form
        method="post"
        action="/login"
        autoComplete="on"
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setSuccess('');
          if (validateForm()) return;
          setLoading(true);
          try {
            const data = await api.login({ email: email.trim(), password });
            const userRole = data?.user?.role;
            if (!userRole) {
              throw new Error('Login succeeded but your account role is missing. Please contact support.');
            }
            setAuth(data.token, data.user, { remember: rememberMe });
            try {
              localStorage.setItem(LAST_LOGIN_EMAIL_KEY, email.trim());
            } catch {
              /* ignore quota / private mode */
            }
            setSuccess('Login successful.');
            const destination = next || roleHome(userRole);
            navigate(destination, { replace: true });
          } catch (err) {
            setError(err?.message || 'Login failed');
          } finally {
            setLoading(false);
          }
        }}
      >
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              id="login-email"
              name="username"
              type="email"
              inputMode="email"
              enterKeyHint="next"
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-sm"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: validateEmail(e.target.value) }));
                }
              }}
              onBlur={() => setFieldErrors((prev) => ({ ...prev, email: validateEmail(email) }))}
              autoComplete="username"
              required
            />
          </div>
          {fieldErrors.email ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-brand-600 hover:text-brand-500 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              id="login-password"
              name="password"
              type="password"
              enterKeyHint="done"
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-sm"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: !e.target.value ? 'Password is required.' : '',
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

        {(error || success) && (
          <div
            className={[
              'rounded-xl border px-4 py-3 text-sm shadow-sm',
              error
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200',
            ].join(' ')}
          >
            {error || success}
          </div>
        )}

        <div className="flex items-center">
          <input
            id="remember-me"
            name="remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 text-brand-600 focus:ring-brand-500 border-gray-300 rounded cursor-pointer"
          />
          <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
            Remember me on this device
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-all transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? 'Signing in...' : 'Sign in'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
        Don&apos;t have an account?{' '}
        <Link
          to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}
          className="font-semibold text-brand-600 hover:text-brand-500 transition-colors"
        >
          Create one now
        </Link>
      </p>
    </div>
  );
};

export default Login;
