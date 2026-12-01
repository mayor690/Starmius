"use client";

import { formatNGN } from "@/lib/format";
import type { BankSettings } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { BankIcon } from "./pay-icons";

/** Bank details, exact amount and the narration reference for a bank transfer order. */
export function BankPanel({ bank, reference, totalNGN, shippingKnown, steps, senderName, onSender, transferRef, onTransferRef }: {
  bank: BankSettings; reference: string; totalNGN: number; shippingKnown: boolean; steps: string[];
  senderName: string; onSender: (v: string) => void; transferRef: string; onTransferRef: (v: string) => void;
}) {
  const row = (label: string, value: string, copy?: string, mono = false) => (
    <div className="flex items-center justify-between gap-4 border-b border-champagne-300/40 py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="field-label">{label}</p>
        <p className={`mt-1 break-words ${mono ? "font-mono text-lg tracking-wider tabular-nums" : "text-base"}`}>{value}</p>
      </div>
      {copy && <CopyButton text={copy} />}
    </div>
  );

  return (
    <div className="flex flex-col gap-7 border border-champagne-500/60 bg-gradient-to-br from-ivory-100 to-champagne-200/50 p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-champagne-300 text-champagne-700"><BankIcon className="size-7" /></span>
        <div>
          <p className="field-label">Transfer exactly</p>
          <p className="font-display text-3xl font-medium tabular-nums">{shippingKnown ? formatNGN(totalNGN) : "Pick your state"}</p>
        </div>
      </div>

      <ol className="grid gap-3 text-sm leading-relaxed sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3 bg-ivory-50/70 p-3">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-champagne-600 text-xs font-medium text-ivory-50">{i + 1}</span>
            <span className="text-muted">{s}</span>
          </li>
        ))}
      </ol>

      <div className="border-t-2 border-champagne-600 bg-ivory-50 px-5 shadow-[0_14px_30px_-24px_rgba(13,12,11,0.6)]">
        {row("Bank", bank.bankName)}
        {row("Account name", bank.accountName)}
        {row("Account number", bank.accountNumber, bank.accountNumber, true)}
        {row("Amount to transfer", shippingKnown ? formatNGN(totalNGN) : "Select your state above to see the total", shippingKnown ? String(totalNGN) : undefined)}
        {row("Narration / reference", reference, reference, true)}
      </div>
      {bank.note && <p className="text-xs leading-relaxed text-muted">{bank.note}</p>}

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <label htmlFor="sender" className="field-label">Name on the account you paid from (optional)</label>
          <input id="sender" className="field" maxLength={100} value={senderName} onChange={(e) => onSender(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="transferref" className="field-label">Transfer reference or session ID (optional)</label>
          <input id="transferref" className="field" maxLength={80} value={transferRef} onChange={(e) => onTransferRef(e.target.value)} autoComplete="off" spellCheck={false} />
        </div>
      </div>
    </div>
  );
}
