"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { site } from "@/data/site";
import { priceCart, type CartLine, type PricedCart } from "@/lib/pricing";
import { useCatalog } from "./catalog-provider";

interface CartContextValue {
  lines: CartLine[];
  count: number;
  /** Everything in the bag. */
  priced: PricedCart;
  /** Only the items ticked for payment: what checkout and the totals use. */
  selectedLines: CartLine[];
  pricedSelected: PricedCart;
  /** Items ticked, and items available to tick. */
  selectedCount: number;
  availableCount: number;
  isSelected: (slug: string) => boolean;
  toggle: (slug: string) => void;
  setAllSelected: (on: boolean) => void;
  /** Take paid items out of the bag, leaving the rest saved. */
  removeMany: (slugs: string[]) => void;
  hydrated: boolean;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const SKIP_KEY = `${site.cartStorageKey}:skipped`;
const clamp = (n: number) => Math.min(Math.max(Math.floor(n), 1), site.maxQty);

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, shipping } = useCatalog();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(site.cartStorageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        setLines(
          parsed.filter((l): l is CartLine => typeof l?.slug === "string" && typeof l?.qty === "number").map((l) => ({ slug: l.slug, qty: clamp(l.qty) })),
        );
      }
      const raw2 = window.localStorage.getItem(SKIP_KEY);
      const skip: unknown = raw2 ? JSON.parse(raw2) : [];
      if (Array.isArray(skip)) setSkipped(skip.filter((x): x is string => typeof x === "string").slice(0, 100));
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(site.cartStorageKey, JSON.stringify(lines));
    } catch {
      /* storage unavailable */
    }
  }, [lines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SKIP_KEY, JSON.stringify(skipped));
    } catch {
      /* storage unavailable */
    }
  }, [skipped, hydrated]);

  const add = useCallback((slug: string, qty = 1) => {
    // Adding something means you want it, so it is ticked again.
    setSkipped((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : prev));
    setLines((prev) => {
      const existing = prev.find((l) => l.slug === slug);
      if (existing) return prev.map((l) => (l.slug === slug ? { ...l, qty: clamp(l.qty + qty) } : l));
      return [...prev, { slug, qty: clamp(qty) }];
    });
  }, []);
  const setQty = useCallback((slug: string, qty: number) => setLines((p) => p.map((l) => (l.slug === slug ? { ...l, qty: clamp(qty) } : l))), []);
  const remove = useCallback((slug: string) => {
    setLines((p) => p.filter((l) => l.slug !== slug));
    setSkipped((p) => p.filter((x) => x !== slug));
  }, []);
  const removeMany = useCallback((slugs: string[]) => {
    const gone = new Set(slugs);
    setLines((p) => p.filter((l) => !gone.has(l.slug)));
    setSkipped((p) => p.filter((x) => !gone.has(x)));
  }, []);
  const clear = useCallback(() => { setLines([]); setSkipped([]); }, []);

  const priced = useMemo(() => priceCart(lines, products, shipping), [lines, products, shipping]);
  const count = useMemo(() => priced.items.reduce((s, i) => s + i.qty, 0), [priced]);

  // Only items that are still for sale can be ticked.
  const available = useMemo(() => priced.items.map((i) => i.product.slug), [priced]);
  const selectedLines = useMemo(() => lines.filter((l) => available.includes(l.slug) && !skipped.includes(l.slug)), [lines, available, skipped]);
  const pricedSelected = useMemo(() => priceCart(selectedLines, products, shipping), [selectedLines, products, shipping]);
  const isSelected = useCallback((slug: string) => available.includes(slug) && !skipped.includes(slug), [available, skipped]);
  const toggle = useCallback((slug: string) => setSkipped((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : [...p, slug])), []);
  const setAllSelected = useCallback((on: boolean) => setSkipped(on ? [] : [...available]), [available]);

  const value = useMemo(
    () => ({ lines, count, priced, selectedLines, pricedSelected, selectedCount: selectedLines.length, availableCount: available.length, isSelected, toggle, setAllSelected, removeMany, hydrated, add, setQty, remove, clear }),
    [lines, count, priced, selectedLines, pricedSelected, available, isSelected, toggle, setAllSelected, removeMany, hydrated, add, setQty, remove, clear],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
