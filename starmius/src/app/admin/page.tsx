import { redirect } from "next/navigation";
import { AdminApp } from "@/components/admin/admin-app";
import { getAdminSession } from "@/lib/admin-auth";
import { getRawProducts, getCategories, getSettings } from "@/lib/store";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  if (session.role === "staff") {
    // Staff receive only what their permissions need. Settings, payment details and stats are never sent to their browser.
    const can = (p: "orders" | "catalogue" | "banners") => session.perms.includes(p);
    const [products, categories, settings] = await Promise.all([
      can("catalogue") ? getRawProducts() : Promise.resolve([]),
      can("catalogue") ? getCategories() : Promise.resolve([]),
      can("banners") ? getSettings() : Promise.resolve(null),
    ]);
    return (
      <AdminApp role="staff" perms={session.perms} who={session.name} initialProducts={products} initialCategories={categories}
        initialSettings={null} initialBanners={(settings?.banners ?? []).map(({ adRevenueNGN: _private, ...b }) => b)}
        initialAds={{ enabled: settings?.adsEnabled ?? true, overlayFrequency: settings?.overlayFrequency ?? "24h" }} paystackConfigured={false} geminiConfigured={false} />
    );
  }

  const [products, categories, settings] = await Promise.all([getRawProducts(), getCategories(), getSettings()]);
  return (
    <AdminApp role="owner" perms={session.perms} who="Owner" initialProducts={products} initialCategories={categories} initialSettings={settings}
      initialBanners={settings.banners} initialAds={{ enabled: settings.adsEnabled, overlayFrequency: settings.overlayFrequency }} paystackConfigured={Boolean(process.env.PAYSTACK_SECRET_KEY)} geminiConfigured={Boolean(process.env.GEMINI_API_KEY)} />
  );
}
