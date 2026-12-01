import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { logActivity } from "@/lib/activity";
import { isOverlayFrequency } from "@/lib/banners";
import { getSettings, saveSettings } from "@/lib/store";
import type { Banner } from "@/lib/types";
import { parseBanners } from "@/lib/validate";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

const withoutRevenue = (list: Banner[]) => list.map(({ adRevenueNGN: _private, ...b }) => b);

/**
 * Saves the ads and nothing else: banners, plus (owner only) the master ads switch and the overlay frequency.
 * Staff with the banners permission use this, so they never touch payment details, delivery fees or other settings.
 * Staff also cannot see what an advertiser paid, and cannot add or change HTML ad code.
 */
export async function PUT(req: Request) {
  const denied = await requireAdmin(req, "banners");
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { banners?: unknown; ads?: { enabled?: unknown; overlayFrequency?: unknown } } | null;
  const session = await getAdminSession();
  const staff = session?.role === "staff";
  try {
    const current = await getSettings();

    // Staff may reuse ad code that is already saved, but not write new code.
    if (staff && Array.isArray(body?.banners)) {
      for (const raw of body.banners as Record<string, unknown>[]) {
        const known = current.banners.find((x) => x.id === raw?.id);
        if (raw?.mode === "html") {
          if (!known?.html) return json({ error: "Only the owner can add ad code. Use a picture and a link instead." }, 403);
          raw.html = known.html;
        }
      }
    }

    const parsed = parseBanners(body?.banners ?? []);
    if (!parsed.ok) return json({ error: parsed.error }, 400);

    // What an advertiser paid is private. Staff never see it, so keep the saved amount and ignore anything sent.
    const banners: Banner[] = staff
      ? parsed.value.map(({ adRevenueNGN: _sent, ...b }): Banner => {
          const kept = current.banners.find((x) => x.id === b.id)?.adRevenueNGN;
          return kept === undefined ? b : { ...b, adRevenueNGN: kept };
        })
      : parsed.value;

    const next = { ...current, banners };
    if (!staff && body?.ads) {
      if (typeof body.ads.enabled === "boolean") next.adsEnabled = body.ads.enabled;
      if (isOverlayFrequency(body.ads.overlayFrequency)) next.overlayFrequency = body.ads.overlayFrequency;
    }
    await saveSettings(next);
    if (staff && session) await logActivity(session.name, "Updated ads and promotions", `${banners.length} ads`);
    return json({ banners: staff ? withoutRevenue(banners) : banners, ads: { enabled: next.adsEnabled, overlayFrequency: next.overlayFrequency } });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not save." }, 500);
  }
}
