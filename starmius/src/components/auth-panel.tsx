"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { site } from "@/data/site";
import { useAuth } from "./auth-provider";
import { GoogleButton } from "./google-button";

export function AuthPanel({ next }: { next: string }) {
  const router = useRouter();
  const { session, loading, methods, signIn, startEmail, verifyEmail, signOut } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // "Send a new code" unlocks after a minute.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const done = useCallback(() => router.push(next), [router, next]);

  const onGoogle = useCallback(async (credential: string) => {
    setBusy(true); setError("");
    const res = await signIn("google", { credential });
    setBusy(false);
    if (res.ok) done(); else setError(res.error ?? "Something went wrong.");
  }, [signIn, done]);

  async function guest() {
    setBusy(true); setError("");
    const res = await signIn("guest");
    setBusy(false);
    if (res.ok) done(); else setError(res.error ?? "Something went wrong.");
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const res = await startEmail(email, name);
    setBusy(false);
    if (!res.ok) { setError(res.error ?? "We could not send the code."); return; }
    setStep("code"); setCode(""); setCooldown(60);
    setNotice(`We sent a 6-digit code to ${email.trim().toLowerCase()}. It works for 10 minutes.`);
  }

  async function checkCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await verifyEmail(email, code, name);
    setBusy(false);
    if (res.ok) done(); else setError(res.error ?? "That code did not work.");
  }

  if (loading) return <p className="text-center text-muted">Loading</p>;

  if (session) {
    const label = session.kind === "guest" ? "Guest" : session.name || session.email;
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="font-display text-3xl font-medium">{label}</p>
        {session.email && <p className="text-sm text-muted">{session.email}{session.verified ? " \u00b7 verified" : ""}</p>}
        {session.kind === "email" && !session.verified && (
          <p className="max-w-sm text-xs leading-relaxed text-muted">This email was never checked, so your order history is hidden. Sign out and sign in again with Google or an emailed code.</p>
        )}
        <div className="mt-4 flex flex-wrap justify-center gap-4">
          <Link href="/shop" className="btn btn-primary">{site.cart.continue}</Link>
          <button type="button" className="btn btn-outline" onClick={() => void signOut()}>Sign out</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {methods.google && <GoogleButton onCredential={(c) => void onGoogle(c)} />}
      {methods.google && methods.email && (
        <div className="flex items-center gap-4" aria-hidden="true">
          <span className="h-px flex-1 bg-champagne-300/60" /><span className="eyebrow !text-[0.6rem]">or</span><span className="h-px flex-1 bg-champagne-300/60" />
        </div>
      )}

      {methods.email && step === "email" && (
        <form onSubmit={(e) => void sendCode(e)} className="flex flex-col gap-6">
          <p className="eyebrow text-center">{site.auth.emailTitle}</p>
          <div>
            <label htmlFor="auth-name" className="field-label">Name (optional)</label>
            <input id="auth-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div>
            <label htmlFor="auth-email" className="field-label">Email</label>
            <input id="auth-email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Sending" : "Email me a code"}</button>
          <p className="text-center text-xs leading-relaxed text-muted">We email a 6-digit code to prove the address is yours. No password to remember.</p>
        </form>
      )}

      {methods.email && step === "code" && (
        <form onSubmit={(e) => void checkCode(e)} className="flex flex-col gap-6">
          <p className="eyebrow text-center">Enter your code</p>
          {notice && <p role="status" className="text-center text-sm text-muted">{notice}</p>}
          <div>
            <label htmlFor="auth-code" className="field-label">6-digit code</label>
            <input
              id="auth-code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" autoFocus
              className="field text-center font-mono text-2xl tracking-[0.5em]" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || code.length !== 6}>{busy ? "Checking" : "Sign in"}</button>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[0.2em]">
            <button type="button" className="text-champagne-700 underline underline-offset-4 disabled:text-muted disabled:no-underline" disabled={busy || cooldown > 0} onClick={() => void sendCode()}>
              {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
            </button>
            <button type="button" className="text-muted underline underline-offset-4" onClick={() => { setStep("email"); setError(""); setNotice(""); }}>Use a different email</button>
          </div>
        </form>
      )}

      {!methods.email && !methods.google && <p className="text-center text-sm text-muted">Sign-in is not available yet. You can still shop as a guest.</p>}
      {!methods.email && methods.google && <p className="text-center text-xs text-muted">Email sign-in is not available yet. Use Google or continue as a guest.</p>}

      {error && <p role="alert" className="text-center text-sm text-red-800">{error}</p>}
      <button type="button" className="text-center text-xs uppercase tracking-[0.3em] text-champagne-700 underline underline-offset-8" disabled={busy} onClick={() => void guest()}>
        {site.auth.guestLabel}
      </button>
    </div>
  );
}
