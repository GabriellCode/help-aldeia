import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthUser, UserRole } from '../types/domain';
import { api, getStoredToken, setStoredToken } from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  favorites: string[];
  login: (identifier: string, password: string) => Promise<AuthUser>;
  register: (payload: { name: string; email?: string; phone?: string; password: string; role?: UserRole }) => Promise<AuthUser>;
  socialLogin: (payload: {
    provider: 'GOOGLE' | 'APPLE';
    idToken: string;
    name?: string;
    role?: UserRole;
  }) => Promise<{ user: AuthUser; newUser: boolean }>;
  chooseRole: (role: UserRole) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  toggleFavorite: (providerId: string) => Promise<void>;
  isFavorite: (providerId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getInitials(name: string | null | undefined): string {
  if (!name) return 'HA';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await api.listFavorites();
      setFavorites(res.data.map((p) => p.profileId));
    } catch {
      setFavorites([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setFavorites([]);
      setLoading(false);
      return;
    }
    try {
      const res = await api.me();
      setUser(res.data);
      await loadFavorites();
    } catch {
      setStoredToken(null);
      setUser(null);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, [loadFavorites]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (identifier: string, password: string): Promise<AuthUser> => {
    const res = await api.login(identifier, password);
    setStoredToken(res.data.accessToken);
    setUser(res.data.user);
    await loadFavorites();
    return res.data.user;
  };

  const register = async (payload: {
    name: string;
    email?: string;
    phone?: string;
    password: string;
    role?: UserRole;
  }): Promise<AuthUser> => {
    const res = await api.register(payload);
    setStoredToken(res.data.accessToken);
    setUser(res.data.user);
    setFavorites([]);
    return res.data.user;
  };

  const socialLogin = async (payload: {
    provider: 'GOOGLE' | 'APPLE';
    idToken: string;
    name?: string;
    role?: UserRole;
  }): Promise<{ user: AuthUser; newUser: boolean }> => {
    const res = await api.socialLogin(payload);
    setStoredToken(res.data.accessToken);
    setUser(res.data.user);
    await loadFavorites();
    return {
      user: res.data.user,
      newUser: Boolean(res.data.newUser),
    };
  };

  const chooseRole = async (role: UserRole): Promise<AuthUser> => {
    const res = await api.chooseRole(role);
    setStoredToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setFavorites([]);
  };

  const toggleFavorite = async (providerId: string) => {
    if (!user) return;
    if (favorites.includes(providerId)) {
      await api.removeFavorite(providerId);
      setFavorites((prev) => prev.filter((id) => id !== providerId));
    } else {
      await api.addFavorite(providerId);
      setFavorites((prev) => [...prev, providerId]);
    }
  };

  const isFavorite = (providerId: string) => favorites.includes(providerId);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        favorites,
        login,
        register,
        socialLogin,
        chooseRole,
        logout,
        refreshUser,
        toggleFavorite,
        isFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
