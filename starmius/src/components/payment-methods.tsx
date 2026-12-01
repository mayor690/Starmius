"use client";

import type { ReactNode } from "react";
import { BankIcon, CardIcon, ChainIcon, UsdcIcon, UsdtIcon } from "./pay-icons";

export interface MethodOption { id: string; label: string; description: string }

interface Look {
  card: string;
  title: string;
  sub: string;
  ring: string;
  tag: string;
  tagText: string;
  icon: ReactNode;
}

/** Each way to pay has its own colour, so it is easy to tell them apart at a glance. */
const LOOK: Record<string, Look> = {
  naira: {
    card: "border-charcoal-950 bg-gradient-to-br from-charcoal-950 to-charcoal-700", title: "text-ivory-50", sub: "text-ivory-200", ring: "ring-champagne-500",
    tag: "bg-champagne-400/20 text-champagne-300", tagText: "Instant",
    icon: <span className="grid size-12 place-items-center rounded-full bg-champagne-400/15 text-champagne-300"><CardIcon className="size-7" /></span>,
  },
  bank: {
    card: "border-champagne-500 bg-gradient-to-br from-champagne-200 to-champagne-300", title: "text-charcoal-900", sub: "text-charcoal-700", ring: "ring-champagne-600",
    tag: "bg-ivory-50/70 text-champagne-700", tagText: "Confirmed by us",
    icon: <span className="grid size-12 place-items-center rounded-full bg-ivory-50/70 text-champagne-700"><BankIcon className="size-7" /></span>,
  },
  usdc: {
    card: "border-[#2775CA]/50 bg-gradient-to-br from-[#EAF2FB] to-[#D5E6F8]", title: "text-[#0F2F57]", sub: "text-[#27486f]", ring: "ring-[#2775CA]",
    tag: "bg-white/70 text-[#1b5aa0]", tagText: "Confirmed by us",
    icon: <UsdcIcon className="size-12 shrink-0" />,
  },
  usdt: {
    card: "border-[#26A17B]/50 bg-gradient-to-br from-[#E8F6F1] to-[#CFEBE1]", title: "text-[#0C3D2F]", sub: "text-[#285a4a]", ring: "ring-[#26A17B]",
    tag: "bg-white/70 text-[#1a7a5c]", tagText: "Confirmed by us",
    icon: <UsdtIcon className="size-12 shrink-0" />,
  },
};
const FALLBACK = LOOK["bank"] as Look;

export function PaymentMethods({ methods, value, onChange, chains }: {
  methods: MethodOption[]; value: string; onChange: (id: string) => void; chains: Record<string, string[]>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Choose how to pay">
      {methods.map((m) => {
        const look = LOOK[m.id] ?? FALLBACK;
        const on = value === m.id;
        const nets = chains[m.id] ?? [];
        return (
          <label
            key={m.id}
            className={`relative flex cursor-pointer flex-col gap-4 border p-5 transition-[transform,box-shadow] duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-champagne-600 motion-safe:hover:-translate-y-0.5 ${look.card} ${
              on ? `shadow-[0_18px_40px_-22px_rgba(13,12,11,0.65)] ring-2 ring-offset-2 ring-offset-ivory-50 ${look.ring}` : "opacity-95 hover:opacity-100"
            }`}
          >
            <input type="radio" name="method" value={m.id} checked={on} onChange={() => onChange(m.id)} className="sr-only" />
            <span className="flex items-start justify-between gap-3">
              {look.icon}
              <span
                aria-hidden="true"
                className={`grid size-6 place-items-center rounded-full border text-[0.7rem] ${on ? "border-transparent bg-ivory-50 text-charcoal-900" : "border-current opacity-40"}`}
              >
                {on && <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 6.500 5 9.500 10 3" /></svg>}
              </span>
            </span>
            <span>
              <span className={`block font-display text-xl font-medium ${look.title}`}>{m.label}</span>
              <span className={`mt-1 block text-xs leading-relaxed ${look.sub}`}>{m.description}</span>
            </span>
            <span className="mt-auto flex items-center justify-between gap-3">
              <span className={`px-2.5 py-1 text-[0.62rem] font-medium uppercase tracking-[0.18em] ${look.tag}`}>{look.tagText}</span>
              {nets.length > 0 && (
                <span className="flex -space-x-2" aria-label={`Works on ${nets.length} networks`}>
                  {nets.slice(0, 5).map((id) => <ChainIcon key={id} id={id} className="size-6 rounded-full ring-2 ring-white/80" />)}
                  {nets.length > 5 && <span className="grid size-6 place-items-center rounded-full bg-white/80 text-[0.6rem] font-medium text-charcoal-900 ring-2 ring-white/80">+{nets.length - 5}</span>}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
