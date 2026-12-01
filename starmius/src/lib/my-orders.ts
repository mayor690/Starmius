/** Remembers the orders placed from this browser, so customers can find them again without an account. Browser only. */

const KEY = "starmius:my-orders";
const MAX = 20;

export interface Remembered { ref: string; at: string }

export function getRemembered(): Remembered[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter((r): r is Remembered => typeof r?.ref === "string" && typeof r?.at === "string").slice(0, MAX)
      : [];
  } catch { return []; }
}

export function rememberOrder(ref: string): void {
  try {
    const list = getRemembered().filter((r) => r.ref !== ref);
    list.unshift({ ref, at: new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch { /* storage unavailable */ }
}
