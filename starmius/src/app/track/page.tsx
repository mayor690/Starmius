import type { Metadata } from "next";
import { TrackForm } from "@/components/track-form";

export const metadata: Metadata = { title: "Track your order", robots: { index: false } };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-8 px-6 py-32 text-center">
      <h1 className="gold-text font-display text-5xl font-medium">Track your order</h1>
      <span className="h-px w-12 bg-champagne-500" aria-hidden="true" />
      <p className="leading-relaxed text-muted">Enter the order reference from your confirmation, for example STM-7K3M9QXA.</p>
      <TrackForm initial={typeof ref === "string" ? ref.slice(0, 64) : ""} />
    </div>
  );
}
