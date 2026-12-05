"use client";

import type { SiteSettings } from "@/lib/types";
import { DEFAULT_SUGGESTIONS } from "@/lib/assistant-defaults";

const field = "mt-2 w-full border border-champagne-500/50 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-champagne-600";

export function AssistantEditor({ s, onChange, keySet }: { s: SiteSettings; onChange: (s: SiteSettings) => void; keySet: boolean }) {
  const a = s.assistant;
  const set = (patch: Partial<SiteSettings["assistant"]>) => onChange({ ...s, assistant: { ...a, ...patch } });
  const lines = a.suggestions.join("\n");

  return (
    <section>
      <h3 className="font-display text-2xl font-medium">Starmius AI assistant</h3>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
        A chat helper that answers questions about your products, prices, delivery, payments and order status, using the facts saved in this dashboard. It never gives medical advice and always offers a way to reach you on WhatsApp or Telegram.
      </p>

      <label className="mt-6 flex items-center gap-3 text-sm font-medium">
        <input type="checkbox" className="size-4 accent-[#6b4f2a]" checked={a.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        Show the assistant on the shop
      </label>
      <p role="status" className={`mt-2 text-xs ${keySet ? "text-emerald-800" : "text-red-800"}`}>
        {keySet
          ? "Gemini key found on the server. The assistant is ready once the box above is ticked and saved."
          : "No Gemini key found. Add GEMINI_API_KEY as a secret in Cloudflare (a free key comes from Google AI Studio). Until then the chat button stays hidden."}
      </p>

      <label className="mt-6 block text-xs font-medium uppercase tracking-[0.2em] text-muted">
        Your own notes for the assistant
        <textarea
          className={`${field} min-h-36 text-sm normal-case tracking-normal`}
          value={a.knowledge}
          maxLength={4000}
          onChange={(e) => set({ knowledge: e.target.value })}
          placeholder={"Returns: ...\nDelivery times: ...\nHow to use our creams: ...\nTone: warm and brief."}
        />
        <span className="mt-1 block text-[0.7rem] normal-case tracking-normal">{a.knowledge.length}/4000. Policies, delivery times, care tips and tone. The assistant follows these, so keep them accurate.</span>
      </label>

      <label className="mt-6 block text-xs font-medium uppercase tracking-[0.2em] text-muted">
        Example questions (one per line, up to 6)
        <textarea
          className={`${field} min-h-24 text-sm normal-case tracking-normal`}
          value={lines}
          onChange={(e) => set({ suggestions: e.target.value.split("\n").slice(0, 6) })}
          onBlur={() => set({ suggestions: a.suggestions.map((x) => x.trim()).filter(Boolean) })}
          placeholder={DEFAULT_SUGGESTIONS.join("\n")}
        />
      </label>

      <label className="mt-6 block max-w-xs text-xs font-medium uppercase tracking-[0.2em] text-muted">
        Most questions per day
        <input type="number" min={10} max={5000} className={field} value={a.dailyCap} onChange={(e) => set({ dailyCap: Number(e.target.value) })} />
        <span className="mt-1 block text-[0.7rem] normal-case tracking-normal">Across all visitors. Past this, the chat sends people to WhatsApp. Google&apos;s free allowance is small and can change, so keep it modest.</span>
      </label>

      <div className="mt-6 max-w-3xl border border-champagne-300/60 bg-ivory-100/70 p-4 text-xs leading-relaxed text-muted">
        <p className="font-medium text-ink">Privacy</p>
        <p className="mt-1">Phone numbers, emails and long numbers are removed before a question is sent to Google. Chat text is not saved on your site, only counts. On Google&apos;s free tier, questions may be used to improve their products, so the chat tells customers not to share personal or health details. A paid Google key turns that off.</p>
      </div>
    </section>
  );
}
