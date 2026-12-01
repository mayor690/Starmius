import { NextResponse } from "next/server";
import { clientIp } from "@/lib/admin-auth";
import { publicStatus } from "@/lib/orders";

/** Public. Tells a customer where their order is. Only the status comes back, never personal details. */

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const REF = /^[A-Za-z0-9_-]{6,64}$/;
const hits = new Map<string, { n: number; start: number }>();

function limited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.start > 60_000) {
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { n: 1, start: now });
    return false;
  }
  h.n += 1;
  return h.n > 40;
}

export async function GET(req: Request) {
  if (limited(clientIp(req))) return json({ error: "Please slow down and try again in a minute." }, 429);
  const ref = (new URL(req.url).searchParams.get("ref") ?? "").trim();
  if (!REF.test(ref)) return json({ error: "Enter the order reference from your confirmation." }, 400);
  const s = (await publicStatus(ref)) ?? (await publicStatus(ref.toUpperCase()));
  return s ? json({ order: s }) : json({ error: "We could not find that order yet. If you just paid, wait a moment and try again." }, 404);
}
