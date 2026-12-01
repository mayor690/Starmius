"use client";

import type { SiteSettings } from "@/lib/types";

export function PaystackEditor({ s, onChange, configured }: { s: SiteSettings; onChange: (s: SiteSettings) => void; configured: boolean }) {
  return (
    <section>
      <h3 className="font-display text-2xl font-medium">Card payments (Paystack)</h3>
      <label className="mt-4 flex items-center gap-3 text-sm font-medium">
        <input type="checkbox" className="size-4 accent-[#6b4f2a]" checked={s.paystackEnabled} onChange={(e) => onChange({ ...s, paystackEnabled: e.target.checked })} />
        Show &quot;Pay in Naira&quot; (card or USSD) at checkout
      </label>
      <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted">
        {configured ? "Paystack is connected on this site." : "Paystack is not connected on this site: add PAYSTACK_SECRET_KEY, otherwise this option stays hidden."}
        {" "}Switch it off any time, for example if Paystack is down or your live key is not approved yet. Customers will still see bank transfer and crypto.
      </p>
    </section>
  );
}
