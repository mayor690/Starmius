import Link from "next/link";
import { getAllProducts, getCategories } from "@/lib/products";
import { toneFor } from "@/lib/category-colors";
import { site } from "@/data/site";

// Phones: two chips per row (the odd last one spans the full row), tighter type.
// sm and up: the original centred, wrapping row.
const BASE =
  "inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-1.5 rounded-full border px-2.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-600 [&:last-child:nth-child(odd)]:col-span-2 sm:w-auto sm:gap-2 sm:px-5 sm:text-[0.7rem] sm:tracking-[0.2em] sm:[&:last-child:nth-child(odd)]:col-span-1";

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export async function CategoryFilter({ active }: { active?: string }) {
  const [categories, products] = await Promise.all([getCategories(), getAllProducts()]);
  const count = (id: string) => products.filter((p) => p.categoryId === id).length;
  const items = [
    { id: "", name: site.shop.allLabel, n: products.length, tone: null as ReturnType<typeof toneFor> | null },
    ...categories.map((c) => ({ id: c.id, name: c.name, n: count(c.id), tone: toneFor(c.id) })),
  ];
  return (
    <nav aria-label="Categories" className="mx-auto grid max-w-md grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-2.5">
      {items.map((c) => {
        const isActive = (active ?? "") === c.id;
        const look = c.tone
          ? isActive ? c.tone.active : c.tone.chip
          : isActive ? "border-charcoal-950 bg-charcoal-950 text-champagne-200" : "border-charcoal-950/70 bg-ivory-50 text-charcoal-950 hover:bg-ivory-200";
        return (
          <Link
            key={c.id || "all"}
            href={c.id ? `/shop?category=${c.id}` : "/shop"}
            aria-current={isActive ? "page" : undefined}
            className={`${BASE} ${look} ${isActive ? "shadow-md" : ""}`}
          >
            {isActive ? <Check /> : c.tone ? <span className={`hidden size-2 shrink-0 rounded-full sm:block ${c.tone.dot}`} aria-hidden="true" /> : null}
            <span className="truncate">{c.name}</span>
            <span className={`shrink-0 rounded-full px-1.5 text-[0.62rem] tabular-nums ${isActive ? "bg-white/20" : "bg-black/[0.07]"}`}>{c.n}</span>
          </Link>
        );
      })}
    </nav>
  );
}
