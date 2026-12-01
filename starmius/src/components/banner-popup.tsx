"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { OVERLAY_HOURS } from "@/lib/banners";
import { OVERLAY_PREFIX } from "@/lib/overlay";
import type { Banner, OverlayFrequency } from "@/lib/types";
import { trackBanner } from "@/lib/track";
import { BannerView } from "./banner-view";

const fingerprint = (b: Banner) =>
  [b.id, b.title, b.text, b.image, (b.itemImages ?? []).join(","), b.ctaHref].join("|").split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);

/** Has this visitor closed it recently enough that it should stay hidden? */
function recentlyClosed(key: string, frequency: OverlayFrequency): boolean {
  try {
    if (frequency === "session") return sessionStorage.getItem(key) !== null;
    const at = Number(localStorage.getItem(key)) || 0;
    return Date.now() - at < OVERLAY_HOURS[frequency] * 3_600_000;
  } catch { return false; }
}
function markClosed(key: string, frequency: OverlayFrequency): void {
  try {
    if (frequency === "session") sessionStorage.setItem(key, "1");
    else localStorage.setItem(key, String(Date.now()));
  } catch { /* storage unavailable */ }
}

/**
 * The homepage overlay: your own promotion on a dimmed page. It closes with X, Close, Esc or a click outside, and
 * comes back according to the frequency chosen in the dashboard. Signing in makes it show again.
 */
export function BannerPopup({ banner, frequency }: { banner: Banner; frequency: OverlayFrequency }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const key = `${OVERLAY_PREFIX}${fingerprint(banner)}`;
  // Homepage only.
  const quiet = pathname !== "/";

  const close = useCallback(() => {
    setOpen(false);
    markClosed(key, frequency);
  }, [key, frequency]);

  useEffect(() => {
    if (quiet) { setOpen(false); return; }
    if (recentlyClosed(key, frequency)) return;
    const timer = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(timer);
  }, [key, quiet, frequency]);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    trackBanner("imp", banner.id);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, close, banner.id]);

  if (!open || quiet) return null;
  return (
    <div className="popup-backdrop fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-charcoal-950/75 p-4 backdrop-blur-[2px]" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label={banner.title} className="popup-card relative my-auto w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button ref={closeBtn} type="button" onClick={close} aria-label="Close"
          className="absolute right-2 top-2 z-10 grid size-11 place-items-center bg-charcoal-950/70 text-ivory-50 transition-colors hover:bg-charcoal-950">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <BannerView banner={banner} onCta={() => { trackBanner("clk", banner.id); close(); }} />
        <button type="button" onClick={close} className="mt-4 block w-full text-center text-xs uppercase tracking-[0.3em] text-ivory-100 underline-offset-4 hover:underline">
          Close
        </button>
      </div>
    </div>
  );
}
