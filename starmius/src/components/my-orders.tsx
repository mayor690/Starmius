"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatNGN, formatToken } from "@/lib/format";
import { getRemembered } from "@/lib/my-orders";
import { STATUS_LABEL } from "@/lib/order-labels";
import type { Fulfilment } from "@/lib/orders";
import { useAuth } from "./auth-provider";
import { ItemThumbs } from "./item-thumbs";

interface Row {
  ref: string; at: string; status: Fulfilment; payment: "pending" | "paid" | "cancelled"; method: string;
  items?: { name: string; qty: number; image?: string }[]; total?: string; note?: string;
}
interface Mine { ref: string; at: string; method: string; payment: Row["payment"]; status: Fulfilment; note?: string; token?: "USDC" | "USDT"; amountNGN: number; amountUSD?: number; items: { name: string; qty: number; image?: string }[] }
interface Pub { ref: string; at: string; method: string; payment: Row["payment"]; status: Fulfilment; note?: string; items?: { name: string; qty: number; image?: string }[] }

const when = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium" });
const open = (r: Row) => r.status !== "delivered" && r.status !== "cancelled";
const METHOD: Record<string, string> = { bank: "Bank transfer", paystack: "Card or USSD", usdc: "USDC", usdt: "USDT" };

/** Order history. Google sign-in shows every order made with that email. Everyone sees the orders made on this device. */
export function MyOrders() {
  const { session, loading } = useAuth();
  // Google, or an email proven with a code. Older email sign-ins were never checked, so they only see this device.
  const verified = session?.verified === true;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const out = new Map<string, Row>();
    try {
      if (verified) {
        const res = await fetch("/api/account/orders", { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { orders?: Mine[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? "Could not load your orders.");
        for (const o of data.orders ?? []) {
          out.set(o.ref, {
            ref: o.ref, at: o.at, status: o.status, payment: o.payment, method: o.method, note: o.note, items: o.items,
            total: o.token ? formatToken(o.amountUSD ?? 0, o.token) : formatNGN(o.amountNGN),
          });
        }
      }
      const device = getRemembered().map((r) => r.ref).filter((r) => !out.has(r));
      if (device.length) {
        const res = await fetch(`/api/orders/status?refs=${encodeURIComponent(device.join(","))}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { orders?: Pub[] };
        for (const o of data.orders ?? []) out.set(o.ref, { ref: o.ref, at: o.at, status: o.status, payment: o.payment, method: o.method, note: o.note, items: o.items });
      }
      setRows([...out.values()].sort((a, b) => b.at.localeCompare(a.at)));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your orders.");
      setRows((cur) => cur ?? []);
    }
  }, [verified]);

  useEffect(() => { if (!loading) void load(); }, [loading, load]);
  // Keeps statuses fresh while the page is open.
  useEffect(() => {
    if (loading) return;
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000);
    return () => window.clearInterval(t);
  }, [loading, load]);

  const active = useMemo(() => (rows ?? []).filter(open), [rows]);
  const past = useMemo(() => (rows ?? []).filter((r) => !open(r)), [rows]);

  if (loading || rows === null) {
    return (
      <section aria-label="My orders" aria-busy="true" className="mx-auto mt-24 max-w-2xl">
        <div className="h-9 w-48 animate-pulse bg-ivory-200 motion-reduce:animate-none" />
        <div className="mt-8 flex flex-col gap-4">
          {[0, 1].map((n) => <div key={n} className="h-36 animate-pulse border border-champagne-300/40 bg-ivory-100 motion-reduce:animate-none" />)}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="orders-title" className="mx-auto mt-24 max-w-2xl">
      <h2 id="orders-title" className="font-display text-4xl font-medium">My orders</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {verified
          ? "Every order made with your verified email, on any device."
          : "Orders placed from this device. Sign in with Google or an emailed code to see your full history on any device."}
      </p>
      {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}

      {!rows.length && !error && (
        <div className="mt-10 border border-champagne-300/60 bg-ivory-50 p-8 text-center">
          <p className="text-muted">No orders yet.</p>
          <Link href="/shop" className="btn btn-outline mt-6">Start shopping</Link>
        </div>
      )}

      {active.length > 0 && <Group title="In progress" rows={active} />}
      {past.length > 0 && <Group title="Past orders" rows={past} />}

      <p className="mt-10 text-xs text-muted">Have an order reference from a message or receipt? <Link href="/track" className="text-champagne-700 underline underline-offset-4">Track it here</Link>.</p>
    </section>
  );
}

function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="mt-10">
      <h3 className="eyebrow">{title} ({rows.length})</h3>
      <ul className="mt-4 flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.ref} className="border border-champagne-300/60 bg-ivory-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-base">{r.ref}</p>
                <p className="text-xs text-muted">{when(r.at)} &middot; {METHOD[r.method] ?? r.method}</p>
              </div>
              <span className={`border px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.2em] ${
                r.status === "delivered" ? "border-emerald-800/40 text-emerald-900"
                : r.status === "cancelled" ? "border-red-800/40 text-red-900"
                : "border-champagne-500 text-champagne-700"}`}>{STATUS_LABEL[r.status]}</span>
            </div>
            {r.items && r.items.length > 0 && (
              <div className="mt-4 flex items-center gap-4">
                <ItemThumbs items={r.items} size={56} />
                <p className="min-w-0 text-sm leading-snug text-muted">{r.items.map((i) => `${i.name}${i.qty > 1 ? ` x ${i.qty}` : ""}`).join(", ")}</p>
              </div>
            )}
            {r.note && <p className="mt-2 border-l-2 border-champagne-500 pl-3 text-sm">{r.note}</p>}
            <div className="mt-4 flex items-center justify-between gap-4">
              {r.total ? <p className="font-display text-xl tabular-nums">{r.total}</p> : <span />}
              <Link href={`/track?ref=${encodeURIComponent(r.ref)}`} className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-700 underline underline-offset-4">Track order</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
