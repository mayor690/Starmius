"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./cart-provider";
import { useCatalog } from "./catalog-provider";
import { Icon } from "./icons";
import { Thumb } from "./item-thumbs";
import { toneFor } from "@/lib/category-colors";
import { formatNGN, formatUSD } from "@/lib/format";
import { highlight, searchCategories, searchProducts } from "@/lib/search";
import { site } from "@/data/site";
import type { Product } from "@/lib/types";

const RECENT_KEY = "starmius:recent-searches";
const SHOWN = 8;

function loadRecent(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}
function saveRecent(list: string[]) {
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5))); } catch { /* storage unavailable */ }
}

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((s, i) =>
        s.hit ? <mark key={i} className="bg-transparent font-semibold text-champagne-700 underline decoration-champagne-500 decoration-2 underline-offset-4">{s.text}</mark> : <span key={i}>{s.text}</span>,
      )}
    </>
  );
}

function Row({ p, query, id, active, categoryName, onOpen, onAdd, added }: {
  p: Product; query: string; id: string; active: boolean; categoryName: string;
  onOpen: () => void; onAdd: () => void; added: boolean;
}) {
  const sold = p.stock === "out_of_stock";
  return (
    <li role="presentation" className={`flex items-center gap-2 border-l-2 pr-3 ${active ? "border-champagne-600 bg-ivory-100" : "border-transparent"}`}>
      <div role="option" id={id} aria-selected={active} className="min-w-0 flex-1">
      <Link href={`/product/${p.slug}`} onClick={onOpen} className="flex min-w-0 items-center gap-4 py-3 pl-4">
        <span className={sold ? "opacity-50 grayscale" : ""}><Thumb item={{ name: p.name, image: p.images[0] ?? null }} size={56} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg leading-tight text-ink"><Marked text={p.name} query={query} /></span>
          <span className="mt-0.5 block truncate text-xs text-muted">{categoryName}{p.tagline ? ` · ${p.tagline}` : ""}</span>
          <span className="mt-1 flex items-center gap-2 text-sm tabular-nums text-ink">
            {formatNGN(p.priceNGN)}<span className="text-xs text-muted">{formatUSD(p.priceUSDC)}</span>
            {p.stock === "low_stock" && <span className="text-[0.65rem] font-medium uppercase tracking-[0.15em] text-champagne-700">{typeof p.quantity === "number" ? `Only ${p.quantity} left` : "Low stock"}</span>}
          </span>
        </span>
      </Link>
      </div>
      <button
        type="button"
        disabled={sold}
        onClick={onAdd}
        aria-label={sold ? `${p.name} is out of stock` : `Add ${p.name} to bag`}
        className={`inline-flex min-h-11 min-w-[4.5rem] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-[0.65rem] font-medium uppercase tracking-[0.15em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-600 ${
          sold ? "cursor-not-allowed border-ivory-300 text-muted" : added ? "border-emerald-700 bg-emerald-700 text-white" : "border-charcoal-950 bg-charcoal-950 text-champagne-200 hover:bg-charcoal-800"
        }`}
      >
        {sold ? "Sold out" : added ? "Added" : "+ Add"}
      </button>
    </li>
  );
}

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { products, categories } = useCatalog();
  const { add } = useCart();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [added, setAdded] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const all = useMemo(() => searchProducts(query, products, categories), [query, products, categories]);
  const cats = useMemo(() => searchCategories(query, categories), [query, categories]);
  const typed = query.trim().length > 0;
  const quick = useMemo(() => {
    const ok = products.filter((p) => p.stock !== "out_of_stock");
    const featured = ok.filter((p) => p.featured);
    return [...featured, ...ok.filter((p) => !p.featured)].slice(0, 4);
  }, [products]);
  const list = typed ? all.slice(0, SHOWN) : quick;

  useEffect(() => { setRecent(loadRecent()); }, []);
  useEffect(() => { setCursor(0); }, [query]);

  // Focus the box, lock page scroll, and hand focus back when closed.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, []);

  function remember() {
    const q = query.trim();
    if (q.length < 2) return;
    const next = [q, ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase())];
    saveRecent(next);
  }
  function go(href: string) {
    remember();
    onClose();
    router.push(href);
  }
  function addOne(p: Product) {
    add(p.slug, 1);
    setAdded(p.slug);
    window.setTimeout(() => setAdded((cur) => (cur === p.slug ? null : cur)), 1600);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, Math.max(list.length - 1, 0))); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); return; }
    if (e.key === "Enter" && e.target === inputRef.current) {
      e.preventDefault();
      const p = list[cursor];
      if (typed && p) go(`/product/${p.slug}`);
      else if (typed) go(`/shop?q=${encodeURIComponent(query.trim())}`);
      return;
    }
    if (e.key === "Tab" && panelRef.current) {
      const f = [...panelRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input')].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0] as HTMLElement;
      const last = f[f.length - 1] as HTMLElement;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  const activeId = list[cursor] ? `search-opt-${list[cursor]!.slug}` : undefined;

  return (
    <div className="fixed inset-0 z-[70] flex items-stretch justify-center bg-charcoal-950/70 backdrop-blur-sm sm:items-start sm:px-4 sm:pt-[8vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={onKeyDown}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search the collection" className="search-pop flex w-full max-w-2xl flex-col border border-champagne-500/40 bg-ivory-50 shadow-2xl sm:max-h-[80vh]">
        <div className="flex items-center gap-3 border-b border-champagne-300/60 px-4">
          <Icon name="search" className="size-5 shrink-0 text-champagne-700" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            role="combobox"
            aria-expanded={list.length > 0}
            aria-controls="search-results"
            aria-activedescendant={activeId}
            aria-label="Search products"
            placeholder="Search creams, oils, face, body..."
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-14 min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-muted"
          />
          {typed && (
            <button type="button" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Clear search" className="grid size-11 shrink-0 place-items-center text-muted hover:text-ink">
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-11 shrink-0 px-2 text-[0.65rem] font-medium uppercase tracking-[0.25em] text-muted hover:text-ink">
            Close<span className="ml-2 hidden border border-ivory-300 px-1.5 py-0.5 text-[0.6rem] tracking-normal sm:inline">Esc</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" id="search-results">
          <p className="sr-only" aria-live="polite">{typed ? `${all.length} result${all.length === 1 ? "" : "s"}` : "Quick picks"}</p>

          {typed && cats.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-ivory-200 px-4 py-3">
              <span className="text-[0.65rem] font-medium uppercase tracking-[0.25em] text-muted">Categories</span>
              {cats.map((c) => (
                <Link key={c.id} href={`/shop?category=${c.id}`} onClick={() => { remember(); onClose(); }} className={`inline-flex min-h-9 items-center rounded-full border px-4 text-[0.65rem] font-medium uppercase tracking-[0.15em] ${toneFor(c.id).chip}`}>
                  {c.name}
                </Link>
              ))}
            </div>
          )}

          {!typed && <p className="px-4 pb-1 pt-4 text-[0.65rem] font-medium uppercase tracking-[0.3em] text-champagne-700">Quick picks</p>}

          {list.length > 0 ? (
            <ul role="listbox" aria-label={typed ? "Results" : "Quick picks"} className="divide-y divide-ivory-200">
              {list.map((p, i) => (
                <Row key={p.slug} p={p} query={typed ? query : ""} id={`search-opt-${p.slug}`} active={i === cursor} categoryName={catName.get(p.categoryId) ?? ""} onOpen={() => { remember(); onClose(); }} onAdd={() => addOne(p)} added={added === p.slug} />
              ))}
            </ul>
          ) : typed ? (
            <div className="px-6 py-14 text-center">
              <p className="font-display text-2xl text-ink">Nothing matches &ldquo;{query.trim()}&rdquo;</p>
              <p className="mt-2 text-sm text-muted">Check the spelling, or try a shorter word like &ldquo;cream&rdquo; or &ldquo;oil&rdquo;.</p>
            </div>
          ) : null}

          {typed && all.length > SHOWN && (
            <Link href={`/shop?q=${encodeURIComponent(query.trim())}`} onClick={() => { remember(); onClose(); }} className="flex min-h-12 items-center justify-center border-t border-ivory-200 text-xs font-medium uppercase tracking-[0.25em] text-champagne-700 hover:bg-ivory-100">
              See all {all.length} results in the shop
            </Link>
          )}

          {!typed && (
            <div className="space-y-5 border-t border-ivory-200 px-4 py-5">
              <div>
                <p className="mb-2.5 text-[0.65rem] font-medium uppercase tracking-[0.3em] text-muted">Browse</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <Link key={c.id} href={`/shop?category=${c.id}`} onClick={onClose} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[0.65rem] font-medium uppercase tracking-[0.15em] ${toneFor(c.id).chip}`}>
                      <span className={`size-2 rounded-full ${toneFor(c.id).dot}`} aria-hidden="true" />{c.name}
                    </Link>
                  ))}
                  <Link href="/shop" onClick={onClose} className="inline-flex min-h-11 items-center rounded-full border border-charcoal-950/70 px-4 text-[0.65rem] font-medium uppercase tracking-[0.15em] text-ink hover:bg-ivory-200">{site.shop.allLabel}</Link>
                </div>
              </div>
              {recent.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-[0.65rem] font-medium uppercase tracking-[0.3em] text-muted">Recent</p>
                    <button type="button" onClick={() => { saveRecent([]); setRecent([]); }} className="min-h-9 px-1 text-[0.65rem] uppercase tracking-[0.2em] text-muted hover:text-ink">Clear</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button key={r} type="button" onClick={() => { setQuery(r); inputRef.current?.focus(); }} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ivory-300 bg-white px-4 text-sm text-ink hover:border-champagne-500">
                        <Icon name="search" className="size-3.5 text-muted" />{r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hidden items-center justify-between border-t border-champagne-300/60 px-4 py-2.5 text-[0.65rem] uppercase tracking-[0.2em] text-muted sm:flex">
          <span>↑ ↓ move · Enter open · Esc close</span>
          <span>Search anywhere: press /</span>
        </div>
      </div>
    </div>
  );
}
