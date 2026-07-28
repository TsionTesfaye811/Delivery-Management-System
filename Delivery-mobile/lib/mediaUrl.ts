import { BASE_URL } from '@/lib/api';

/** API origin without trailing /api (images live at /uploads/...). */
function apiOrigin() {
  return String(BASE_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
}

/**
 * Resolves stored image_url for <Image source>: absolute http(s) pass through;
 * relative paths like /uploads/... are prefixed with the API origin.
 */
export function mediaUrl(url?: string | null) {
  if (url == null || url === '') return '';
  const s = String(url).trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return `https:${s}`;
  const pathPart = s.startsWith('/') ? s : `/${s}`;
  return `${apiOrigin()}${pathPart}`;
}
