import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { AuthUser } from "./api";
import { login as apiLogin, logout as apiLogout, signup as apiSignup, signupExaminer as apiSignupExaminer } from "./api";

type AuthState = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (name: string, email: string, password: string) => Promise<AuthUser>;
  signupExaminer: (name: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin({ email, password });
    setUser(res.user);
    return res.user;
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const res = await apiSignup({ name, email, password });
    setUser(res.user);
    return res.user;
  }, []);

  const signupExaminer = useCallback(async (name: string, email: string, password: string) => {
    const res = await apiSignupExaminer({ name, email, password });
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, signup, signupExaminer, logout }),
    [user, login, signup, signupExaminer, logout]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


