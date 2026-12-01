import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { recentActivity } from "@/lib/activity";

/** Owner only. What staff have done recently. */
export async function GET(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json({ activity: await recentActivity(100) }, { headers: { "Cache-Control": "no-store" } });
}
