import { NextResponse } from "next/server";
import { clientIp, sameOrigin } from "@/lib/admin-auth";
import { startEmailLogin, verifyEmailLogin } from "@/lib/email-login";
import { emailMode } from "@/lib/email";
import { clearSession, getSession, setSession, toPublic } from "@/lib/session";

type Ctx = { params: Promise<{ action: string }> };

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Simple per-connection limits. The email codes also have their own limits per address. */
const hits = new Map<string, { n: number; start: number }>();
function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.start > windowMs) {
    if (hits.size > 5000) hits.clear();
    hits.set(key, { n: 1, start: now });
    return false;
  }
  h.n += 1;
  return h.n > max;
}

const cleanName = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 80) : "") || undefined; // eslint-disable-line no-control-regex

export async function GET(_req: Request, { params }: Ctx) {
  const { action } = await params;
  if (action !== "session") return json({ error: "Not found" }, 404);
  const s = await getSession();
  return json({
    session: s ? toPublic(s) : null,
    // What can be offered on the sign-in screen right now.
    methods: { google: Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID), email: Boolean(process.env.AUTH_SECRET) && emailMode() !== "off" },
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const { action } = await params;
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const ip = clientIp(req);

  try {
    switch (action) {
      case "guest": {
        await setSession({ kind: "guest" });
        return json({ session: { kind: "guest" } });
      }

      // Step 1: email a one-time code. The answer is the same whether or not the address has an account.
      case "email-start": {
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (!EMAIL.test(email) || email.length > 160) return json({ error: "Please enter a valid email." }, 400);
        if (emailMode() === "off") return json({ error: "Email sign-in is not available yet. Please use Google or continue as a guest." }, 503);
        if (limited(`start:${ip}`, 5, 10 * 60_000)) return json({ error: "Too many requests. Please try again in a few minutes." }, 429);
        const r = await startEmailLogin(email, cleanName(body.name));
        return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
      }

      // Step 2: check the code. Only now does the email count as proven.
      case "email-verify": {
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
        if (!EMAIL.test(email)) return json({ error: "Please enter a valid email." }, 400);
        if (limited(`verify:${ip}`, 20, 10 * 60_000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
        const r = await verifyEmailLogin(email, code);
        if (!r.ok) return json({ error: r.error }, 400);
        const name = cleanName(body.name);
        await setSession({ kind: "email", email, name, verified: true });
        return json({ session: { kind: "email", email, name, verified: true } });
      }

      // The old way trusted any typed address, so anyone could pretend to be someone else. It is closed.
      case "email":
        return json({ error: "Please sign in with the code we email you." }, 410);

      case "google": {
        const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
        if (!clientId) return json({ error: "Google sign in is not configured." }, 503);
        if (limited(`google:${ip}`, 30, 10 * 60_000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
        const credential = typeof body.credential === "string" ? body.credential : "";
        if (!credential) return json({ error: "Missing credential." }, 400);

        // Google checks the signature and expiry. We check the token was made for this site and the email is verified.
        const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { cache: "no-store" });
        if (!res.ok) return json({ error: "Google sign in failed." }, 401);
        const info = (await res.json()) as { aud?: string; iss?: string; email?: string; email_verified?: string | boolean; name?: string; picture?: string };
        const issuerOk = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
        const verified = info.email_verified === "true" || info.email_verified === true;
        if (info.aud !== clientId || !issuerOk || !verified || !info.email) return json({ error: "Google sign in failed." }, 401);
        await setSession({ kind: "google", email: info.email.toLowerCase(), name: info.name, picture: info.picture, verified: true });
        return json({ session: { kind: "google", email: info.email.toLowerCase(), name: info.name, picture: info.picture, verified: true } });
      }

      case "logout": {
        await clearSession();
        return json({ session: null });
      }

      default:
        return json({ error: "Not found" }, 404);
    }
  } catch (e) {
    const message = e instanceof Error && e.message.includes("AUTH_SECRET") ? "Sign in is not configured yet." : "Something went wrong. Please try again.";
    return json({ error: message }, 500);
  }
}
