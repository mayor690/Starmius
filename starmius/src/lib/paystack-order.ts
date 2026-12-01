import "server-only";
import { createOrder, newFulfilment } from "./orders";
import { cleanCustomer } from "./order-message";
import { priceCart } from "./pricing";
import { getAllProducts, getShipping } from "./store";

/**
 * Keeps a record of a paid Paystack order, so the customer can follow it and the team can move it through delivery.
 * Safe to call again: each reference is stored once. Only call it after the payment is verified.
 */
export async function savePaystackOrder(o: { reference: string; amountNGN: number; shippingNGN: number; customer: unknown; items: { slug: string; qty: number }[]; paidAt?: string }): Promise<void> {
  if (!o.reference || !(o.amountNGN > 0)) return;
  const customer = cleanCustomer(o.customer);
  const priced = priceCart(o.items, await getAllProducts(), await getShipping(), customer.state, customer.city);
  const at = o.paidAt && !Number.isNaN(Date.parse(o.paidAt)) ? new Date(o.paidAt).toISOString() : new Date().toISOString();
  await createOrder({
    ref: o.reference, at, method: "paystack", status: "paid",
    amountNGN: Math.round(o.amountNGN), shippingNGN: Math.round(o.shippingNGN), customer,
    items: priced.items.map((i) => ({ slug: i.product.slug, name: i.product.name, qty: i.qty, lineNGN: i.lineNGN })),
    paid: { at, bankRef: o.reference, receivedNGN: Math.round(o.amountNGN), by: "Paystack" },
    fulfilment: newFulfilment("confirmed", at, "Paystack"),
  });
}
