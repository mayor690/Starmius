import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { logActivity } from "@/lib/activity";
import { pictureBySlug } from "@/lib/order-images";
import { cancelOrder, listOrders, markReceived, setFulfilment, SETTABLE, type Fulfilment } from "@/lib/orders";
import { recordPaidOrder } from "@/lib/stats";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Owner and payments staff both work here. Cancelling and accepting a different amount stay with the owner. */
export async function GET(req: Request) {
  const denied = await requireAdmin(req, "orders");
  if (denied) return denied;
  const [orders, pic] = await Promise.all([listOrders(), pictureBySlug()]);
  return json({ orders: orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i, image: pic(i.slug) })) })) });
}

interface Body { action?: unknown; ref?: unknown; reference?: unknown; received?: unknown; force?: unknown; status?: unknown; note?: unknown }

export async function POST(req: Request) {
  const denied = await requireAdmin(req, "orders");
  if (denied) return denied;
  const session = await getAdminSession();
  const owner = session?.role === "owner";
  const by = session?.name ?? "Unknown";
  const b = (await req.json().catch(() => null)) as Body | null;
  const ref = typeof b?.ref === "string" ? b.ref.trim().toUpperCase() : "";
  if (!ref) return json({ error: "Enter the order reference." }, 400);

  try {
    if (b?.action === "cancel") {
      if (!owner) return json({ error: "Only the owner can cancel an order." }, 403);
      const r = await cancelOrder(ref, by);
      return r.ok ? json({ order: r.value }) : json({ error: r.error }, 400);
    }

    if (b?.action === "status") {
      const status = b.status as Fulfilment;
      if (!SETTABLE.includes(status)) return json({ error: "Unknown delivery status." }, 400);
      const r = await setFulfilment({ ref, status, note: typeof b.note === "string" ? b.note : undefined, by });
      if (r.ok && !owner) await logActivity(by, "Updated delivery", `${ref}: ${status.replace(/_/g, " ")}`);
      return r.ok ? json({ order: r.value }) : json({ error: r.error }, 400);
    }

    if (b?.action !== "receive") return json({ error: "Unknown action." }, 400);
    const r = await markReceived({
      ref,
      reference: typeof b.reference === "string" ? b.reference : "",
      received: Number(b.received),
      force: owner && b.force === true,
      by,
    });
    if (!r.ok) return json({ error: r.error }, 400);
    if (!owner) await logActivity(by, "Confirmed a payment", ref);

    // Counts as a sale on the Stats page. Safe to repeat: each reference is stored once.
    const o = r.value;
    const crypto = o.method === "usdc" || o.method === "usdt";
    await recordPaidOrder({
      ref: o.ref, method: o.method, amountNGN: o.paid?.receivedNGN ?? o.amountNGN, shippingNGN: o.shippingNGN,
      ...(crypto ? { amountUSD: o.paid?.receivedUSD ?? o.amountUSD } : {}),
      state: o.customer.state, city: o.customer.city, items: o.items.map((i) => ({ slug: i.slug, qty: i.qty })), at: o.paid?.at,
    }).catch(() => undefined);
    return json({ order: o });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not save." }, 500);
  }
}
