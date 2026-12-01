import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { sanitizeAddresses } from "@/lib/address-book";
import { getAddresses, saveAddresses } from "@/lib/addresses";
import { getSession, verifiedEmail } from "@/lib/session";

/** Signed-in customers with a proven email only. Each person can only ever reach their own saved details. */
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function who(): Promise<string | null> {
  return verifiedEmail(await getSession());
}

export async function GET() {
  const email = await who();
  if (!email) return json({ error: "Sign in to use saved details on every device." }, 401);
  return json({ addresses: await getAddresses(email) });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const email = await who();
  if (!email) return json({ error: "Sign in to use saved details on every device." }, 401);
  const body = (await req.json().catch(() => null)) as { addresses?: unknown } | null;
  const list = sanitizeAddresses(body?.addresses);
  await saveAddresses(email, list);
  return json({ addresses: list });
}

/** Removes every saved address for this account. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const email = await who();
  if (!email) return json({ error: "Sign in first." }, 401);
  await saveAddresses(email, []);
  return json({ addresses: [] });
}
