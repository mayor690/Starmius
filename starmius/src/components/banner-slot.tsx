import { getActiveBanners, getOverlayFrequency } from "@/lib/store";
import type { Banner, BannerDevice, BannerPlacement } from "@/lib/types";
import { BannerPopup } from "./banner-popup";
import { BottomBanner } from "./bottom-banner";
import { TopBar } from "./top-bar";
import { TrackedBanner } from "./tracked-banner";

const forDevice = (b: Banner, d: Exclude<BannerDevice, "all">) => (b.device ?? "all") === "all" || b.device === d;

/**
 * Renders the live banners for one place on the storefront. Order follows the priority set in the dashboard.
 * Header: all live ones take turns. Overlay: the first one. Bottom: the first one for each screen size.
 */
export async function BannerSlot({ placement, className = "" }: { placement: BannerPlacement; className?: string }) {
  const list = (await getActiveBanners()).filter((b) => b.placement === placement);
  if (!list.length) return null;

  if (placement === "popup") return <BannerPopup banner={list[0] as Banner} frequency={await getOverlayFrequency()} />;
  if (placement === "top") return <TopBar banners={list} />;
  if (placement === "bottom") return <BottomBanner mobile={list.find((b) => forDevice(b, "mobile"))} desktop={list.find((b) => forDevice(b, "desktop"))} />;

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      {list.map((b) => <TrackedBanner key={b.id} banner={b} />)}
    </div>
  );
}
