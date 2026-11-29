import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearSession, saveSession, SESSION_KEY } from "../lib/api.js";

const AuthContext = createContext(null);

function getStoredSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null; }
  catch { return null; }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getStoredSession);
  const [checkingSession, setCheckingSession] = useState(Boolean(getStoredSession()?.accessToken));

  useEffect(() => {
    const syncSession = (event) => setSession(event.detail);
    window.addEventListener("societyhub:session", syncSession);
    return () => window.removeEventListener("societyhub:session", syncSession);
  }, []);

  useEffect(() => {
    let alive = true;
    if (!session?.accessToken) {
      setCheckingSession(false);
      return () => { alive = false; };
    }
    setCheckingSession(true);
    api("/api/auth/me").then(({ user }) => {
      if (alive) saveSession({ ...getStoredSession(), user });
    }).catch(() => {
      if (alive) clearSession();
    }).finally(() => {
      if (alive) setCheckingSession(false);
    });
    return () => { alive = false; };
  }, []);

  async function login(email, password) {
    const result = await api("/api/auth/login", { method: "POST", auth: false, body: { email, password } });
    const next = { accessToken: result.accessToken, user: result.user };
    saveSession(next);
    setSession(next);
    return result.user;
  }

  async function register(form) {
    return api("/api/auth/register", { method: "POST", auth: false, body: form });
  }

  async function logout() {
    try { await api("/api/auth/logout", { method: "POST", auth: false }); }
    finally { clearSession(); setSession(null); }
  }

  const value = useMemo(() => ({ session, user: session?.user || null, checkingSession, login, register, logout }), [session, checkingSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
