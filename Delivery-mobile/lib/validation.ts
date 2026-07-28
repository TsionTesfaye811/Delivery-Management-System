/** Shared client-side form validation — keep in sync with delivery-web. */

export function validateName(name: string) {
  const v = String(name || '').trim();
  if (!v) return 'Full name is required.';
  if (v.length < 2) return 'Name must be at least 2 characters.';
  if (v.length > 80) return 'Name is too long.';
  if (!/^[\p{L}\p{M}'\-\s.]+$/u.test(v)) {
    return "Name can only include letters, spaces, and - ' .";
  }
  return '';
}

export function validateEmail(email: string) {
  const v = String(email || '').trim().toLowerCase();
  if (!v) return 'Email is required.';
  if (v.length > 120) return 'Email is too long.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password: string, { min = 6 } = {}) {
  const v = String(password || '');
  if (!v) return 'Password is required.';
  if (v.length < min) return `Password must be at least ${min} characters.`;
  if (v.length > 72) return 'Password is too long.';
  if (/\s/.test(v)) return 'Password cannot contain spaces.';
  return '';
}

export function validatePasswordConfirm(password: string, confirm: string) {
  if (!String(confirm || '')) return 'Please confirm your password.';
  if (String(password) !== String(confirm)) return 'Passwords do not match.';
  return '';
}

/** Ethiopia-friendly phone: 09/07…, +251…, 251… */
export function validatePhone(phone: string) {
  const raw = String(phone || '').trim();
  if (!raw) return 'Phone number is required.';
  const digits = raw.replace(/[\s\-()]/g, '');
  const ok = /^(0[79]\d{8})$/.test(digits) || /^(\+?251[79]\d{8})$/.test(digits);
  if (!ok) {
    return 'Enter a valid phone (e.g. 09xxxxxxxx or +2519xxxxxxxx).';
  }
  return '';
}

export function validateRequiredText(
  value: string,
  label: string,
  { min = 1, max = 120 }: { min?: number; max?: number } = {}
) {
  const v = String(value || '').trim();
  if (!v) return `${label} is required.`;
  if (v.length < min) return `${label} is too short.`;
  if (v.length > max) return `${label} is too long.`;
  return '';
}

export function validateNotes(notes: string, { max = 500 } = {}) {
  const v = String(notes || '');
  if (v.length > max) return `Notes must be ${max} characters or less.`;
  return '';
}

export function validateQuantity(qty: number | string) {
  const n = Number(qty);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) {
    return 'Quantity must be a whole number of at least 1.';
  }
  if (n > 99) return 'Quantity cannot be more than 99.';
  return '';
}

export function firstError(errors: (string | undefined | null)[]) {
  for (const msg of errors) {
    if (msg) return msg;
  }
  return '';
}

export function clampQuantity(qty: number) {
  const n = Math.floor(Number(qty) || 0);
  return Math.min(99, Math.max(1, n));
}
