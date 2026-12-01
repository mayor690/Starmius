"use client";

import { useRef, type KeyboardEvent } from "react";

export interface TabDef<T extends string> { id: T; label: string; badge?: number }

/**
 * An accessible tab strip. Arrow keys, Home and End move between tabs. On a narrow screen it scrolls sideways
 * instead of wrapping, so the strip always stays one tidy row.
 */
export function SubTabs<T extends string>({ tabs, value, onChange, label, variant = "sub", idPrefix }: {
  tabs: TabDef<T>[]; value: T; onChange: (id: T) => void; label: string; variant?: "main" | "sub"; idPrefix: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKey(e: KeyboardEvent, i: number) {
    const last = tabs.length - 1;
    const next = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (next < 0) return;
    e.preventDefault();
    const t = tabs[next];
    if (t) { onChange(t.id); refs.current[t.id]?.focus(); }
  }

  const main = variant === "main";
  return (
    <div role="tablist" aria-label={label} className={`-mx-6 flex gap-1 overflow-x-auto px-6 ${main ? "border-b border-champagne-300/60" : "border-b border-champagne-300/40"}`}>
      {tabs.map((t, i) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => { refs.current[t.id] = el; }}
            type="button" role="tab" id={`${idPrefix}-tab-${t.id}`} aria-selected={on} aria-controls={`${idPrefix}-panel-${t.id}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-xs font-medium uppercase transition-colors ${
              main ? "tracking-[0.3em]" : "tracking-[0.2em]"
            } ${on ? "border-champagne-600 text-champagne-700" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
            {t.badge ? <span className="ml-2 bg-champagne-600 px-1.5 py-0.5 text-[0.65rem] text-ivory-50">{t.badge}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
