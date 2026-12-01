import { NextResponse } from "next/server";
import { clientIp, sameOrigin } from "@/lib/admin-auth";
import { payments } from "@/data/payments";
import { createOrder, newFulfilment, type Order } from "@/lib/orders";
import { cleanCustomer } from "@/lib/order-message";
import { priceCart, type CartLine } from "@/lib/pricing";
import { getAllProducts, getBank, getShipping, getUsdc } from "@/lib/store";

/**
 * Public. Records a bank transfer or crypto order when the customer confirms on WhatsApp. Amounts are always worked
 * out here from the saved prices and delivery fees, never taken from the browser.
 */

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const REF = /^STM-[A-Z0-9]{6,14}$/;
const EVM_HASH = /^0x[a-fA-F0-9]{64}$/;
const SOL_SIG = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;
const hits = new Map<string, { n: number; start: number }>();

function limited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.start > 3_600_000) {
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { n: 1, start: now });
    return false;
  }
  h.n += 1;
  return h.n > 12;
}

const text = (v: unknown, max: number) =>
  // eslint-disable-next-line no-control-regex
  (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

interface Body { method?: unknown; ref?: unknown; items?: CartLine[]; customer?: unknown; senderName?: unknown; transferRef?: unknown; chainId?: unknown; txHash?: unknown }

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  if (limited(clientIp(req))) return json({ error: "Too many orders from this connection. Please try again later." }, 429);

  const body = (await req.json().catch(() => null)) as Body | null;
  const method = body?.method === "usdc" || body?.method === "usdt" ? body.method : "bank";
  const ref = typeof body?.ref === "string" ? body.ref.trim().toUpperCase() : "";
  if (!REF.test(ref) || !Array.isArray(body?.items) || !body.items.length || body.items.length > 30) return json({ error: "Invalid order." }, 400);

  const customer = cleanCustomer(body.customer);
  if (!customer.fullName || !customer.phone || !customer.address || !customer.city || !customer.state) {
    return json({ error: "Please fill in your name, phone, address, city and state." }, 400);
  }

  let chainName: string | undefined;
  let txHash: string | undefined;
  const token = method === "usdc" ? "USDC" : method === "usdt" ? "USDT" : undefined;
  if (method === "bank") {
    if (!(await getBank()).enabled) return json({ error: "Bank transfer is not available right now." }, 503);
  } else if (token) {
    const usdc = await getUsdc();
    const chain = payments.crypto.chains.find((c) => c.id === body.chainId);
    if (!chain || !chain.enabled || !chain.tokens[token] || usdc.disabledChains.includes(chain.id) || usdc.disabledTokens.includes(token)) {
      return json({ error: `${token} payment is not available on that chain right now.` }, 503);
    }
    txHash = text(body.txHash, 100);
    if (!(chain.family === "evm" ? EVM_HASH.test(txHash) : SOL_SIG.test(txHash))) return json({ error: "Please paste a valid transaction hash for the selected chain." }, 400);
    chainName = chain.name;
  }

  const lines = body.items.filter((l): l is CartLine => typeof l?.slug === "string" && typeof l?.qty === "number");
  const priced = priceCart(lines, await getAllProducts(), await getShipping(), customer.state, customer.city);
  if (priced.unavailable.length || !priced.items.length) return json({ error: "Some items are no longer available. Please check your cart." }, 400);

  const at = new Date().toISOString();
  const order: Order = {
    ref, at, method, status: "pending",
    amountNGN: priced.totalNGN, shippingNGN: priced.shippingNGN, customer,
    ...(token ? { token, chain: chainName, amountUSD: priced.totalUSDC, shippingUSD: priced.shippingUSDC } : {}),
    items: priced.items.map((i) => ({ slug: i.product.slug, name: i.product.name, qty: i.qty, lineNGN: i.lineNGN, ...(token ? { lineUSD: i.lineUSDC } : {}) })),
    ...(text(body.senderName, 100) ? { senderName: text(body.senderName, 100) } : {}),
    ...(txHash ? { customerRef: txHash } : text(body.transferRef, 80) ? { customerRef: text(body.transferRef, 80) } : {}),
    fulfilment: newFulfilment("pending", at),
  };
  try {
    const saved = await createOrder(order);
    return json({
      ref: saved.ref, amountNGN: saved.amountNGN, shippingNGN: saved.shippingNGN, amountUSD: saved.amountUSD, shippingUSD: saved.shippingUSD,
      items: saved.items.map((i) => ({ name: i.name, qty: i.qty, lineNGN: i.lineNGN, lineUSD: i.lineUSD })),
    });
  } catch {
    return json({ error: "We could not record your order. Please try again." }, 500);
  }
}
