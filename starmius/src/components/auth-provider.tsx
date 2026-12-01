"use client";

import { clearOverlayMemory } from "@/lib/overlay";
import { clearLocalAddresses } from "./use-address-book";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface PublicSession {
  kind: "guest" | "email" | "google";
  name?: string;
  email?: string;
  picture?: string;
  /** The email address is proven (Google, or the emailed code). */
  verified?: boolean;
}

type Action = "guest" | "google";
type Result = { ok: boolean; error?: string };

export interface AuthMethods { google: boolean; email: boolean }

interface AuthContextValue {
  session: PublicSession | null;
  loading: boolean;
  /** What the sign-in screen may offer right now. */
  methods: AuthMethods;
  signIn: (action: Action, body?: Record<string, string>) => Promise<Result>;
  /** Emails a one-time code. */
  startEmail: (email: string, name?: string) => Promise<Result>;
  /** Checks the code and signs in. */
  verifyEmail: (email: string, code: string, name?: string) => Promise<Result>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function post(path: string, body: Record<string, string | undefined>): Promise<{ res: Response | null; data: { session?: PublicSession; error?: string } }> {
  try {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { res, data: (await res.json().catch(() => ({}))) as { session?: PublicSession; error?: string } };
  } catch {
    return { res: null, data: { error: "Network error. Please try again." } };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PublicSession | null>(null);
  const [methods, setMethods] = useState<AuthMethods>({ google: true, email: true });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { session: null }))
      .then((d: { session: PublicSession | null; methods?: AuthMethods }) => {
        if (cancelled) return;
        setSession(d.session);
        if (d.methods) setMethods(d.methods);
      })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const signIn = useCallback<AuthContextValue["signIn"]>(async (action, body = {}) => {
    const { res, data } = await post(`/api/auth/${action}`, body);
    if (!res || !res.ok || !data.session) return { ok: false, error: data.error ?? "Something went wrong." };
    setSession(data.session);
    // A fresh sign-in shows the homepage overlay again.
    if (data.session.kind !== "guest") clearOverlayMemory();
    return { ok: true };
  }, []);

  const startEmail = useCallback<AuthContextValue["startEmail"]>(async (email, name) => {
    const { res, data } = await post("/api/auth/email-start", { email, name });
    return res?.ok ? { ok: true } : { ok: false, error: data.error ?? "We could not send the code." };
  }, []);

  const verifyEmail = useCallback<AuthContextValue["verifyEmail"]>(async (email, code, name) => {
    const { res, data } = await post("/api/auth/email-verify", { email, code, name });
    if (!res || !res.ok || !data.session) return { ok: false, error: data.error ?? "That code did not work." };
    setSession(data.session);
    clearOverlayMemory();
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    // Saved addresses were synced from an account: do not leave them behind on a shared device.
    if (session?.verified) clearLocalAddresses();
    setSession(null);
  }, [session]);

  const value = useMemo(() => ({ session, loading, methods, signIn, startEmail, verifyEmail, signOut }), [session, loading, methods, signIn, startEmail, verifyEmail, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
