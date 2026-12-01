"use client";

import { BANNER_DEVICE_LABELS, BANNER_TONE_LABELS, BANNER_TYPE_LABELS, HTML_AD_MAX, isSponsored, lagosToday } from "@/lib/banners";
import type { Banner, BannerDevice, BannerTone, BannerType } from "@/lib/types";
import { AdPreview } from "./ad-preview";
import { ImageUploader } from "./image-uploader";
import { UtmHelper } from "./utm-helper";

const entries = <T extends string>(o: Record<T, string>) => Object.entries(o) as [T, string][];

export function statusOf(b: Banner): { text: string; live: boolean } {
  if (!b.active) return { text: "Off", live: false };
  const today = lagosToday();
  if (b.startsAt && today < b.startsAt) return { text: `Scheduled from ${b.startsAt}`, live: false };
  if (b.endsAt && today > b.endsAt) return { text: "Ended", live: false };
  return { text: "Live", live: true };
}

function Field({ id, label, hint, children, wide }: { id: string; label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="field-label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

/** Own promotion or sponsored ad: one switch, so a slot can change hands in a click. */
function KindSwitch({ id, sponsored, onChange }: { id: string; sponsored: boolean; onChange: (s: boolean) => void }) {
  const opt = (on: boolean, label: string) => (
    <label className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center border px-4 text-xs font-medium uppercase tracking-[0.18em] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne-600 ${sponsored === on ? "border-ink bg-ink text-ivory-50" : "border-champagne-400 text-champagne-700 hover:bg-ivory-100"}`}>
      <input type="radio" name={`kind-${id}`} className="sr-only" checked={sponsored === on} onChange={() => onChange(on)} />
      {label}
    </label>
  );
  return <div className="flex max-w-md" role="radiogroup" aria-label="Whose ad is it?">{opt(false, "My own promotion")}{opt(true, "Sponsored ad")}</div>;
}

/**
 * One ad. The fields change with where it shows: the header and bottom banners can be your own or sponsored, the
 * overlay is always your own, and the bottom banner takes a picture or ad code.
 */
export function AdCard({ banner: b, rank, total, owner, onPatch, onMove, onDelete }: {
  banner: Banner; rank: number; total: number; owner: boolean;
  onPatch: (p: Partial<Banner>) => void; onMove: (d: -1 | 1) => void; onDelete: () => void;
}) {
  const st = statusOf(b);
  const sponsored = isSponsored(b);
  const id = b.id;
  const top = b.placement === "top";
  const overlay = b.placement === "popup";
  const bottom = b.placement === "bottom";
  const page = b.placement === "home" || b.placement === "shop";
  const htmlMode = bottom && b.mode === "html";
  const canCode = owner || Boolean(b.html);

  return (
    <li className="border border-champagne-300/60 bg-ivory-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.25em]">
          <span className="bg-champagne-200 px-2 py-0.5 text-champagne-700">#{rank}{rank === 1 ? " shown first" : ""}</span>{" "}
          <span className={st.live ? "text-emerald-800" : "text-muted"}>{st.text}</span>
          <span className="text-muted"> &middot; {overlay ? "Own promotion" : sponsored ? "Sponsored" : "Own promotion"}</span>
          {id.startsWith("sample-") && <span className="text-champagne-700"> &middot; Sample</span>}
        </p>
        <div className="flex items-center gap-1 text-xs font-medium uppercase tracking-[0.2em]">
          <button type="button" onClick={() => onMove(-1)} disabled={rank === 1} className="grid size-11 place-items-center text-champagne-700 disabled:opacity-30" aria-label="Give this ad a higher priority">&uarr;</button>
          <button type="button" onClick={() => onMove(1)} disabled={rank === total} className="grid size-11 place-items-center text-champagne-700 disabled:opacity-30" aria-label="Give this ad a lower priority">&darr;</button>
          <button type="button" onClick={onDelete} className="min-h-11 px-3 text-red-800">Delete</button>
        </div>
      </div>

      <div className="mt-4"><AdPreview banner={b} /></div>

      <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="flex items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="size-4 accent-[#6b4f2a]" checked={b.active} onChange={(e) => onPatch({ active: e.target.checked })} />
            Active (visitors can see it)
          </label>
        </div>

        {!overlay && (
          <div className="sm:col-span-2">
            <p className="field-label">Whose ad is this?</p>
            <KindSwitch id={id} sponsored={sponsored} onChange={(s) => onPatch({ sponsored: s, ...(s ? {} : { advertiser: "", adRevenueNGN: undefined }) })} />
          </div>
        )}
        {overlay && <p className="sm:col-span-2 text-xs text-muted">The overlay is for your own promotions only, so it never carries a sponsor.</p>}

        <Field id={`t-${id}`} label={bottom ? "Name of this ad" : "Title"} wide hint={bottom ? "For your own reference and for screen readers. Visitors do not see it." : undefined}>
          <input id={`t-${id}`} required maxLength={80} className="field" value={b.title} onChange={(e) => onPatch({ title: e.target.value })} />
        </Field>

        {sponsored && !overlay && (
          <>
            <Field id={`ad-${id}`} label="Advertiser" hint={'Shows as "Sponsored by ...".'}>
              <input id={`ad-${id}`} maxLength={60} className="field" placeholder="The business paying for this space" value={b.advertiser ?? ""} onChange={(e) => onPatch({ advertiser: e.target.value })} />
            </Field>
            {owner && (
              <Field id={`rev-${id}`} label="Amount they paid (NGN, optional)" hint="Only for your Stats page. Visitors and staff never see it.">
                <input id={`rev-${id}`} type="number" min={0} step={1} className="field" value={b.adRevenueNGN ?? ""} onChange={(e) => onPatch({ adRevenueNGN: e.target.value === "" ? undefined : Number(e.target.value) })} />
              </Field>
            )}
          </>
        )}

        {!bottom && (
          <>
            {(page || overlay) && (
              <Field id={`x-${id}`} label="Short text (optional)" wide>
                <input id={`x-${id}`} maxLength={200} className="field" value={b.text ?? ""} onChange={(e) => onPatch({ text: e.target.value })} />
              </Field>
            )}
            {top && (
              <Field id={`x-${id}`} label="Short text (optional)" wide hint="Shows on larger screens, beside the title.">
                <input id={`x-${id}`} maxLength={200} className="field" value={b.text ?? ""} onChange={(e) => onPatch({ text: e.target.value })} />
              </Field>
            )}
            <Field id={`bl-${id}`} label="Button text">
              <input id={`bl-${id}`} maxLength={30} className="field" value={b.ctaLabel ?? ""} onChange={(e) => onPatch({ ctaLabel: e.target.value })} />
            </Field>
          </>
        )}

        <Field id={`lk-${id}`} label="Link" hint={sponsored ? "The advertiser's full https:// page." : "A page on your site such as /shop?category=enlargements, or a full https:// link."}>
          <input id={`lk-${id}`} className="field" placeholder={sponsored ? "https://" : "/shop"} value={b.ctaHref ?? ""} onChange={(e) => onPatch({ ctaHref: e.target.value })} />
        </Field>
        {(sponsored || (b.ctaHref ?? "").startsWith("https://")) && (
          <div className="sm:col-span-2"><UtmHelper banner={b} onLink={(href) => onPatch({ ctaHref: href })} /></div>
        )}

        {!bottom && (
          <>
            <Field id={`lb-${id}`} label="Label (optional)" hint={'Small tag such as "Hot sale" or "-20%".'}>
              <input id={`lb-${id}`} maxLength={20} className="field" placeholder={sponsored ? "Sponsored" : BANNER_TYPE_LABELS[b.type]} value={b.badge ?? ""} onChange={(e) => onPatch({ badge: e.target.value })} />
            </Field>
            <Field id={`ty-${id}`} label="Kind">
              <select id={`ty-${id}`} className="field" value={b.type} onChange={(e) => onPatch({ type: e.target.value as BannerType })}>
                {entries(BANNER_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <Field id={`tn-${id}`} label="Colour">
              <select id={`tn-${id}`} className="field" value={b.tone} onChange={(e) => onPatch({ tone: e.target.value as BannerTone })}>
                {entries(BANNER_TONE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
          </>
        )}

        <Field id={`st-${id}`} label="Starts (optional)"><input id={`st-${id}`} type="date" className="field" value={b.startsAt ?? ""} onChange={(e) => onPatch({ startsAt: e.target.value })} /></Field>
        <Field id={`en-${id}`} label="Ends (optional)"><input id={`en-${id}`} type="date" className="field" value={b.endsAt ?? ""} onChange={(e) => onPatch({ endsAt: e.target.value })} /></Field>

        {top && (
          <div>
            <ImageUploader images={b.image ? [b.image] : []} max={1} label="Image (optional)" hint="A small logo or thumbnail shown beside the title." onChange={(imgs) => onPatch({ image: imgs[0] ?? "" })} />
          </div>
        )}
        {(page || overlay) && (
          <>
            <div><ImageUploader images={b.itemImages ?? []} max={4} label="Item photos (optional, up to 4)" hint="Beside the text. Add 2 to 4 to make a carousel." onChange={(imgs) => onPatch({ itemImages: imgs })} /></div>
            <div><ImageUploader images={b.image ? [b.image] : []} max={1} label="Background photo (optional)" hint="Wide photos work best. Text sits over it." onChange={(imgs) => onPatch({ image: imgs[0] ?? "" })} /></div>
          </>
        )}

        {bottom && (
          <>
            <div className="sm:col-span-2">
              <p className="field-label">What does it show?</p>
              <div className="flex max-w-md" role="radiogroup" aria-label="Ad content">
                {([["image", "Picture and link"], ["html", "Ad code (HTML)"]] as const).map(([m, label]) => (
                  <label key={m} className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center border px-4 text-xs font-medium uppercase tracking-[0.18em] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne-600 ${(b.mode ?? "image") === m ? "border-ink bg-ink text-ivory-50" : "border-champagne-400 text-champagne-700 hover:bg-ivory-100"} ${m === "html" && !canCode ? "pointer-events-none opacity-40" : ""}`}>
                    <input type="radio" name={`mode-${id}`} className="sr-only" checked={(b.mode ?? "image") === m} onChange={() => onPatch({ mode: m })} disabled={m === "html" && !canCode} />
                    {label}
                  </label>
                ))}
              </div>
              {!canCode && <p className="mt-2 text-xs text-muted">Only the owner can add ad code. Use a picture and a link instead.</p>}
            </div>

            {!htmlMode && (
              <div className="sm:col-span-2">
                <ImageUploader images={b.image ? [b.image] : []} max={1} label="Ad picture" hint="A wide banner, such as 728 x 90 on desktop or 320 x 50 on mobile." onChange={(imgs) => onPatch({ image: imgs[0] ?? "" })} />
              </div>
            )}
            {htmlMode && (
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor={`html-${id}`}>Ad code</label>
                <textarea
                  id={`html-${id}`} rows={6} spellCheck={false} maxLength={HTML_AD_MAX} disabled={!owner}
                  className="field resize-y font-mono text-xs leading-relaxed disabled:opacity-60" value={b.html ?? ""} onChange={(e) => onPatch({ html: e.target.value })}
                  placeholder={'<a href="https://advertiser.example"><img src="https://..." width="728" height="90"></a>'}
                />
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Paste the embed code from the ad network or advertiser ({(b.html ?? "").length}/{HTML_AD_MAX}). It runs in an isolated frame, so it cannot read your site or send visitors away from it. Clicks inside the code are counted by that ad network, not here.
                </p>
              </div>
            )}

            <Field id={`h-${id}`} label={htmlMode ? "Frame height (pixels)" : "Tallest picture height (pixels)"} hint="40 to 400. 90 suits a standard banner.">
              <input id={`h-${id}`} type="number" min={40} max={400} step={1} className="field" value={b.heightPx ?? 90} onChange={(e) => onPatch({ heightPx: Number(e.target.value) })} />
            </Field>
            <Field id={`dv-${id}`} label="Show on">
              <select id={`dv-${id}`} className="field" value={b.device ?? "all"} onChange={(e) => onPatch({ device: e.target.value as BannerDevice })}>
                {entries(BANNER_DEVICE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1 size-4 accent-[#6b4f2a]" checked={b.sticky === true} onChange={(e) => onPatch({ sticky: e.target.checked })} />
                <span><span className="font-medium">Keep it pinned to the bottom of the screen</span><span className="block text-xs text-muted">Visitors can close it. Otherwise it sits above the footer.</span></span>
              </label>
            </div>
          </>
        )}
      </div>
    </li>
  );
}
