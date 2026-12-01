"use client";

import Link from "next/link";
import { summary, type SavedAddress } from "@/lib/address-book";

/** "Deliver to": the saved addresses as cards, plus a card for a different address. */
export function AddressPicker({ list, choice, onChoose }: { list: SavedAddress[]; choice: string; onChoose: (id: string) => void }) {
  const ordered = [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  return (
    <div className="sm:col-span-2" role="radiogroup" aria-label="Deliver to">
      <div className="grid gap-3 sm:grid-cols-2">
        {ordered.map((a) => {
          const on = choice === a.id;
          return (
            <label key={a.id} className={`relative flex cursor-pointer flex-col gap-1 border bg-ivory-50 p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-champagne-600 ${on ? "border-champagne-600 ring-1 ring-champagne-600" : "border-champagne-300/60 hover:border-champagne-500"}`}>
              <input type="radio" name="deliverTo" value={a.id} checked={on} onChange={() => onChoose(a.id)} className="sr-only" />
              <span className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-700">{a.label}</span>
                {a.isDefault && <span className="bg-champagne-200 px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.15em] text-champagne-700">Default</span>}
              </span>
              <span className="font-medium">{a.fullName}</span>
              <span className="text-sm leading-snug text-muted">{summary(a)}</span>
              <span className="text-xs text-muted">{a.phone}</span>
            </label>
          );
        })}
        <label className={`flex min-h-24 cursor-pointer items-center gap-3 border border-dashed p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-champagne-600 ${choice === "new" ? "border-champagne-600 bg-ivory-100 ring-1 ring-champagne-600" : "border-champagne-500/70 hover:bg-ivory-100"}`}>
          <input type="radio" name="deliverTo" value="new" checked={choice === "new"} onChange={() => onChoose("new")} className="sr-only" />
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border border-champagne-600 text-lg leading-none text-champagne-700">+</span>
          <span className="text-sm font-medium">Deliver somewhere else</span>
        </label>
      </div>
    </div>
  );
}

export type SaveChoice = "new" | "update";

/** Under the form: save these details for next time, with a name, or update the address that was picked. */
export function SaveControls({ enabled, onEnabled, label, onLabel, picked, changed, mode, onMode, verified, atLimit }: {
  enabled: boolean; onEnabled: (v: boolean) => void; label: string; onLabel: (v: string) => void;
  picked: SavedAddress | undefined; changed: boolean; mode: SaveChoice; onMode: (m: SaveChoice) => void; verified: boolean; atLimit: boolean;
}) {
  // A saved address that was not touched needs nothing more.
  if (picked && !changed) return null;
  const canNew = !atLimit || mode === "update";
  return (
    <div className="sm:col-span-2 flex flex-col gap-4 border-t border-champagne-300/40 pt-6">
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-4 accent-[#6b4f2a]" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} />
        <span>
          <span className="font-medium">Save these details for next time</span>
          <span className="mt-1 block text-xs leading-relaxed text-muted">
            {verified
              ? "Kept on your account, so they are ready on any device."
              : <>Kept on this device only. <Link href="/account?next=/checkout" className="text-champagne-700 underline underline-offset-4">Sign in</Link> to keep them on every device.</>}
          </span>
        </span>
      </label>

      {enabled && picked && changed && (
        <div className="flex flex-wrap gap-x-8 gap-y-2 pl-7 text-sm" role="radiogroup" aria-label="How to save">
          <label className="flex items-center gap-2"><input type="radio" name="saveMode" className="accent-[#6b4f2a]" checked={mode === "update"} onChange={() => onMode("update")} />Update &quot;{picked.label}&quot;</label>
          <label className={`flex items-center gap-2 ${canNew ? "" : "opacity-50"}`}><input type="radio" name="saveMode" className="accent-[#6b4f2a]" disabled={!canNew} checked={mode === "new"} onChange={() => onMode("new")} />Save as a new address</label>
        </div>
      )}

      {enabled && (!picked || mode === "new") && (
        <div className="pl-7">
          {atLimit && !picked && <p className="text-xs text-muted">You already have 5 saved addresses. The oldest will be replaced.</p>}
          <label htmlFor="addr-label" className="field-label">Name this address</label>
          <input id="addr-label" className="field max-w-xs" maxLength={30} value={label} onChange={(e) => onLabel(e.target.value)} placeholder="Home, Office..." />
        </div>
      )}
    </div>
  );
}
