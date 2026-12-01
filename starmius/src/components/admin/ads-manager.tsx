"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { BANNER_TEMPLATES, MAX_BANNERS, OVERLAY_FREQUENCY_LABELS } from "@/lib/banners";
import type { Banner, BannerPlacement, OverlayFrequency } from "@/lib/types";
import { AdCard, statusOf } from "./ad-card";
import { SubTabs, type TabDef } from "./sub-tabs";

export interface AdsState { enabled: boolean; overlayFrequency: OverlayFrequency }
type Group = "top" | "popup" | "bottom" | "pages";

const GROUPS: Record<Group, { label: string; blurb: string; places: BannerPlacement[] }> = {
  top: { label: "Header banner", places: ["top"], blurb: "The slim bar above the header, on every page. Use it for your own promotions or a sponsor. Several live ones take turns, in the order below." },
  popup: { label: "Overlay", places: ["popup"], blurb: "A card that dims the homepage until the visitor closes it. For your own promotions only." },
  bottom: { label: "Bottom banner", places: ["bottom"], blurb: "An ad above the footer, mainly for sponsors and outside advertisers. A picture with a link, or ad code. You can aim it at mobile, desktop or both." },
  pages: { label: "In-page cards", places: ["home", "shop"], blurb: "Large cards on the Home page (under the hero) and the Shop page (above the products)." },
};

let counter = 0;
const newId = (taken: Banner[]) => {
  let id: string;
  do { counter += 1; id = `ad-${Date.now().toString(36)}-${counter}`; } while (taken.some((b) => b.id === id));
  return id;
};

/**
 * Everything about ads and promotions in one place: a master switch, then one tab for each place an ad can show.
 * Within a place, the order of the list is the priority: the first live ad shows first.
 * Owner and staff share this screen. Staff cannot use the master switch, the overlay frequency, ad code or the amounts paid.
 */
export function AdsManager({ initialBanners, initialAds, owner }: { initialBanners: Banner[]; initialAds: AdsState; owner: boolean }) {
  const [banners, setBanners] = useState(initialBanners);
  const [ads, setAds] = useState(initialAds);
  const [group, setGroup] = useState<Group>("top");
  const [saved, setSaved] = useState(() => JSON.stringify({ initialBanners, initialAds }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const dirty = useMemo(() => JSON.stringify({ initialBanners: banners, initialAds: ads }) !== saved, [banners, ads, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const inGroup = (g: Group) => banners.filter((b) => GROUPS[g].places.includes(b.placement));
  const tabs: TabDef<Group>[] = (Object.keys(GROUPS) as Group[]).map((g) => ({ id: g, label: GROUPS[g].label, badge: inGroup(g).filter((b) => statusOf(b).live).length }));
  const list = inGroup(group);

  const patch = (id: string, p: Partial<Banner>) => setBanners((all) => all.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const remove = (id: string) => { if (window.confirm("Delete this ad? This cannot be undone once you save.")) setBanners((all) => all.filter((b) => b.id !== id)); };

  /** Swaps an ad with its neighbour in the same place, which changes its priority. */
  function move(id: string, d: -1 | 1) {
    setBanners((all) => {
      const places = GROUPS[group].places;
      const idxs = all.map((b, i) => (places.includes(b.placement) ? i : -1)).filter((i) => i >= 0);
      const at = idxs.findIndex((i) => all[i]?.id === id);
      const other = idxs[at + d];
      const here = idxs[at];
      if (at < 0 || other === undefined || here === undefined) return all;
      const next = [...all];
      [next[here], next[other]] = [next[other] as Banner, next[here] as Banner];
      return next;
    });
  }

  function add(kind: "own" | "sponsored" | "code") {
    const id = newId(banners);
    let b: Banner;
    if (group === "top") {
      b = kind === "sponsored"
        ? { id, type: "ad", placement: "top", tone: "ivory", active: false, sponsored: true, title: "Sponsored message", advertiser: "", ctaLabel: "Learn more", ctaHref: "https://" }
        : { id, ...BANNER_TEMPLATES.hot_sale, placement: "top", sponsored: false, title: "Hot sale on now", text: "Selected favourites for a limited time.", ctaLabel: "Shop the sale" };
    } else if (group === "popup") {
      b = { id, ...BANNER_TEMPLATES.hot_sale, placement: "popup", sponsored: false, title: "Something special is on", text: "A short line that makes people want to look.", ctaLabel: "Shop now" };
    } else if (group === "bottom") {
      b = { id, type: "ad", placement: "bottom", tone: "ivory", active: false, sponsored: true, mode: kind === "code" ? "html" : "image", device: "all", heightPx: 90, title: kind === "code" ? "Ad code" : "Sponsored picture", advertiser: "", ctaHref: kind === "code" ? "" : "https://" };
    } else {
      const t = kind === "sponsored" ? BANNER_TEMPLATES.ad : kind === "code" ? BANNER_TEMPLATES.promo : BANNER_TEMPLATES.hot_sale;
      b = { id, ...t, sponsored: false };
    }
    setBanners((all) => [...all, b]);
  }

  async function save() {
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await adminApi<{ banners: Banner[]; ads: AdsState }>("/api/admin/banners", "PUT", { banners, ...(owner ? { ads } : {}) });
      setBanners(r.banners);
      setAds(r.ads);
      setSaved(JSON.stringify({ initialBanners: r.banners, initialAds: r.ads }));
      setNotice("Saved. Changes are live on the shop.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    setBusy(false);
  }

  const full = banners.length >= MAX_BANNERS;
  const addLabels: Record<Group, [string, string, string?][]> = {
    top: [["own", "Add my own promotion"], ["sponsored", "Add a sponsored ad"]],
    popup: [["own", "Add an overlay"]],
    bottom: [["sponsored", "Add a picture ad"], ...(owner ? [["code", "Add ad code"] as [string, string]] : [])],
    pages: [["own", "Add a hot sale"], ["code", "Add a promo"], ["sponsored", "Add a featured card"]],
  };

  return (
    <div className="max-w-4xl">
      <h2 className="font-display text-3xl font-medium">Ads and promotions</h2>

      <div className={`mt-6 flex flex-wrap items-center justify-between gap-4 border p-5 ${ads.enabled ? "border-champagne-300/60 bg-ivory-50" : "border-red-800/40 bg-red-50"}`}>
        <div>
          <p className="font-medium">{ads.enabled ? "Ads are on" : "Ads are off"}</p>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            {ads.enabled ? "Every live ad shows to visitors." : "Nothing below shows to visitors, whatever its own status. Nothing is deleted."}
            {!owner && " Only the owner can change this."}
          </p>
        </div>
        <label className={`flex min-h-11 items-center gap-3 text-sm font-medium ${owner ? "cursor-pointer" : "opacity-60"}`}>
          <input type="checkbox" role="switch" className="size-5 accent-[#6b4f2a]" checked={ads.enabled} disabled={!owner} onChange={(e) => setAds({ ...ads, enabled: e.target.checked })} />
          {ads.enabled ? "On" : "Off"}
        </label>
      </div>

      <div className="mt-8"><SubTabs tabs={tabs} value={group} onChange={setGroup} label="Where ads show" idPrefix="ads" /></div>
      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted">{GROUPS[group].blurb}</p>

      {group === "popup" && (
        <div className="mt-6 grid gap-4 border border-champagne-300/60 bg-ivory-50 p-5 sm:grid-cols-[1fr_1.4fr] sm:items-end">
          <div>
            <label className="field-label" htmlFor="overlay-frequency">How often it shows</label>
            <select id="overlay-frequency" className="field" disabled={!owner} value={ads.overlayFrequency} onChange={(e) => setAds({ ...ads, overlayFrequency: e.target.value as OverlayFrequency })}>
              {(Object.entries(OVERLAY_FREQUENCY_LABELS) as [OverlayFrequency, string][]).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <p className="text-xs leading-relaxed text-muted">Counts from when a visitor closes it. Once per visit means it shows once each time they come back, and again right after they sign in. {!owner && "Only the owner can change this."}</p>
        </div>
      )}

      <ul className="mt-8 flex flex-col gap-8">
        {list.map((b, i) => (
          <AdCard key={b.id} banner={b} rank={i + 1} total={list.length} owner={owner}
            onPatch={(p) => patch(b.id, p)} onMove={(d) => move(b.id, d)} onDelete={() => remove(b.id)} />
        ))}
        {!list.length && <li className="border border-dashed border-champagne-400/70 p-8 text-center text-sm text-muted">No ads here yet. Add one below.</li>}
      </ul>

      <div className="mt-8 flex flex-wrap gap-4">
        {addLabels[group].map(([kind, label]) => (
          <button key={kind} type="button" className="btn btn-outline" disabled={full} onClick={() => add(kind as "own" | "sponsored" | "code")}>{label}</button>
        ))}
      </div>
      {full && <p className="mt-3 text-xs text-muted">You have reached {MAX_BANNERS} ads. Delete one to add another.</p>}

      <div className="sticky bottom-0 z-10 -mx-6 mt-12 border-t border-champagne-300/60 bg-ivory-50/95 px-6 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button type="button" className="btn btn-primary" disabled={busy || !dirty} onClick={() => void save()}>{busy ? "Saving" : "Save ads"}</button>
          <p role="status" className={`text-sm ${error ? "text-red-800" : dirty ? "text-champagne-700" : "text-muted"}`}>
            {error || (dirty ? "You have unsaved changes in Ads and promotions." : notice || "All changes saved.")}
          </p>
        </div>
      </div>
    </div>
  );
}
