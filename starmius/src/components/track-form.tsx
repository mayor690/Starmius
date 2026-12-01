"use client";

import { useState, type FormEvent } from "react";
import { OrderStatus } from "@/components/order-status";

export function TrackForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [ref, setRef] = useState(initial.trim());

  function submit(e: FormEvent) {
    e.preventDefault();
    setRef(value.trim());
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <form onSubmit={submit} className="flex flex-col gap-4 text-left">
        <label htmlFor="track-ref" className="field-label">Order reference</label>
        <input id="track-ref" className="field font-mono" placeholder="STM-XXXXXXXX" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} autoComplete="off" spellCheck={false} maxLength={64} required />
        <button type="submit" className="btn btn-primary">Check status</button>
      </form>
      {ref && <OrderStatus key={ref} reference={ref} />}
    </div>
  );
}
