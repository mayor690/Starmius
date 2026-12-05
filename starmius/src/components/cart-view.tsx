"use client";

import Link from "next/link";
import { site } from "@/data/site";
import { useCart } from "./cart-provider";
import { Price } from "./price";
import { ProductVisual } from "./product-visual";
import { QtyStepper } from "./qty-stepper";
import { OrderTotals } from "./order-totals";

export function CartView() {
  const { priced, pricedSelected, lines, hydrated, setQty, remove, isSelected, toggle, setAllSelected, selectedCount, availableCount } = useCart();

  if (!hydrated) return <p className="py-24 text-center text-muted">Loading</p>;

  if (!priced.items.length) {
    return (
      <div className="flex flex-col items-center gap-8 py-24 text-center">
        <p className="text-muted">{site.cart.empty}</p>
        <Link href="/shop" className="btn btn-outline">{site.cart.continue}</Link>
      </div>
    );
  }

  const staleCount = lines.length - priced.items.length;
  const allOn = selectedCount === availableCount;
  const noneOn = selectedCount === 0;
  const selectedUnits = pricedSelected.items.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="grid gap-16 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-champagne-300/40 py-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
            <input
              type="checkbox"
              checked={allOn}
              ref={(el) => { if (el) el.indeterminate = !allOn && !noneOn; }}
              onChange={(e) => setAllSelected(e.target.checked)}
              className="size-5 cursor-pointer accent-champagne-600"
            />
            <span className="font-medium">Select all</span>
            <span className="text-muted tabular-nums">({selectedCount} of {availableCount})</span>
          </label>
          <p className="text-xs text-muted">Pay for the items you choose. The rest stay saved in your bag.</p>
        </div>

        <ul className="divide-y divide-champagne-300/40 border-y border-champagne-300/40">
          {priced.items.map(({ product, qty }) => {
            const on = isSelected(product.slug);
            return (
              <li key={product.slug} className="flex gap-3 py-8 sm:gap-5">
                <label className="flex size-11 shrink-0 cursor-pointer items-start justify-center pt-1" title={on ? "Included in payment" : "Saved for later"}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(product.slug)}
                    aria-label={`Pay for ${product.name}`}
                    className="size-5 cursor-pointer accent-champagne-600"
                  />
                </label>
                <Link href={`/product/${product.slug}`} className={`group block w-20 shrink-0 transition-opacity sm:w-28 ${on ? "" : "opacity-50"}`}>
                  <ProductVisual product={product} className="aspect-[4/5]" sizes="128px" />
                </Link>
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div className={`flex items-start justify-between gap-4 transition-opacity ${on ? "" : "opacity-60"}`}>
                    <div>
                      <Link href={`/product/${product.slug}`} className="font-display text-2xl font-medium">{product.name}</Link>
                      {product.size && <p className="mt-1 text-xs tracking-wider text-muted">{product.size}</p>}
                      {!on && <p className="mt-2 inline-block border border-champagne-500/60 px-2 py-0.5 text-[0.62rem] font-medium uppercase tracking-[0.2em] text-champagne-700">Saved for later</p>}
                    </div>
                    <Price priceNGN={product.priceNGN} priceUSDC={product.priceUSDC} align="right" />
                  </div>
                  <div className="flex items-center justify-between">
                    <QtyStepper value={qty} max={typeof product.quantity === "number" ? Math.max(1, Math.min(site.maxQty, product.quantity)) : site.maxQty} onChange={(n) => setQty(product.slug, n)} label={`Quantity for ${product.name}`} />
                    <button type="button" onClick={() => remove(product.slug)} className="min-h-11 text-xs uppercase tracking-[0.25em] text-muted transition-colors hover:text-ink">Remove</button>
                  </div>
                </div>
              </li>
            );
          })}
          {staleCount > 0 && <li className="py-4 text-sm text-muted">Some items are no longer available and were left out.</li>}
        </ul>
      </div>

      <aside className="h-fit border border-champagne-300/50 bg-ivory-100/60 p-8 lg:sticky lg:top-28">
        <p className="mb-6 text-xs font-medium uppercase tracking-[0.25em] text-champagne-700" aria-live="polite">
          {noneOn ? "No items selected" : `${selectedCount} of ${availableCount} ${availableCount === 1 ? "item" : "items"} selected (${selectedUnits} ${selectedUnits === 1 ? "unit" : "units"})`}
        </p>
        <OrderTotals priced={pricedSelected} />
        {noneOn ? (
          <button type="button" disabled className="btn btn-primary mt-8 w-full cursor-not-allowed opacity-50">Select items to check out</button>
        ) : (
          <Link href="/checkout" className="btn btn-primary mt-8 w-full">Checkout{selectedCount < availableCount ? ` (${selectedCount})` : ""}</Link>
        )}
        <p className="mt-5 text-center text-xs leading-relaxed text-muted">{site.shipping.note}</p>
      </aside>
    </div>
  );
}
