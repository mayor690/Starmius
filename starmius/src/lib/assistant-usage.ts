import "server-only";
import { getDb, readDoc, writeDoc } from "./storage";
import { lagosToday } from "./banners";

// Counts questions and "talk to a person" taps per day. Counts only: no chat text is stored.

interface Day { asked: number; handoffs: number }
interface Doc { days: Record<string, Day> }

let queue: Promise<unknown> = Promise.resolve();
const locked = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
};
const emptyDoc = (): Doc => ({ days: {} });

function prune(doc: Doc) {
  const keys = Object.keys(doc.days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete doc.days[k];
}

/** Counts one question. Returns false, and counts nothing, once the day's limit is used up. */
export async function bumpAsked(cap: number, day = lagosToday()): Promise<boolean> {
  const db = await getDb();
  if (db) {
    const row = await db
      .prepare("INSERT INTO assistant_usage (day, asked, handoffs) VALUES (?, 1, 0) ON CONFLICT(day) DO UPDATE SET asked = asked + 1 WHERE asked < ? RETURNING asked")
      .bind(day, cap)
      .first<{ asked: number }>();
    return row !== null && row !== undefined;
  }
  return locked(async () => {
    const doc = await readDoc<Doc>("assistant-usage", emptyDoc);
    const d = (doc.days[day] ??= { asked: 0, handoffs: 0 });
    if (d.asked >= cap) return false;
    d.asked += 1;
    prune(doc);
    await writeDoc("assistant-usage", doc);
    return true;
  });
}

export async function bumpHandoff(day = lagosToday()): Promise<void> {
  const db = await getDb();
  if (db) {
    await db
      .prepare("INSERT INTO assistant_usage (day, asked, handoffs) VALUES (?, 0, 1) ON CONFLICT(day) DO UPDATE SET handoffs = handoffs + 1")
      .bind(day)
      .run();
    return;
  }
  await locked(async () => {
    const doc = await readDoc<Doc>("assistant-usage", emptyDoc);
    const d = (doc.days[day] ??= { asked: 0, handoffs: 0 });
    d.handoffs += 1;
    prune(doc);
    await writeDoc("assistant-usage", doc);
  });
}

export async function usageTotals(from: string, to: string): Promise<{ asked: number; handoffs: number }> {
  const db = await getDb();
  if (db) {
    const row = await db
      .prepare("SELECT COALESCE(SUM(asked),0) AS asked, COALESCE(SUM(handoffs),0) AS handoffs FROM assistant_usage WHERE day >= ? AND day <= ?")
      .bind(from, to)
      .first<{ asked: number; handoffs: number }>();
    return { asked: Number(row?.asked ?? 0), handoffs: Number(row?.handoffs ?? 0) };
  }
  const doc = await readDoc<Doc>("assistant-usage", emptyDoc);
  let asked = 0;
  let handoffs = 0;
  for (const [day, d] of Object.entries(doc.days)) if (day >= from && day <= to) { asked += d.asked; handoffs += d.handoffs; }
  return { asked, handoffs };
}
