"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mergeAddresses, newAddressId, sanitizeAddresses, type SavedAddress } from "@/lib/address-book";

const KEY = "starmius:addresses";

function loadLocal(): SavedAddress[] {
  try { return sanitizeAddresses(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return []; }
}
function saveLocal(list: SavedAddress[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage unavailable */ }
}
/** Used on sign-out, so a shared computer does not keep someone else's address. */
export function clearLocalAddresses(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

async function put(list: SavedAddress[]): Promise<void> {
  await fetch("/api/account/addresses", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addresses: list }), keepalive: true });
}

export type AddressFields = Omit<SavedAddress, "id" | "updatedAt" | "isDefault">;

/**
 * Saved delivery details. Everyone gets them on this device. Customers with a proven email (Google or an emailed code)
 * also get them on every device, kept on their account.
 */
export function useAddressBook(verified: boolean) {
  const [list, setList] = useState<SavedAddress[]>([]);
  const [ready, setReady] = useState(false);
  const latest = useRef<SavedAddress[]>([]);

  const apply = useCallback((next: SavedAddress[]) => { latest.current = next; setList(next); saveLocal(next); }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let merged = loadLocal();
      if (verified) {
        try {
          const res = await fetch("/api/account/addresses", { cache: "no-store" });
          if (res.ok) {
            const server = sanitizeAddresses(((await res.json()) as { addresses?: unknown }).addresses);
            merged = mergeAddresses(merged, server);
            // Move anything saved on this device up to the account.
            if (JSON.stringify(merged) !== JSON.stringify(server)) await put(merged).catch(() => undefined);
          }
        } catch { /* offline: this device's list is used */ }
      }
      if (cancelled) return;
      apply(merged);
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, [verified, apply]);

  const commit = useCallback(async (next: SavedAddress[]) => {
    const clean = sanitizeAddresses(next);
    apply(clean);
    if (verified) await put(clean).catch(() => undefined);
    return clean;
  }, [apply, verified]);

  /** Adds an address, or updates it when `id` is given. */
  const save = useCallback((fields: AddressFields, opts: { id?: string; makeDefault?: boolean } = {}) => {
    const id = opts.id ?? newAddressId();
    const rest = latest.current.filter((a) => a.id !== id);
    const makeDefault = opts.makeDefault ?? (rest.length === 0 || latest.current.find((a) => a.id === id)?.isDefault === true);
    const entry: SavedAddress = { ...fields, id, isDefault: makeDefault, updatedAt: new Date().toISOString() };
    const others = makeDefault ? rest.map((a) => ({ ...a, isDefault: false })) : rest;
    // Past the limit, the oldest address that is not the default makes room.
    return commit([entry, ...others]).then(() => id);
  }, [commit]);

  const remove = useCallback((id: string) => commit(latest.current.filter((a) => a.id !== id)), [commit]);
  const makeDefault = useCallback((id: string) => commit(latest.current.map((a) => ({ ...a, isDefault: a.id === id, updatedAt: a.id === id ? new Date().toISOString() : a.updatedAt }))), [commit]);
  const rename = useCallback((id: string, label: string) => commit(latest.current.map((a) => (a.id === id ? { ...a, label, updatedAt: new Date().toISOString() } : a))), [commit]);

  const clearAll = useCallback(async () => {
    apply([]);
    clearLocalAddresses();
    if (verified) await fetch("/api/account/addresses", { method: "DELETE" }).catch(() => undefined);
  }, [apply, verified]);

  return { list, ready, save, remove, makeDefault, rename, clearAll };
}
