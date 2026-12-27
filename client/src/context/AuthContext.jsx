/*
 * FILE:    src/context/AuthContext.jsx
 * LAYER:   Context / Global Auth State
 * PURPOSE: Centralizes user authentication state (token, role, user info),
 *          login/logout actions, and localStorage reads/writes.
 *          All components read from this context instead of calling
 *          localStorage directly.
 *
 * EXPORTS:
 *   - AuthProvider  — wrap your app (inside SocketProvider) with this
 *   - useAuth()     — hook to consume token, role, user, login(), logout()
 *
 * USED BY:
 *   - src/main.jsx           (wraps the app)
 *   - src/components/ProtectedRoute.jsx
 *   - src/components/AdminRoute.jsx
 *   - src/pages/Home.jsx     (header nav)
 *   - src/pages/Login.jsx    (sets token on success)
 *   - src/pages/Register.jsx (sets token on success)
 */

import { createContext, useContext, useState, useCallback } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);
  const [role, setRole]   = useState(() => localStorage.getItem("role")  || null);
  const [user, setUser]   = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  /**
   * login({ token, role, user })
   * Persists values to localStorage and updates context state.
   * user is optional — pass it if your login API returns profile info.
   */
  const login = useCallback(({ token: newToken, role: newRole, user: newUser = null }) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("role", newRole);
    if (newUser) {
      localStorage.setItem("user", JSON.stringify(newUser));
    }
    setToken(newToken);
    setRole(newRole);
    setUser(newUser);
  }, []);

  /**
   * logout()
   * Clears localStorage and resets all auth state.
   */
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    setToken(null);
    setRole(null);
    setUser(null);
  }, []);

  const isAdmin = role === "admin";
  const isLoggedIn = Boolean(token);

  return (
    <AuthContext.Provider value={{ token, role, user, isAdmin, isLoggedIn, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an <AuthProvider>");
  }
  return ctx;
};
