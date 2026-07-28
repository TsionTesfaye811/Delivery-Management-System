import crypto from "crypto";

/** Shared auth / order field checks for the API. */

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function validateEmail(email) {
  const v = normalizeEmail(email);
  if (!v) return "Email is required.";
  if (v.length > 120) return "Email is too long.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email address.";
  return "";
}

export function validatePassword(password, { min = 6 } = {}) {
  const v = String(password || "");
  if (!v) return "Password is required.";
  if (v.length < min) return `Password must be at least ${min} characters.`;
  if (v.length > 72) return "Password is too long.";
  if (/\s/.test(v)) return "Password cannot contain spaces.";
  return "";
}

export function validateName(name) {
  const v = String(name || "").trim();
  if (!v) return "Full name is required.";
  if (v.length < 2) return "Name must be at least 2 characters.";
  if (v.length > 80) return "Name is too long.";
  return "";
}

export function validatePhone(phone) {
  const raw = String(phone || "").trim();
  if (!raw) return "Phone number is required.";
  const digits = raw.replace(/[\s\-()]/g, "");
  const ok =
    /^(0[79]\d{8})$/.test(digits) ||
    /^(\+?251[79]\d{8})$/.test(digits);
  if (!ok) {
    return "Enter a valid phone (e.g. 09xxxxxxxx or +2519xxxxxxxx).";
  }
  return "";
}

export function validateRequiredText(value, label, { min = 1, max = 200 } = {}) {
  const v = String(value || "").trim();
  if (!v) return `${label} is required.`;
  if (v.length < min) return `${label} is too short.`;
  if (v.length > max) return `${label} is too long.`;
  return "";
}

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

export function createResetToken() {
  return crypto.randomBytes(32).toString("hex");
}
