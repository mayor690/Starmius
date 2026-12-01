"use client";

import Link from "next/link";
import { useState } from "react";
import { summary, type SavedAddress } from "@/lib/address-book";
import { useAuth } from "./auth-provider";
import { useAddressBook } from "./use-address-book";

/** Account page: the delivery details saved for next time. Rename, choose the default, or delete. */
export function SavedAddresses() {
  const { session, loading } = useAuth();
  const verified = session?.verified === true;
  const book = useAddressBook(verified);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);

  if (loading || !book.ready) return null;

  const ordered = [...book.list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  function startRename(a: SavedAddress) { setEditing(a.id); setName(a.label); }
  async function finishRename(id: string) {
    const label = name.trim().slice(0, 30);
    if (label) await book.rename(id, label);
    setEditing(null);
  }

  return (
    <section aria-labelledby="saved-title" className="mx-auto mt-24 max-w-2xl">
      <h2 id="saved-title" className="font-display text-4xl font-medium">Saved delivery details</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {verified
          ? "Kept on your account, so checkout is ready on any device. Add one at checkout by ticking \"Save these details for next time\"."
          : <>Kept on this device only. <span className="text-ink">Sign in with Google or an emailed code</span> to use them on every device.</>}
      </p>

      {!ordered.length && (
        <div className="mt-8 border border-champagne-300/60 bg-ivory-50 p-8 text-center">
          <p className="text-muted">Nothing saved yet. Your details are remembered after your next order.</p>
          <Link href="/shop" className="btn btn-outline mt-6">Start shopping</Link>
        </div>
      )}

      <ul className="mt-8 flex flex-col gap-4">
        {ordered.map((a) => (
          <li key={a.id} className="border border-champagne-300/60 bg-ivory-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {editing === a.id ? (
                <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); void finishRename(a.id); }}>
                  <div>
                    <label htmlFor={`rn-${a.id}`} className="field-label">Name</label>
                    <input id={`rn-${a.id}`} className="field" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
                  </div>
                  <button type="submit" className="min-h-11 px-2 text-xs font-medium uppercase tracking-[0.2em] text-champagne-700 underline underline-offset-4">Save</button>
                  <button type="button" className="min-h-11 px-2 text-xs uppercase tracking-[0.2em] text-muted" onClick={() => setEditing(null)}>Cancel</button>
                </form>
              ) : (
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-700">{a.label}</p>
              )}
              {a.isDefault && <span className="bg-champagne-200 px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.15em] text-champagne-700">Default</span>}
            </div>
            <p className="mt-3 font-medium">{a.fullName}</p>
            <p className="text-sm leading-snug text-muted">{summary(a)}</p>
            <p className="text-xs text-muted">{a.phone}{a.email ? ` \u00b7 ${a.email}` : ""}</p>
            <div className="mt-4 flex flex-wrap gap-x-6 text-xs font-medium uppercase tracking-[0.2em]">
              {!a.isDefault && <button type="button" className="min-h-11 text-champagne-700 underline underline-offset-4" onClick={() => void book.makeDefault(a.id)}>Make default</button>}
              <button type="button" className="min-h-11 text-champagne-700 underline underline-offset-4" onClick={() => startRename(a)}>Rename</button>
              <button type="button" className="min-h-11 text-red-800" onClick={() => { if (window.confirm(`Delete "${a.label}"?`)) void book.remove(a.id); }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      {ordered.length > 0 && (
        <div className="mt-8 text-xs text-muted">
          {confirmAll ? (
            <span className="flex flex-wrap items-center gap-4">
              Remove every saved address{verified ? " from this device and your account" : " from this device"}?
              <button type="button" className="min-h-11 font-medium uppercase tracking-[0.2em] text-red-800 underline underline-offset-4" onClick={() => { void book.clearAll(); setConfirmAll(false); }}>Yes, remove all</button>
              <button type="button" className="min-h-11 uppercase tracking-[0.2em]" onClick={() => setConfirmAll(false)}>Keep them</button>
            </span>
          ) : (
            <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setConfirmAll(true)}>Delete all my saved details</button>
          )}
        </div>
      )}
    </section>
  );
}
