"use client";

import { BannerView } from "@/components/banner-view";
import { BottomUnit } from "@/components/bottom-banner";
import { BANNER_DEVICE_LABELS } from "@/lib/banners";
import type { Banner } from "@/lib/types";

/** What visitors will see, drawn the way each place draws it. Links do nothing here. */
export function AdPreview({ banner }: { banner: Banner }) {
  const body =
    banner.placement === "popup" ? (
      <div className="bg-charcoal-950/80 p-6">
        <p className="mb-3 text-center text-[0.62rem] uppercase tracking-[0.25em] text-ivory-200">The homepage is dimmed behind it</p>
        <div className="mx-auto max-w-md shadow-2xl"><BannerView banner={banner} /></div>
      </div>
    ) : banner.placement === "bottom" ? (
      banner.image || banner.html
        ? <BottomUnit banner={{ ...banner, sticky: false }} preview />
        : <p className="bg-ivory-100 px-4 py-8 text-center text-sm text-muted">Add a picture or ad code to see a preview.</p>
    ) : (
      <BannerView banner={banner} />
    );
  return (
    <div>
      <p className="mb-2 text-[0.62rem] font-medium uppercase tracking-[0.25em] text-muted">
        Preview{banner.placement === "bottom" ? ` \u00b7 ${BANNER_DEVICE_LABELS[banner.device ?? "all"]}${banner.sticky ? " \u00b7 stays at the bottom of the screen" : ""}` : ""}
      </p>
      <div className="pointer-events-none overflow-hidden border border-champagne-300/40" aria-label="Preview">{body}</div>
    </div>
  );
}
