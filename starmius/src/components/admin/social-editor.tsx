"use client";

import type { SiteSettings, SocialLink } from "@/lib/types";

const ICONS = ["x", "telegram", "instagram", "facebook", "tiktok", "whatsapp", "youtube", "link"];

export function SocialEditor({ s, onChange }: { s: SiteSettings; onChange: (s: SiteSettings) => void }) {
  const patch = (i: number, p: Partial<SocialLink>) => onChange({ ...s, socials: s.socials.map((o, n) => (n === i ? { ...o, ...p } : o)) });

  function add() {
    let id = "social";
    for (let n = 2; s.socials.some((o) => o.id === id); n++) id = `social-${n}`;
    onChange({ ...s, socials: [...s.socials, { id, label: "", url: "https://", icon: "link", showInFooter: true, showInContact: true }] });
  }

  return (
    <section>
      <h3 className="font-display text-2xl font-medium">Social links</h3>
      <p className="mt-2 text-sm text-muted">The WhatsApp link (https://wa.me/234...) is where every order&apos;s details are sent, so it must stay.</p>
      <ul className="mt-6 flex flex-col gap-5">
        {s.socials.map((o, i) => {
          const locked = o.id === "whatsapp";
          return (
            <li key={o.id} className="grid gap-4 border border-champagne-300/60 bg-ivory-50 p-5 sm:grid-cols-[1fr_1fr_2fr]">
              <div>
                <label className="field-label" htmlFor={`sl-${i}`}>Name</label>
                <input id={`sl-${i}`} className="field" required value={o.label} onChange={(e) => patch(i, { label: e.target.value })} />
              </div>
              <div>
                <label className="field-label" htmlFor={`sh-${i}`}>Handle</label>
                <input id={`sh-${i}`} className="field" value={o.handle ?? ""} onChange={(e) => patch(i, { handle: e.target.value })} />
              </div>
              <div>
                <label className="field-label" htmlFor={`su-${i}`}>Link</label>
                <input id={`su-${i}`} type="url" required className="field" value={o.url} onChange={(e) => patch(i, { url: e.target.value })} />
              </div>
              <div>
                <label className="field-label" htmlFor={`si-${i}`}>Icon</label>
                <select id={`si-${i}`} className="field" value={o.icon} onChange={(e) => patch(i, { icon: e.target.value })}>
                  {ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap items-end gap-6 text-sm sm:col-span-2">
                <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6b4f2a]" checked={o.showInFooter !== false} onChange={(e) => patch(i, { showInFooter: e.target.checked })} />Footer</label>
                <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6b4f2a]" checked={o.showInContact !== false} onChange={(e) => patch(i, { showInContact: e.target.checked })} />Contact page</label>
                <button type="button" disabled={locked} onClick={() => onChange({ ...s, socials: s.socials.filter((_, n) => n !== i) })} className="ml-auto text-xs font-medium uppercase tracking-[0.2em] text-red-800 disabled:opacity-30">Remove</button>
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn btn-outline mt-6" onClick={add}>Add social link</button>
    </section>
  );
}
