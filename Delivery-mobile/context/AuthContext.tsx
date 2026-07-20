import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { setApiToken } from '../lib/api';
import { storage } from '../lib/storage';

export interface User {
  id: number | string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = await storage.getAuth();
        if (mounted && saved) {
          setToken(saved.token);
          setUser(saved.user);
          setApiToken(saved.token);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSetAuth = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    setApiToken(newToken);
    storage.setAuth(newToken, newUser).catch(() => {});
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setApiToken(null);
    storage.clearAuth().catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token,
        isLoading,
        setAuth: handleSetAuth,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
