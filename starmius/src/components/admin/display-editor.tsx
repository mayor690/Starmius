"use client";

import type { SiteSettings } from "@/lib/types";

export function DisplayEditor({ s, onChange }: { s: SiteSettings; onChange: (s: SiteSettings) => void }) {
  return (
    <div className="flex flex-col gap-12">
      <section className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <h3 className="font-display text-2xl font-medium sm:col-span-2">Stock</h3>
        <div>
          <label className="field-label" htmlFor="lowstock">Show &quot;Only N left&quot; at or below</label>
          <input id="lowstock" type="number" min={0} max={1000} className="field" value={s.lowStockThreshold} onChange={(e) => onChange({ ...s, lowStockThreshold: Number(e.target.value) })} />
        </div>
        <p className="self-end text-xs leading-relaxed text-muted">Applies to products with an item count. Set each product&apos;s count under Catalogue, Products. At 0 left, a product shows as out of stock, is dimmed on the shop and cannot be bought.</p>
      </section>

      <section className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <h3 className="font-display text-2xl font-medium sm:col-span-2">Picture carousels</h3>
        <div>
          <label className="field-label" htmlFor="carousel">Seconds between pictures</label>
          <input id="carousel" type="number" min={0} max={30} className="field" value={s.carouselSeconds} onChange={(e) => onChange({ ...s, carouselSeconds: Number(e.target.value) })} />
        </div>
        <p className="self-end text-xs leading-relaxed text-muted">Applies to every carousel: products, hot sale, promo and pop-up cards. Use 2 to 30 seconds, or 0 to turn auto-advance off (the dots still work). It pauses while a visitor hovers over a card.</p>
      </section>
    </div>
  );
}
