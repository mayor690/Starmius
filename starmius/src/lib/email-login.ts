import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { sendLoginCode } from "./email";
import { getDb, readDoc, writeDoc } from "./storage";

/**
 * One-time sign-in codes sent by email. Proving you can read the email is what makes an email sign-in trustworthy.
 * Only a hash of the code is stored. A code lasts 10 minutes, allows 5 guesses, and works once.
 */

const TTL_MS = 10 * 60_000;
const RESEND_MS = 60_000;
const MAX_ATTEMPTS = 5;
const DOC = "login-codes";

interface Row { codeHash: string; exp: number; attempts: number; sentAt: number }
type LocalFile = Record<string, Row>;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}
const hmac = (label: string, value: string) => createHmac("sha256", secret()).update(`${label}:${value}`).digest("hex");
const keyFor = (email: string) => hmac("login-key", email).slice(0, 40);
const hashFor = (key: string, code: string) => hmac("login-code", `${key}:${code}`);

/** Six digits, chosen without bias. */
function newCode(): string {
  const buf = new Uint32Array(1);
  const limit = 4_294_000_000; // largest multiple of 1,000,000 below 2^32
  do crypto.getRandomValues(buf); while ((buf[0] ?? limit) >= limit);
  return String((buf[0] ?? 0) % 1_000_000).padStart(6, "0");
}

let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export type StartResult = { ok: true } | { ok: false; error: string; status: 429 | 502 };

export async function startEmailLogin(email: string, name?: string): Promise<StartResult> {
  const key = keyFor(email);
  const now = Date.now();
  const code = newCode();
  const row: Row = { codeHash: hashFor(key, code), exp: now + TTL_MS, attempts: 0, sentAt: now };

  const db = await getDb();
  if (db) {
    const prev = await db.prepare("SELECT sent_at FROM login_codes WHERE key = ?").bind(key).first<{ sent_at: number }>();
    if (prev && now - prev.sent_at < RESEND_MS) return { ok: false, status: 429, error: "A code was just sent. Please wait a minute before asking for another." };
    await db.prepare("INSERT INTO login_codes (key, code_hash, exp, attempts, sent_at) VALUES (?, ?, ?, 0, ?) ON CONFLICT(key) DO UPDATE SET code_hash = excluded.code_hash, exp = excluded.exp, attempts = 0, sent_at = excluded.sent_at")
      .bind(key, row.codeHash, row.exp, row.sentAt).run();
    // Tidy up old codes now and then.
    if (Math.random() < 0.05) await db.prepare("DELETE FROM login_codes WHERE exp < ?").bind(now - 3_600_000).run().catch(() => undefined);
  } else {
    const wait = await locked(async () => {
      const f = await readDoc<LocalFile>(DOC, () => ({}));
      const prev = f[key];
      if (prev && now - prev.sentAt < RESEND_MS) return true;
      for (const [k, v] of Object.entries(f)) if (v.exp < now - 3_600_000) delete f[k];
      f[key] = row;
      await writeDoc(DOC, f);
      return false;
    });
    if (wait) return { ok: false, status: 429, error: "A code was just sent. Please wait a minute before asking for another." };
  }

  try {
    await sendLoginCode(email, code, name);
  } catch (e) {
    console.error("Sign-in email failed:", e instanceof Error ? e.message : "unknown");
    return { ok: false, status: 502, error: "We could not send the email just now. Please try again in a moment." };
  }
  return { ok: true };
}

export type VerifyResult = { ok: true } | { ok: false; error: string };
const BAD = "That code is not right, or it has expired. Check the latest email, or ask for a new code.";

export async function verifyEmailLogin(email: string, code: string): Promise<VerifyResult> {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "Enter the 6 digits from the email." };
  const key = keyFor(email);
  const now = Date.now();
  const expected = hashFor(key, code);
  const same = (stored: string) => {
    const a = Buffer.from(stored);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  const db = await getDb();
  if (db) {
    // Count the guess first, in one step, so many parallel guesses still stop at the limit.
    const r = (await db.prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE key = ? AND attempts < ? AND exp > ?").bind(key, MAX_ATTEMPTS, now).run()) as { meta?: { changes?: number } };
    if ((r.meta?.changes ?? 0) < 1) return { ok: false, error: BAD };
    const row = await db.prepare("SELECT code_hash FROM login_codes WHERE key = ?").bind(key).first<{ code_hash: string }>();
    if (!row || !same(row.code_hash)) return { ok: false, error: BAD };
    await db.prepare("DELETE FROM login_codes WHERE key = ?").bind(key).run();
    return { ok: true };
  }

  return locked(async () => {
    const f = await readDoc<LocalFile>(DOC, () => ({}));
    const row = f[key];
    if (!row || row.exp <= now || row.attempts >= MAX_ATTEMPTS) return { ok: false, error: BAD } as const;
    row.attempts += 1;
    if (!same(row.codeHash)) { await writeDoc(DOC, f); return { ok: false, error: BAD } as const; }
    delete f[key];
    await writeDoc(DOC, f);
    return { ok: true } as const;
  });
}
