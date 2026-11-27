import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ff_user")); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem("ff_token");
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.data.user);
      localStorage.setItem("ff_user", JSON.stringify(data.data.user));
    } catch {
      localStorage.removeItem("ff_token");
      localStorage.removeItem("ff_user");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/api/auth/login", { email, password });
    localStorage.setItem("ff_token", data.data.token);
    localStorage.setItem("ff_user", JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const register = useCallback(async (formData) => {
    const { data } = await api.post("/api/auth/register", formData);
    localStorage.setItem("ff_token", data.data.token);
    localStorage.setItem("ff_user", JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post("/api/auth/logout"); } catch {}
    localStorage.removeItem("ff_token");
    localStorage.removeItem("ff_user");
    setUser(null);
  }, []);

  const updateUser = useCallback((u) => {
    setUser(u);
    localStorage.setItem("ff_user", JSON.stringify(u));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, isAdmin: user?.role === "ADMIN" }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
