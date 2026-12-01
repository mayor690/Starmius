import { NextResponse } from "next/server";
import { pictureBySlug } from "@/lib/order-images";
import { listOrdersByEmail } from "@/lib/orders";
import { getSession, verifiedEmail } from "@/lib/session";

/**
 * Signed-in customers only. Returns the orders placed with the customer's email address, but only once that address is
 * proven: Google verified it, or the customer entered the code we emailed. Guests and older unchecked sign-ins get nothing.
 */
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const s = await getSession();
  const email = verifiedEmail(s);
  if (!email) return json({ error: "Sign in with Google or an emailed code to see all your orders." }, 401);
  const [orders, pic] = await Promise.all([listOrdersByEmail(email), pictureBySlug()]);
  return json({
    orders: orders.map((o) => ({
      ref: o.ref, at: o.at, method: o.method, payment: o.status, status: o.fulfilment.status, updatedAt: o.fulfilment.at,
      ...(o.fulfilment.note ? { note: o.fulfilment.note } : {}),
      token: o.token, amountNGN: o.amountNGN, amountUSD: o.amountUSD,
      items: o.items.map((i) => ({ name: i.name, qty: i.qty, image: pic(i.slug) })),
    })),
  });
}
