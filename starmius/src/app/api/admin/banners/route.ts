import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { logActivity } from "@/lib/activity";
import { getSettings, saveSettings } from "@/lib/store";
import type { Banner } from "@/lib/types";
import { parseBanners } from "@/lib/validate";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Saves the banners and nothing else. Staff with the banners permission use this, so they never touch or even read
 * payment details, delivery fees or any other setting: the rest of the settings are left exactly as they are.
 */
export async function PUT(req: Request) {
  const denied = await requireAdmin(req, "banners");
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { banners?: unknown } | null;
  const parsed = parseBanners(body?.banners ?? []);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const current = await getSettings();
    const s = await getAdminSession();
    // What an advertiser paid is private. Staff never see it, so keep the saved amount and ignore anything sent.
    const banners: Banner[] = s?.role === "staff"
      ? parsed.value.map(({ adRevenueNGN: _sent, ...b }): Banner => {
          const kept = current.banners.find((x) => x.id === b.id)?.adRevenueNGN;
          return kept === undefined ? b : { ...b, adRevenueNGN: kept };
        })
      : parsed.value;
    await saveSettings({ ...current, banners });
    if (s?.role === "staff") await logActivity(s.name, "Updated banners and ads", `${parsed.value.length} banners`);
    // Staff get the list back without the private amounts.
    return json({ banners: s?.role === "staff" ? banners.map(({ adRevenueNGN: _p, ...b }) => b) : banners });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not save." }, 500);
  }
}
