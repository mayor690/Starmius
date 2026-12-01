"use client";

import type { InfoBlock, SiteSettings } from "@/lib/types";

function BlockEditor({ title, value, onChange }: { title: string; value: InfoBlock | null; onChange: (v: InfoBlock | null) => void }) {
  const v = value ?? { label: "", lines: [] };
  const update = (label: string, lines: string) => onChange(label || lines ? { label, lines: lines.split("\n") } : null);
  return (
    <div className="grid gap-5 sm:grid-cols-[1fr_2fr]">
      <div>
        <label className="field-label" htmlFor={`${title}-l`}>{title} heading</label>
        <input id={`${title}-l`} className="field" value={v.label} onChange={(e) => update(e.target.value, v.lines.join("\n"))} />
      </div>
      <div>
        <label className="field-label" htmlFor={`${title}-t`}>{title} lines (one per line, leave empty to hide)</label>
        <textarea id={`${title}-t`} rows={2} className="field resize-none" value={v.lines.join("\n")} onChange={(e) => update(v.label, e.target.value)} />
      </div>
    </div>
  );
}

export function ContactEditor({ s, onChange }: { s: SiteSettings; onChange: (s: SiteSettings) => void }) {
  return (
    <section className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
      <h3 className="font-display text-2xl font-medium sm:col-span-2">Contact details</h3>
      <div>
        <label className="field-label" htmlFor="phone">Phone</label>
        <input id="phone" type="tel" required className="field" value={s.phone} onChange={(e) => onChange({ ...s, phone: e.target.value })} autoComplete="off" placeholder="+234 806 000 0000" />
        <p className="mt-1 text-xs text-muted">Shown in the footer and on the contact page, and used for tap-to-call. Orders still go to the WhatsApp link under Social links.</p>
      </div>
      <div>
        <label className="field-label" htmlFor="email">Email</label>
        <input id="email" type="email" required className="field" value={s.email} onChange={(e) => onChange({ ...s, email: e.target.value })} />
      </div>
      <div>
        <label className="field-label" htmlFor="handle">Brand handle</label>
        <input id="handle" className="field" value={s.brandHandle} onChange={(e) => onChange({ ...s, brandHandle: e.target.value })} />
      </div>
      <div className="flex flex-col gap-7 sm:col-span-2">
        <BlockEditor title="Address" value={s.address} onChange={(address) => onChange({ ...s, address })} />
        <BlockEditor title="Hours" value={s.hours} onChange={(hours) => onChange({ ...s, hours })} />
      </div>
    </section>
  );
}
