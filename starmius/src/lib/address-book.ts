import { cleanCustomer } from "./order-message";

/** Delivery details a customer has saved for next time. Pure helpers, safe to use in the browser and on the server. */

export interface SavedAddress {
  id: string;
  label: string;
  isDefault: boolean;
  updatedAt: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  notes: string;
}

export const MAX_ADDRESSES = 5;
export const FIELDS = ["fullName", "email", "phone", "address", "city", "state", "notes"] as const;
const ID = /^[a-z0-9-]{6,40}$/;
const clip = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n); // eslint-disable-line no-control-regex

/** Keeps only valid entries, trims every field, allows one default, and caps the list. */
export function sanitizeAddresses(raw: unknown): SavedAddress[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SavedAddress[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const id = typeof r?.id === "string" ? r.id : "";
    if (!ID.test(id) || seen.has(id)) continue;
    const c = cleanCustomer(r);
    if (!c.fullName || !c.phone || !c.address || !c.city || !c.state) continue;
    const at = typeof r.updatedAt === "string" && !Number.isNaN(Date.parse(r.updatedAt)) ? new Date(r.updatedAt).toISOString() : new Date().toISOString();
    seen.add(id);
    out.push({ id, label: clip(r.label, 30) || "Address", isDefault: r.isDefault === true, updatedAt: at, ...c });
  }
  // When there are too many, the oldest go first, but the default always stays.
  out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const keep = out.find((a) => a.isDefault) ?? out[0];
  const rest = out.filter((a) => a !== keep);
  const trimmed = (keep ? [keep, ...rest.slice(0, MAX_ADDRESSES - 1)] : []).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  // Exactly one default when there is any address.
  const first = trimmed.find((a) => a.isDefault) ?? trimmed[0];
  return trimmed.map((a) => ({ ...a, isDefault: a === first }));
}

/** Combines two lists (for example this device and the account). The newer copy of each address wins. */
export function mergeAddresses(a: SavedAddress[], b: SavedAddress[]): SavedAddress[] {
  const byId = new Map<string, SavedAddress>();
  for (const x of [...a, ...b]) {
    const prev = byId.get(x.id);
    if (!prev || x.updatedAt > prev.updatedAt) byId.set(x.id, x);
  }
  // Prefer the default of the most recently changed list.
  const all = [...byId.values()];
  const newest = all.filter((x) => x.isDefault).sort((p, q) => q.updatedAt.localeCompare(p.updatedAt))[0];
  return sanitizeAddresses(all.map((x) => ({ ...x, isDefault: newest ? x.id === newest.id : x.isDefault })));
}

export function newAddressId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `a-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** The first line of an address for a compact card. */
export const summary = (a: Pick<SavedAddress, "address" | "city" | "state">) => [a.address, a.city, a.state].filter(Boolean).join(", ");
