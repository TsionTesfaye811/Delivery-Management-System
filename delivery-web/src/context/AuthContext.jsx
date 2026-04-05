import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

const AUTH_TOKEN_KEY = "auth_token";
const AUTH_USER_KEY = "auth_user";
const FIRST_VISIT_GUEST_KEY = "delivery_first_visit_guest_v1";

let firstVisitChecked = false;

function ensureFirstVisitGuestMode() {
  if (firstVisitChecked) return;
  firstVisitChecked = true;
  try {
    const seen = localStorage.getItem(FIRST_VISIT_GUEST_KEY);
    if (!seen) {
      clearAuthStorage();
      localStorage.setItem(FIRST_VISIT_GUEST_KEY, "1");
    }
  } catch {
    // Ignore storage errors (private mode / quota / disabled storage)
  }
}

function readStoredUserRaw() {
  ensureFirstVisitGuestMode();
  const raw =
    localStorage.getItem(AUTH_USER_KEY) || sessionStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readInitialToken() {
  ensureFirstVisitGuestMode();
  return (
    localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY) || null
  );
}

function clearAuthStorage() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.removeItem(AUTH_USER_KEY);
}

/**
 * @param {string | null} nextToken
 * @param {object | null} nextUser
 * @param {{ remember?: boolean }} [options] — `remember: false` keeps session in sessionStorage only (cleared when the tab closes). Default `true` uses localStorage.
 */
function persistAuth(nextToken, nextUser, options = {}) {
  const remember = options.remember !== false;
  clearAuthStorage();
  if (!nextToken) return;
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(AUTH_TOKEN_KEY, nextToken);
  storage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readInitialToken);
  const [user, setUser] = useState(readStoredUserRaw);

  useEffect(() => {
    function onStorage(e) {
      if (e.key === AUTH_TOKEN_KEY) setToken(e.newValue);
      if (e.key === AUTH_USER_KEY) setUser(e.newValue ? JSON.parse(e.newValue) : null);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      setAuth: (nextToken, nextUser, options) => {
        persistAuth(nextToken, nextUser, options);
        setToken(nextToken || null);
        setUser(nextUser || null);
      },
      logout: () => {
        clearAuthStorage();
        setToken(null);
        setUser(null);
      },
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

