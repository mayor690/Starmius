import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSettings, saveSettings } from "@/lib/store";
import { parseSettings } from "@/lib/validate";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

/**
 * Owner only: contact details, payments, delivery and the rest of the settings.
 * Banners and the ads switches have their own screen and save route, so this one keeps them exactly as they are.
 * That way saving settings can never overwrite ads that were edited in the meantime.
 */
export async function PUT(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const parsed = parseSettings(await req.json().catch(() => null));
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const current = await getSettings();
    const next = { ...parsed.value, banners: current.banners, adsEnabled: current.adsEnabled, overlayFrequency: current.overlayFrequency };
    await saveSettings(next);
    return json({ settings: next });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not save." }, 500);
  }
}
