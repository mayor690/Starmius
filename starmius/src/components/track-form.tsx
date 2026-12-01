"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getRemembered } from "@/lib/my-orders";
import { OrderStatus } from "@/components/order-status";

export function TrackForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [ref, setRef] = useState(initial.trim());

  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { setRecent(getRemembered().map((r) => r.ref).slice(0, 5)); }, []);

  function show(r: string) {
    setValue(r);
    setRef(r);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) show(value.trim());
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <form onSubmit={submit} className="flex flex-col gap-4 text-left">
        <label htmlFor="track-ref" className="field-label">Order reference</label>
        <input id="track-ref" className="field font-mono" placeholder="STM-XXXXXXXX" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} autoComplete="off" spellCheck={false} maxLength={64} required />
        <button type="submit" className="btn btn-primary">Check status</button>
      </form>
      {recent.length > 0 && (
        <div className="text-left">
          <p className="eyebrow">Your recent orders on this device</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => show(r)} className="min-h-11 border border-champagne-500 px-3 font-mono text-xs text-champagne-700 hover:bg-ivory-100">{r}</button>
            ))}
          </div>
        </div>
      )}
      {ref && <OrderStatus key={ref} reference={ref} />}
    </div>
  );
}
