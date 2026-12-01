import { NextResponse } from "next/server";
import { listOrdersByEmail } from "@/lib/orders";
import { getSession } from "@/lib/session";

/**
 * Signed-in customers only. Returns the orders placed with the email address of a Google-verified account.
 * Email-only sign-in is not verified, so it never unlocks order history on the server.
 */
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const s = await getSession();
  if (!s || s.kind !== "google" || !s.email) return json({ error: "Sign in with Google to see all your orders." }, 401);
  const orders = await listOrdersByEmail(s.email);
  return json({
    orders: orders.map((o) => ({
      ref: o.ref, at: o.at, method: o.method, payment: o.status, status: o.fulfilment.status, updatedAt: o.fulfilment.at,
      ...(o.fulfilment.note ? { note: o.fulfilment.note } : {}),
      token: o.token, amountNGN: o.amountNGN, amountUSD: o.amountUSD,
      items: o.items.map((i) => ({ name: i.name, qty: i.qty })),
    })),
  });
}
