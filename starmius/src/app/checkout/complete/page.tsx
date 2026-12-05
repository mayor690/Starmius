import type { Metadata } from "next";
import Link from "next/link";
import { checkoutConfig } from "@/data/checkout";
import { ClearCart } from "@/components/clear-cart";
import { WhatsAppNotify } from "@/components/whatsapp-notify";
import { OrderStatus } from "@/components/order-status";
import { savePaystackOrder } from "@/lib/paystack-order";
import { getAllProducts, getShipping, getWhatsappBase } from "@/lib/store";
import type { ShippingConfig } from "@/lib/shipping";
import { recordPaidOrder } from "@/lib/stats";
import type { Product } from "@/lib/types";
import { priceCart } from "@/lib/pricing";
import { buildOrderMessage, cleanCustomer, formatNGN, whatsappUrl } from "@/lib/order-message";

export const metadata: Metadata = { title: "Order status", robots: { index: false } };

type Outcome = "success" | "pending" | "failure";

interface Verified {
  amountNGN: number;
  shippingNGN: number;
  customer: unknown;
  items: { slug: string; qty: number }[];
}

async function verifyPaystack(reference: string): Promise<Verified | null> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: boolean;
      data?: { status?: string; amount?: number; metadata?: { customer?: unknown; shippingNGN?: number; items?: { slug?: string; qty?: number }[] } | null };
    };
    if (data.status !== true || data.data?.status !== "success") return null;
    const items = (data.data.metadata?.items ?? [])
      .filter((i): i is { slug: string; qty: number } => typeof i.slug === "string" && typeof i.qty === "number");
    return { amountNGN: Math.round((data.data.amount ?? 0) / 100), shippingNGN: Number(data.data.metadata?.shippingNGN) || 0, customer: data.data.metadata?.customer, items };
  } catch {
    return null;
  }
}

/** Builds the owner's WhatsApp message from Paystack's own record of the payment. */
function nairaWhatsappUrl(reference: string, v: Verified, catalog: Product[], shipping: ShippingConfig, base: string | null): string | null {
  const priced = priceCart(v.items, catalog, shipping);
  const names = priced.items.map((i) => ({ name: i.product.name, qty: i.qty, total: formatNGN(i.lineNGN) }));
  // Fall back to raw slugs if a product was removed from the catalog after payment.
  const items = names.length ? names : v.items.map((i) => ({ name: catalog.find((p) => p.slug === i.slug)?.name ?? i.slug, qty: i.qty }));
  const message = buildOrderMessage({
    method: "naira",
    reference,
    customer: cleanCustomer(v.customer),
    items,
    // The fee charged at payment time, not today's settings.
    delivery: v.shippingNGN ? formatNGN(v.shippingNGN) : "Free",
    totalPaid: formatNGN(v.amountNGN),
  });
  return whatsappUrl(message, base);
}

export default async function CompletePage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string; method?: string; ref?: string }> }) {
  const q = await searchParams;
  const reference = q.reference ?? q.trxref;

  let outcome: Outcome = "failure";
  let waUrl: string | null = null;
  let paidSlugs: string[] = [];
  if (reference) {
    const verified = await verifyPaystack(reference);
    if (verified) {
      outcome = "success";
      paidSlugs = verified.items.map((i) => i.slug);
      // Counts toward the Stats page. Safe to repeat: each reference is stored once.
      const c = cleanCustomer(verified.customer);
      await recordPaidOrder({ ref: reference, amountNGN: verified.amountNGN, shippingNGN: verified.shippingNGN, state: c.state, city: c.city, items: verified.items }).catch(() => undefined);
      // Keep the order so it can be followed from this page and moved through delivery by the team.
      await savePaystackOrder({ reference, amountNGN: verified.amountNGN, shippingNGN: verified.shippingNGN, customer: verified.customer, items: verified.items }).catch(() => undefined);
      waUrl = nairaWhatsappUrl(reference, verified, await getAllProducts(), await getShipping(), await getWhatsappBase());
    }
  } else if (q.method === "usdc" || q.method === "usdt" || q.method === "bank") outcome = "pending";

  const isBank = outcome === "pending" && q.method === "bank";
  const orderRef = outcome === "pending" && /^STM-[A-Z0-9]{6,14}$/.test(q.ref ?? "") ? q.ref : undefined;
  const copy = isBank ? checkoutConfig.pendingBank : checkoutConfig[outcome];
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-8 px-6 py-32 text-center">
      {outcome === "success" && paidSlugs.length > 0 && <ClearCart slugs={paidSlugs} />}
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full border border-champagne-500 bg-ivory-100 text-champagne-700 shadow-[0_14px_30px_-18px_rgba(107,79,42,0.7)]">
        {outcome === "failure"
          ? <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg>
          : <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500 10 17.500 19 7" /></svg>}
      </span>
      <h1 className="gold-text font-display text-5xl font-medium">{copy.title}</h1>
      <span className="h-px w-12 bg-champagne-500" aria-hidden="true" />
      <p className="leading-relaxed text-muted">{copy.body}</p>
      {reference && outcome === "success" && <p className="text-xs tracking-[0.25em] text-champagne-700">{reference}</p>}
      {(orderRef || (outcome === "success" && reference)) && <OrderStatus reference={(orderRef ?? reference) as string} />}
      {outcome === "success" && waUrl && reference && <WhatsAppNotify url={waUrl} reference={reference} />}
      {outcome === "pending" && <WhatsAppNotify />}
      <Link href={copy.cta.href} className="btn btn-outline">{copy.cta.label}</Link>
    </div>
  );
}
