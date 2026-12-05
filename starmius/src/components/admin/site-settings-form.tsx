"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { adminApi } from "@/lib/admin-api";
import type { SiteSettings } from "@/lib/types";
import { BankEditor } from "./bank-editor";
import { ContactEditor } from "./contact-editor";
import { DisplayEditor } from "./display-editor";
import { AssistantEditor } from "./assistant-editor";
import { PaystackEditor } from "./paystack-editor";
import { ShippingEditor } from "./shipping-editor";
import { SocialEditor } from "./social-editor";
import { StaffManager } from "./staff-manager";
import { StorageCheck } from "./storage-check";
import { SubTabs, type TabDef } from "./sub-tabs";
import { UsdcEditor } from "./usdc-editor";

export type SettingsTab = "contact" | "payments" | "delivery" | "store" | "assistant" | "team";

const TABS: (TabDef<SettingsTab> & { hint: string })[] = [
  { id: "contact", label: "Contact & social", hint: "How customers reach you: email, address, opening hours and social links." },
  { id: "payments", label: "Payments", hint: "How customers can pay: card, bank transfer and crypto." },
  { id: "delivery", label: "Delivery", hint: "Delivery fees by state and by city or town." },
  { id: "store", label: "Stock & display", hint: "When to show low-stock labels, and how fast picture carousels move." },
  { id: "assistant", label: "AI assistant", hint: "Turn the Starmius AI chat on, add your own notes, and set a daily limit." },
  { id: "team", label: "Team & system", hint: "Add staff and choose what each may do, see what they changed, and check that saving and uploads work." },
];
export const isSettingsTab = (v: string): v is SettingsTab => TABS.some((t) => t.id === v);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const divider = "border-t border-champagne-300/40 pt-10";

/**
 * All settings share one form and one Save button, so a change on any tab is saved together.
 * The save bar stays in view and says when something is unsaved. Staff and the storage check save by themselves.
 */
export function SiteSettingsForm({ initial, paystackConfigured, geminiConfigured, tab, onTab }: {
  initial: SiteSettings; paystackConfigured: boolean; geminiConfigured: boolean; tab: SettingsTab; onTab: (t: SettingsTab) => void;
}) {
  const [s, setS] = useState<SiteSettings>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const dirty = useMemo(() => JSON.stringify(s) !== saved, [s, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const socials = s.socials.map((o) => (o.id.startsWith("social") && o.label ? { ...o, id: slugify(o.label) || o.id } : o));
      const res = await adminApi<{ settings: SiteSettings }>("/api/admin/site", "PUT", { ...s, socials });
      setS(res.settings);
      setSaved(JSON.stringify(res.settings));
      setNotice("Saved. Changes are live on the shop.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
    setBusy(false);
  }

  const current = TABS.find((t) => t.id === tab) ?? TABS[0]!;
  const ownSave = tab === "team";

  return (
    <form onSubmit={onSubmit} className="max-w-4xl">
      <h2 className="font-display text-3xl font-medium">Settings</h2>
      <div className="mt-6">
        <SubTabs tabs={TABS} value={tab} onChange={onTab} label="Settings sections" idPrefix="settings" />
      </div>
      <p className="mt-5 text-sm text-muted">{current.hint}</p>

      <div role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`} className="mt-8 flex flex-col gap-10">
        {tab === "contact" && (<>
          <ContactEditor s={s} onChange={setS} />
          <div className={divider}><SocialEditor s={s} onChange={setS} /></div>
        </>)}
        {tab === "payments" && (<>
          <PaystackEditor s={s} onChange={setS} configured={paystackConfigured} />
          <div className={divider}><BankEditor value={s.bank} onChange={(bank) => setS({ ...s, bank })} /></div>
          <div className={divider}><UsdcEditor value={s.usdc} onChange={(usdc) => setS({ ...s, usdc })} /></div>
        </>)}
        {tab === "delivery" && <ShippingEditor value={s.shipping} onChange={(shipping) => setS({ ...s, shipping })} />}
        {tab === "store" && <DisplayEditor s={s} onChange={setS} />}
        {tab === "assistant" && <AssistantEditor s={s} onChange={setS} keySet={geminiConfigured} />}
        {tab === "team" && (<>
          <StaffManager />
          <div className={divider}><StorageCheck /></div>
        </>)}
      </div>

      {!ownSave && (
        <div className="sticky bottom-0 z-10 -mx-6 mt-12 border-t border-champagne-300/60 bg-ivory-50/95 px-6 py-4 backdrop-blur">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="submit" className="btn btn-primary" disabled={busy || !dirty}>{busy ? "Saving" : "Save changes"}</button>
            <p role="status" className={`text-sm ${error ? "text-red-800" : dirty ? "text-champagne-700" : "text-muted"}`}>
              {error || (dirty ? "You have unsaved changes. They apply to all Settings tabs." : notice || "All changes saved.")}
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
