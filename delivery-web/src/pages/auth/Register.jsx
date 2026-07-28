import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../lib/api';
import {
  firstError,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
} from '../../lib/validation';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');

  function loginPathAfterRegister() {
    const params = new URLSearchParams({ registered: '1' });
    if (next) params.set('next', next);
    return `/login?${params.toString()}`;
  }

  function validateForm() {
    const nextErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validatePasswordConfirm(password, confirm),
    };
    setFieldErrors(nextErrors);
    return firstError([nextErrors.name, nextErrors.email, nextErrors.password, nextErrors.confirm]);
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Create an account</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Sign up to order food and track deliveries with SpeedyDelivery.
        </p>
      </div>

      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setSuccess('');
          if (validateForm()) return;
          setLoading(true);
          try {
            await api.register({
              name: name.trim(),
              email: email.trim(),
              password,
              role: 'customer',
            });
            navigate(loginPathAfterRegister(), { replace: true });
          } catch (err) {
            setError(err?.message || 'Registration failed');
          } finally {
            setLoading(false);
          }
        }}
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-sm"
              placeholder="John Doe"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: validateName(e.target.value) }));
                }
              }}
              onBlur={() => setFieldErrors((prev) => ({ ...prev, name: validateName(name) }))}
              autoComplete="name"
              required
            />
          </div>
          {fieldErrors.name ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email Address</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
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
              autoComplete="email"
              required
            />
          </div>
          {fieldErrors.email ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Password</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="password"
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-sm"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((prev) => ({
                  ...prev,
                  password: fieldErrors.password ? validatePassword(e.target.value) : prev.password,
                  confirm: confirm ? validatePasswordConfirm(e.target.value, confirm) : prev.confirm,
                }));
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({ ...prev, password: validatePassword(password) }))
              }
              autoComplete="new-password"
              required
            />
          </div>
          {fieldErrors.password ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">{fieldErrors.password}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Confirm password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="password"
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-sm"
              placeholder="Repeat password"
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

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-all transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating...' : 'Create Account'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{' '}
        <Link
          to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}
          className="font-semibold text-brand-600 hover:text-brand-500 transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default Register;
