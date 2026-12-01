import "server-only";
import { getDb, readDoc, writeDoc } from "./storage";

/** A short record of what staff did, so the owner can see changes. Newest first when read. Never blocks the action it records. */

export interface Activity { at: string; by: string; action: string; detail: string }

const MAX_KEPT = 300;
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

const clip = (s: string, n: number) => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n); // eslint-disable-line no-control-regex

export async function logActivity(by: string, action: string, detail = ""): Promise<void> {
  try {
    const row: Activity = { at: new Date().toISOString(), by: clip(by, 40), action: clip(action, 60), detail: clip(detail, 200) };
    const db = await getDb();
    if (db) {
      await db.prepare("INSERT INTO activity (at, by_name, action, detail) VALUES (?, ?, ?, ?)").bind(row.at, row.by, row.action, row.detail).run();
      if (Math.random() < 0.02) await db.prepare("DELETE FROM activity WHERE id NOT IN (SELECT id FROM activity ORDER BY id DESC LIMIT ?)").bind(MAX_KEPT).run();
      return;
    }
    await locked(async () => {
      const doc = await readDoc<{ items: Activity[] }>("activity", () => ({ items: [] }));
      await writeDoc("activity", { items: [row, ...doc.items].slice(0, MAX_KEPT) });
    });
  } catch { /* a log problem must never stop real work */ }
}

export async function recentActivity(limit = 100): Promise<Activity[]> {
  const db = await getDb();
  if (db) {
    const r = await db.prepare("SELECT at, by_name, action, detail FROM activity ORDER BY id DESC LIMIT ?").bind(limit).all<{ at: string; by_name: string; action: string; detail: string }>();
    return (r.results ?? []).map((x) => ({ at: x.at, by: x.by_name, action: x.action, detail: x.detail }));
  }
  return (await readDoc<{ items: Activity[] }>("activity", () => ({ items: [] }))).items.slice(0, limit);
}
