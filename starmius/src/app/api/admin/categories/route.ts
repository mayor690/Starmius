import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { logActivity } from "@/lib/activity";
import { getCategories, saveCategories } from "@/lib/store";
import { parseCategories } from "@/lib/validate";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

/** Add, rename and reorder categories. Needs the catalogue permission. Removing one stays with the owner. */
export async function PUT(req: Request) {
  const denied = await requireAdmin(req, "catalogue");
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { categories?: unknown } | null;
  const parsed = parseCategories(body?.categories);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const session = await getAdminSession();
  if (session?.role === "staff") {
    const keep = new Set(parsed.value.map((c) => c.id));
    if ((await getCategories()).some((c) => !keep.has(c.id))) return json({ error: "Only the owner can delete a category." }, 403);
  }
  try {
    await saveCategories(parsed.value);
    if (session?.role === "staff") await logActivity(session.name, "Updated categories", `${parsed.value.length} categories`);
    return json({ categories: parsed.value });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not save." }, 400);
  }
}
