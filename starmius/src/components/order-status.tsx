"use client";

import { useCallback, useEffect, useState } from "react";
import { rememberOrder } from "@/lib/my-orders";
import { useCatalog } from "./catalog-provider";
import { ItemThumbs } from "./item-thumbs";
import type { Fulfilment } from "@/lib/orders";

interface Status { ref: string; method: string; payment: "pending" | "paid" | "cancelled"; status: Fulfilment; at: string; paidAt?: string; updatedAt: string; note?: string; items?: { name: string; qty: number; image?: string }[] }

const STEPS = ["Order received", "Payment confirmed", "Preparing your order", "On its way", "Delivered"];

/** How far the order has got, as an index into STEPS. -1 means cancelled. */
function reached(s: Status): number {
  if (s.status === "cancelled" || s.payment === "cancelled") return -1;
  switch (s.status) {
    case "pending": return 0;
    case "confirmed": return 1;
    case "packing": return 2;
    case "shipped":
    case "ready_for_pickup": return 3;
    case "delivered": return 4;
  }
}

const HEADLINE: Record<Fulfilment, { title: string; body: string }> = {
  pending: { title: "Waiting for payment confirmation", body: "We have your order. We will confirm it here and on WhatsApp as soon as your payment is verified." },
  confirmed: { title: "Order confirmed", body: "Your payment is confirmed. We are getting your order ready." },
  packing: { title: "We are preparing your order", body: "Your package is being packed with care." },
  shipped: { title: "Your order is on its way", body: "Your package has been sent. Keep your phone close for the delivery call." },
  ready_for_pickup: { title: "Ready for pickup", body: "Your package is ready. Message us on WhatsApp to arrange your pickup." },
  delivered: { title: "Delivered", body: "Your order has been delivered. Thank you for choosing Starmius." },
  cancelled: { title: "Order cancelled", body: "This order was cancelled. Contact us on WhatsApp if this is a surprise." },
};

const time = (iso: string) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });

export function OrderStatus({ reference }: { reference: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");
  const [checked, setChecked] = useState<Date | null>(null);
  const { whatsappBase } = useCatalog();

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/status?ref=${encodeURIComponent(reference)}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { order?: Status; error?: string };
      if (res.ok && data.order) { setStatus(data.order); setMessage(""); rememberOrder(data.order.ref); }
      else setMessage(data.error ?? "We could not check your order just now.");
    } catch { setMessage("We could not check your order just now. We will keep trying."); }
    setChecked(new Date());
  }, [reference]);

  useEffect(() => { void load(); }, [load]);
  const done = status ? status.status === "delivered" || status.status === "cancelled" : false;
  // Updates appear by themselves: check again every 15 seconds while the page is open, and when the tab comes back.
  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 15_000);
    const onVisible = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", onVisible); };
  }, [done, load]);

  if (!status) {
    return (
      <div className="w-full text-center text-sm text-muted" role="status">
        {!message && <div className="mx-auto mb-5 h-28 max-w-md animate-pulse border border-champagne-300/40 bg-ivory-100 motion-reduce:animate-none" aria-hidden="true" />}
        <p>{message || "Checking your order"}</p>
        <button type="button" className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-champagne-700 underline underline-offset-4" onClick={() => void load()}>Check again</button>
      </div>
    );
  }

  const at = reached(status);
  const head = HEADLINE[status.status];
  return (
    <section aria-label="Order status" className="w-full border border-champagne-300/60 bg-ivory-50 p-6 text-left sm:p-8">
      <p className="eyebrow">Order {status.ref}</p>
      <div aria-live="polite">
        <h2 className="mt-3 font-display text-3xl font-medium">{head.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{head.body}</p>
        {status.note && <p className="mt-4 border-l-2 border-champagne-500 pl-4 text-sm">{status.note}</p>}
      </div>

      {status.items && status.items.length > 0 && (
        <div className="mt-6 flex items-center gap-4 border-y border-champagne-300/40 py-4">
          <ItemThumbs items={status.items} size={60} />
          <p className="min-w-0 text-sm leading-snug text-muted">{status.items.map((i) => `${i.name}${i.qty > 1 ? ` x ${i.qty}` : ""}`).join(", ")}</p>
        </div>
      )}

      {at >= 0 && (
        <ol className="mt-8 flex flex-col">
          {STEPS.map((label, i) => {
            const state = i < at ? "done" : i === at ? "now" : "next";
            const text = i === 3 && status.status === "ready_for_pickup" ? "Ready for pickup" : label;
            return (
              <li key={label} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    className={`grid size-6 shrink-0 place-items-center rounded-full border text-[0.65rem] ${
                      state === "done" ? "border-champagne-700 bg-champagne-700 text-ivory-50"
                      : state === "now" ? "border-champagne-700 bg-ivory-50 text-champagne-700 motion-safe:animate-pulse"
                      : "border-champagne-300 text-champagne-500"
                    }`}
                  >
                    {state === "done" ? <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 6.5 5 9.5 10 3" /></svg> : i + 1}
                  </span>
                  {i < STEPS.length - 1 && <span className={`my-1 w-px grow ${i < at ? "bg-champagne-700" : "bg-champagne-300/60"}`} style={{ minHeight: "1.5rem" }} />}
                </div>
                <div className="pb-5">
                  <p className={`text-sm ${state === "next" ? "text-muted" : "font-medium"}`}>{text}{state === "now" && <span className="sr-only"> (current step)</span>}</p>
                  {i === 0 && <p className="text-xs text-muted">{time(status.at)}</p>}
                  {i === 1 && status.paidAt && state !== "next" && <p className="text-xs text-muted">{time(status.paidAt)}</p>}
                  {i === at && i > 1 && <p className="text-xs text-muted">{time(status.updatedAt)}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {whatsappBase && (
        <a
          href={`${whatsappBase}?text=${encodeURIComponent(`Hello Starmius, I have a question about order ${status.ref}.`)}`}
          target="_blank" rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 items-center text-xs font-medium uppercase tracking-[0.2em] text-champagne-700 underline underline-offset-4"
        >
          Question about this order? Message us on WhatsApp
        </a>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span>{done ? "This order is complete." : "This page updates by itself."}{checked ? ` Checked ${checked.toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", timeStyle: "short" })}.` : ""}</span>
        {!done && <button type="button" className="font-medium uppercase tracking-[0.2em] text-champagne-700 underline underline-offset-4" onClick={() => void load()}>Refresh now</button>}
      </div>
    </section>
  );
}
