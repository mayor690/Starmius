"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isSponsored } from "@/lib/banners";
import { trackBanner } from "@/lib/track";
import type { Banner } from "@/lib/types";
import { AdFrame } from "./ad-frame";

const QUIET_PAGES = ["/checkout", "/cart", "/account", "/admin"];

/** One bottom ad: a picture with a link, or ad code in an isolated frame. Counts a view once it is half on screen. */
export function BottomUnit({ banner, className = "", preview = false }: { banner: Banner; className?: string; preview?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [closed, setClosed] = useState(false);
  const sponsored = isSponsored(banner);
  const height = banner.heightPx ?? 90;
  const closeKey = `starmius:bottom-closed:${banner.id}`;

  useEffect(() => {
    if (preview || !banner.sticky) return;
    try { if (sessionStorage.getItem(closeKey)) setClosed(true); } catch { /* storage unavailable */ }
  }, [banner.sticky, closeKey, preview]);

  useEffect(() => {
    const el = ref.current;
    if (preview || !el || closed) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { trackBanner("imp", banner.id); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [banner.id, closed, preview]);

  if (closed) return null;
  const label = sponsored ? (banner.advertiser ? `Sponsored by ${banner.advertiser}` : "Sponsored") : "Promotion";
  const external = Boolean(banner.ctaHref?.startsWith("https://"));
  const onClick = preview ? (e: React.MouseEvent) => e.preventDefault() : () => trackBanner("clk", banner.id);

  const picture = banner.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={banner.image} alt={banner.title} className="mx-auto h-auto w-auto max-w-full object-contain" style={{ maxHeight: height }} />
  ) : null;

  const content = banner.mode === "html" && banner.html ? (
    <AdFrame html={banner.html} height={height} title={banner.title} />
  ) : banner.ctaHref && picture ? (
    external
      ? <a href={banner.ctaHref} target="_blank" rel={`noopener noreferrer${sponsored ? " sponsored" : ""}`} onClick={onClick} className="block">{picture}</a>
      : <Link href={banner.ctaHref} onClick={onClick} className="block">{picture}</Link>
  ) : picture;

  const sticky = banner.sticky && !preview;
  return (
    <aside
      ref={ref}
      aria-label={`${sponsored ? "Sponsored" : "Promotion"}: ${banner.title}`}
      className={`${sticky ? "fixed inset-x-0 bottom-0 z-40 border-t border-champagne-400/60 bg-ivory-50/95 shadow-[0_-12px_30px_-18px_rgba(13,12,11,0.5)] backdrop-blur" : "border-t border-champagne-300/40 bg-ivory-100/60"} ${className}`}
    >
      <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-2 px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="text-[0.62rem] uppercase tracking-[0.25em] text-muted">{label}</p>
        <div className="w-full">{content}</div>
        {sticky && (
          <button type="button" aria-label="Close this ad" className="absolute right-2 top-1 grid size-11 place-items-center text-muted hover:text-ink"
            onClick={() => { setClosed(true); try { sessionStorage.setItem(closeKey, "1"); } catch { /* storage unavailable */ } }}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </div>
    </aside>
  );
}

/** The bottom ad for each screen size. The highest-priority live ad that targets that screen wins. */
export function BottomBanner({ mobile, desktop }: { mobile?: Banner; desktop?: Banner }) {
  const pathname = usePathname();
  if (QUIET_PAGES.some((p) => pathname.startsWith(p))) return null;
  if (mobile && desktop && mobile.id === desktop.id) return <BottomUnit banner={mobile} />;
  return (
    <>
      {mobile && <BottomUnit banner={mobile} className="md:hidden" />}
      {desktop && <BottomUnit banner={desktop} className="hidden md:block" />}
    </>
  );
}
