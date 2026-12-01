import "server-only";
import { createHmac } from "node:crypto";
import { sanitizeAddresses, type SavedAddress } from "./address-book";
import { getDb, readDoc, writeDoc } from "./storage";

/** Saved delivery details for customers whose email is proven. Filed under a scrambled form of the email, never the email itself. */

const DOC = "saved-addresses";
type LocalFile = Record<string, { data: SavedAddress[]; updated: number }>;

function keyFor(email: string): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", s).update(`addresses:${email.trim().toLowerCase()}`).digest("hex").slice(0, 48);
}

let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export async function getAddresses(email: string): Promise<SavedAddress[]> {
  const key = keyFor(email);
  const db = await getDb();
  if (db) {
    const row = await db.prepare("SELECT data FROM saved_addresses WHERE key = ?").bind(key).first<{ data: string }>();
    return row ? sanitizeAddresses(JSON.parse(row.data)) : [];
  }
  return sanitizeAddresses((await readDoc<LocalFile>(DOC, () => ({})))[key]?.data);
}

export async function saveAddresses(email: string, list: SavedAddress[]): Promise<void> {
  const key = keyFor(email);
  const db = await getDb();
  if (db) {
    if (!list.length) { await db.prepare("DELETE FROM saved_addresses WHERE key = ?").bind(key).run(); return; }
    await db.prepare("INSERT INTO saved_addresses (key, data, updated) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated = excluded.updated")
      .bind(key, JSON.stringify(list), Date.now()).run();
    return;
  }
  await locked(async () => {
    const f = await readDoc<LocalFile>(DOC, () => ({}));
    if (list.length) f[key] = { data: list, updated: Date.now() }; else delete f[key];
    await writeDoc(DOC, f);
  });
}
