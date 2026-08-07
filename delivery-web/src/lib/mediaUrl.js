const API_BASE = import.meta.env.VITE_API_URL || "https://delivery-management-system-lukx.onrender.com";

/**
 * Resolves stored image_url for <img src>: absolute http(s) URLs pass through;
 * relative paths like /uploads/... are prefixed with the API origin.
 */
export function mediaUrl(url) {
  if (url == null || url === "") return "";
  const s = String(url).trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return `https:${s}`;
  const pathPart = s.startsWith("/") ? s : `/${s}`;
  return `${API_BASE.replace(/\/$/, "")}${pathPart}`;
}
