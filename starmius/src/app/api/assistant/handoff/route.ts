import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { bumpHandoff } from "@/lib/assistant-usage";

export const dynamic = "force-dynamic";

const seen = new Map<string, number>();

/** Counts a tap on "Talk to a person". A number only, no details. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  if (now - (seen.get(ip) ?? 0) < 5000) return new NextResponse(null, { status: 204 });
  seen.set(ip, now);
  if (seen.size > 5000) seen.clear();
  await bumpHandoff().catch(() => undefined);
  return new NextResponse(null, { status: 204 });
}
