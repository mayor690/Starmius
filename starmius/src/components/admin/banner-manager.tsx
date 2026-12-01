"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import type { Banner } from "@/lib/types";
import { BannerEditor } from "./banner-editor";

/**
 * Banners and ads for staff who have that permission. It saves only the banners, so nothing else in the settings
 * (payment details, delivery fees, contact) is read or changed from here.
 */
export function BannerManager({ initial }: { initial: Banner[] }) {
  const [banners, setBanners] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const dirty = useMemo(() => JSON.stringify(banners) !== saved, [banners, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await adminApi<{ banners: Banner[] }>("/api/admin/banners", "PUT", { banners });
      setBanners(r.banners);
      setSaved(JSON.stringify(r.banners));
      setNotice("Saved. Changes are live on the shop.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    setBusy(false);
  }

  return (
    <div className="max-w-4xl">
      <h2 className="font-display text-3xl font-medium">Banners and ads</h2>
      <p className="mt-2 text-sm text-muted">Promotions, sponsored ads and the pop-up. Turn one on, set its dates, then save.</p>
      <div className="mt-8"><BannerEditor value={banners} onChange={setBanners} showRevenue={false} /></div>
      <div className="sticky bottom-0 z-10 -mx-6 mt-12 border-t border-champagne-300/60 bg-ivory-50/95 px-6 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button type="button" className="btn btn-primary" disabled={busy || !dirty} onClick={() => void save()}>{busy ? "Saving" : "Save banners"}</button>
          <p role="status" className={`text-sm ${error ? "text-red-800" : dirty ? "text-champagne-700" : "text-muted"}`}>
            {error || (dirty ? "You have unsaved changes." : notice || "All changes saved.")}
          </p>
        </div>
      </div>
    </div>
  );
}
