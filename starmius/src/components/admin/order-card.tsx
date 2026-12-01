"use client";

import { useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { CopyButton } from "@/components/copy-button";
import { ItemThumbs } from "@/components/item-thumbs";
import { methodLabel, notifyLink, receivedLabel, STATUS_LABEL, totalLabel } from "@/lib/order-labels";
import type { Fulfilment, Order } from "@/lib/orders";

const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });
const STEPS: Fulfilment[] = ["confirmed", "packing", "shipped", "ready_for_pickup", "delivered"];

/** One order. A paid order gets the delivery status buttons, so the customer's tracking page follows along. */
export function OrderCard({ order: o, owner, onChange, onMatch, onCancel }: {
  order: Order; owner: boolean; onChange: (o: Order) => void; onMatch: (o: Order) => void; onCancel: (o: Order) => void;
}) {
  const [note, setNote] = useState(o.fulfilment.note ?? "");
  const [busy, setBusy] = useState<Fulfilment | null>(null);
  const [error, setError] = useState("");

  async function setStatus(status: Fulfilment) {
    setBusy(status); setError("");
    try {
      const r = await adminApi<{ order: Order }>("/api/admin/orders", "POST", { action: "status", ref: o.ref, status, note });
      onChange(r.order);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update."); }
    setBusy(null);
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const pending = o.status === "pending";
  const paid = o.status === "paid";

  return (
    <li className="border border-champagne-300/60 bg-ivory-50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-3 font-mono text-lg">{o.ref} <CopyButton text={o.ref} /></p>
          <p className="text-xs text-muted">{when(o.at)} &middot; {methodLabel(o)}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl tabular-nums">{paid ? receivedLabel(o) : totalLabel(o)}</p>
          <p className={`text-xs font-medium uppercase tracking-[0.2em] ${paid ? "text-emerald-800" : o.status === "cancelled" ? "text-red-800" : "text-champagne-700"}`}>{STATUS_LABEL[o.fulfilment.status]}</p>
        </div>
      </div>

      <p className="mt-3 text-sm">{o.customer.fullName} &middot; {o.customer.phone} &middot; {o.customer.city}, {o.customer.state}</p>
      <div className="mt-3 flex items-center gap-3">
        <ItemThumbs items={o.items} size={52} max={5} />
        <p className="min-w-0 text-xs leading-snug text-muted">{o.items.map((i) => `${i.name} x ${i.qty}`).join(", ")}</p>
      </div>
      {(o.senderName || o.customerRef) && (
        <p className="mt-1 break-all text-xs text-muted">{o.senderName ? `Paid from: ${o.senderName}. ` : ""}{o.customerRef ? `${o.method === "bank" ? "Customer's reference" : "Customer's transaction"}: ${o.customerRef}` : ""}</p>
      )}
      {paid && o.paid && (
        <p className="mt-1 break-all text-xs text-muted">{when(o.paid.at)} &middot; {o.method === "bank" ? "bank ref" : o.method === "paystack" ? "Paystack ref" : "tx"} {o.paid.bankRef}{o.paid.by ? ` \u00b7 confirmed by ${o.paid.by}` : ""}</p>
      )}

      {pending && (
        <div className="mt-4 flex gap-6 text-xs font-medium uppercase tracking-[0.2em]">
          <button type="button" className="text-champagne-700 hover:text-ink" onClick={() => onMatch(o)}>Match a payment</button>
          {owner && <button type="button" className="text-red-800" onClick={() => onCancel(o)}>Cancel</button>}
        </div>
      )}

      {paid && (
        <div className="mt-5 border-t border-champagne-300/40 pt-4">
          <p className="eyebrow">Delivery status</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`Delivery status for ${o.ref}`}>
            {STEPS.map((s) => {
              const on = o.fulfilment.status === s;
              return (
                <button
                  key={s} type="button" aria-pressed={on} disabled={busy !== null}
                  onClick={() => void setStatus(s)}
                  className={`min-h-11 border px-3 text-xs font-medium uppercase tracking-[0.15em] transition-colors disabled:opacity-60 ${on ? "border-ink bg-ink text-ivory-50" : "border-champagne-500 text-champagne-700 hover:bg-ivory-100"}`}
                >
                  {busy === s ? "Saving" : STATUS_LABEL[s]}
                </button>
              );
            })}
          </div>
          <label className="mt-4 block text-xs text-muted" htmlFor={`note-${o.ref}`}>Note shown to the customer (optional), sent with the next status you choose</label>
          <input id={`note-${o.ref}`} className="field" maxLength={160} placeholder="e.g. Rider Tunde, 0803 000 0000" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="mt-3 flex flex-wrap items-center gap-5 text-xs font-medium uppercase tracking-[0.2em]">
            <a href={notifyLink(o, origin)} target="_blank" rel="noopener noreferrer" className="text-champagne-700 underline underline-offset-4">Message customer on WhatsApp</a>
            <button type="button" className="text-muted underline underline-offset-4" onClick={() => void setStatus(o.fulfilment.status)}>Save note</button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
        </div>
      )}
    </li>
  );
}
