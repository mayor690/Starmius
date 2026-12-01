"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { adminApi } from "@/lib/admin-api";
import { isCrypto, notifyLink, receivedLabel, totalLabel } from "@/lib/order-labels";
import type { Order } from "@/lib/orders";
import { OrderCard } from "./order-card";

type Filter = "waiting" | "progress" | "delivered" | "cancelled" | "all";

/** Orders and payments. Match a payment to an order, then move the order through delivery. */
export function OrdersPanel({ onPending, owner }: { onPending: (n: number) => void; owner: boolean }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("waiting");
  const [ref, setRef] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const r = await adminApi<{ orders: Order[] }>("/api/admin/orders", "GET");
      setOrders(r.orders);
      onPending(r.orders.filter((o) => o.status === "pending").length);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load orders."); }
  }, [onPending]);
  useEffect(() => { void load(); }, [load]);
  // New orders appear without a refresh, so whoever is on the desk sees them quickly.
  useEffect(() => {
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 20_000);
    return () => window.clearInterval(t);
  }, [load]);

  const list = orders ?? [];
  const groups = useMemo(() => ({
    waiting: list.filter((o) => o.status === "pending"),
    progress: list.filter((o) => o.status === "paid" && o.fulfilment.status !== "delivered"),
    delivered: list.filter((o) => o.fulfilment.status === "delivered"),
    cancelled: list.filter((o) => o.status === "cancelled"),
    all: list,
  }), [list]);

  const pending = groups.waiting;
  const match = useMemo(() => pending.find((o) => o.ref === ref.trim().toUpperCase()), [pending, ref]);
  const crypto = match ? isCrypto(match) : false;
  // No reference yet? Show waiting orders with the same amount, so an alert can be matched in one tap.
  const sameAmount = useMemo(() => {
    const n = Number(amount);
    if (ref.trim() || !(n > 0)) return [];
    return pending.filter((o) => (isCrypto(o) ? Math.abs((o.amountUSD ?? 0) - n) < 0.005 : o.amountNGN === n));
  }, [pending, amount, ref]);

  function fill(o: Order) {
    setRef(o.ref); setAmount(isCrypto(o) ? String(o.amountUSD ?? "") : String(o.amountNGN)); setDone(null); setFormError("");
    document.getElementById("alert-box")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function replace(next: Order) {
    setOrders((cur) => (cur ?? []).map((o) => (o.ref === next.ref ? next : o)));
  }

  async function receive(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setFormError(""); setDone(null);
    try {
      const r = await adminApi<{ order: Order }>("/api/admin/orders", "POST", { action: "receive", ref, reference, received: Number(amount), force });
      setDone(r.order); setRef(""); setAmount(""); setReference(""); setForce(false);
      await load();
    } catch (err) { setFormError(err instanceof Error ? err.message : "Could not save."); }
    setBusy(false);
  }

  async function cancel(o: Order) {
    if (!window.confirm(`Cancel ${o.ref} from ${o.customer.fullName}? Do this only if they will not pay.`)) return;
    try { await adminApi("/api/admin/orders", "POST", { action: "cancel", ref: o.ref }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not cancel."); }
  }

  if (error && !orders) return <p role="alert" className="text-sm text-red-800">{error}</p>;
  if (!orders) return <p className="text-muted">Loading orders</p>;

  const TABS: { id: Filter; label: string }[] = [
    { id: "waiting", label: "Waiting for payment" }, { id: "progress", label: "In progress" },
    { id: "delivered", label: "Delivered" }, { id: "cancelled", label: "Cancelled" }, { id: "all", label: "All" },
  ];
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium">Orders and payments</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">Refreshes by itself every 20 seconds. When a bank alert or a crypto transfer reaches you, match it below. Each bank reference or transaction hash can only be used once. Then move the order along, and the customer sees it on their tracking page.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => void load()}>Refresh</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}

      <form id="alert-box" onSubmit={receive} className="border border-champagne-300/60 bg-ivory-50 p-6">
        <h3 className="font-display text-2xl font-medium">Confirm a payment</h3>
        <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="br-ref">Order reference</label>
            <input id="br-ref" required className="field font-mono" placeholder="STM-XXXXXXXX" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} autoComplete="off" spellCheck={false} />
          </div>
          <div>
            <label className="field-label" htmlFor="br-amt">{crypto ? `Amount that arrived (${match?.token ?? "USD"})` : "Amount that arrived (NGN)"}</label>
            <input id="br-amt" required type="number" min={crypto ? 0.01 : 1} step={crypto ? 0.01 : 1} className="field" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="br-bank">{crypto ? "Transaction hash" : "Bank reference or session ID"}</label>
            <input id="br-bank" required minLength={4} maxLength={100} className="field font-mono" value={reference} onChange={(e) => setReference(e.target.value.trim())} autoComplete="off" spellCheck={false} />
          </div>
        </div>
        {match && <p className="mt-4 text-sm text-champagne-700">Matches {match.customer.fullName}, {match.customer.city}, {match.customer.state}. Order total {totalLabel(match)} by {match.method === "bank" ? "bank transfer" : `${match.token} on ${match.chain}`}.</p>}
        {ref && !match && ref.trim().length >= 6 && <p className="mt-4 text-sm text-muted">No waiting order has this reference.</p>}
        {sameAmount.length > 0 && (
          <div className="mt-4 text-sm">
            <p className="text-muted">Waiting orders for this amount:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sameAmount.map((o) => (
                <button key={o.ref} type="button" className="border border-champagne-500 px-3 py-2 text-left hover:bg-ivory-100" onClick={() => setRef(o.ref)}>
                  <span className="font-mono">{o.ref}</span> <span className="text-muted">{o.customer.fullName}, {o.customer.state}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {owner ? (
          <label className="mt-4 flex items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-[#6b4f2a]" checked={force} onChange={(e) => setForce(e.target.checked)} />
            Accept a different amount from the order total
          </label>
        ) : (
          <p className="mt-4 text-xs text-muted">The amount must match the order total. If it does not, ask the owner.</p>
        )}
        {formError && <p role="alert" className="mt-4 text-sm text-red-800">{formError}</p>}
        {done && (
          <div role="status" className="mt-4 border border-emerald-800/30 bg-emerald-50 p-4 text-sm">
            <p className="font-medium">{done.ref} confirmed ({receivedLabel(done)}). The customer&apos;s page now shows Order confirmed, and it counts as a sale on the Stats page.</p>
            <a href={notifyLink(done, origin)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-medium text-champagne-700 underline underline-offset-4">Tell {done.customer.fullName.split(/\s+/)[0] || "the customer"} on WhatsApp</a>
          </div>
        )}
        <button type="submit" className="btn btn-primary mt-6" disabled={busy}>{busy ? "Saving" : "Confirm payment"}</button>
      </form>

      <section aria-label="Orders">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Order filter">
          {TABS.map((t) => (
            <button
              key={t.id} type="button" role="tab" aria-selected={filter === t.id}
              onClick={() => setFilter(t.id)}
              className={`min-h-11 border px-3 text-xs font-medium uppercase tracking-[0.15em] ${filter === t.id ? "border-ink bg-ink text-ivory-50" : "border-champagne-300 text-champagne-700 hover:bg-ivory-100"}`}
            >
              {t.label} ({groups[t.id].length})
            </button>
          ))}
        </div>
        <ul className="mt-5 flex flex-col gap-4">
          {groups[filter].map((o) => <OrderCard key={`${o.ref}-${o.fulfilment.at}`} order={o} owner={owner} onChange={replace} onMatch={fill} onCancel={cancel} />)}
          {!groups[filter].length && <li className="text-sm text-muted">Nothing here yet.</li>}
        </ul>
      </section>
    </div>
  );
}
