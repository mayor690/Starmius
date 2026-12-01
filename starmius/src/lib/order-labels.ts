import { formatNGN, formatToken } from "./format";
import { whatsappNumber } from "./phone";
import type { Fulfilment, Order } from "./orders";

/** Words and links for orders, shared by the admin screens. Safe to use in the browser. */

export const STATUS_LABEL: Record<Fulfilment, string> = {
  pending: "Waiting for payment",
  confirmed: "Payment confirmed",
  packing: "Preparing",
  shipped: "Shipped",
  ready_for_pickup: "Ready for pickup",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const isCrypto = (o: Pick<Order, "method">) => o.method === "usdc" || o.method === "usdt";

export function methodLabel(o: Order): string {
  if (o.method === "paystack") return "Paystack";
  if (o.method === "bank") return "Bank transfer";
  return `${o.token ?? o.method.toUpperCase()}${o.chain ? ` on ${o.chain}` : ""}`;
}

/** What the customer pays, in the money they chose. */
export function totalLabel(o: Order): string {
  return isCrypto(o) ? formatToken(o.amountUSD ?? 0, o.token ?? "USDC") : formatNGN(o.amountNGN);
}

/** What actually arrived, once the payment is confirmed. */
export function receivedLabel(o: Order): string {
  if (isCrypto(o)) return formatToken(o.paid?.receivedUSD ?? o.amountUSD ?? 0, o.token ?? "USDC");
  return formatNGN(o.paid?.receivedNGN ?? o.amountNGN);
}

export const trackUrl = (origin: string, ref: string) => `${origin}/track?ref=${encodeURIComponent(ref)}`;

/** WhatsApp link that tells the customer where their order is. */
export function notifyLink(o: Order, origin: string): string {
  const first = o.customer.fullName.split(/\s+/)[0] || "there";
  const tail = `You can follow it here: ${trackUrl(origin, o.ref)}`;
  const lines: Record<Fulfilment, string> = {
    pending: `Hello ${first}, we have your order ${o.ref} and are waiting for your payment to reach us. ${tail}`,
    confirmed: `Hello ${first}, we have received your payment of ${receivedLabel(o)} for order ${o.ref}. Thank you! We are getting it ready. ${tail}`,
    packing: `Hello ${first}, your order ${o.ref} is being prepared. ${tail}`,
    shipped: `Hello ${first}, good news: your order ${o.ref} is on its way. ${tail}`,
    ready_for_pickup: `Hello ${first}, your order ${o.ref} is ready for pickup. Reply here and we will arrange it. ${tail}`,
    delivered: `Hello ${first}, your order ${o.ref} has been delivered. Thank you for choosing Starmius! ${tail}`,
    cancelled: `Hello ${first}, your order ${o.ref} has been cancelled. Reply here if you have any questions.`,
  };
  return `https://wa.me/${whatsappNumber(o.customer.phone)}?text=${encodeURIComponent(lines[o.fulfilment.status])}`;
}
