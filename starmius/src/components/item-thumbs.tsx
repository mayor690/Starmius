/** Small product pictures for order screens. Shows a tidy initial tile when a product has no picture. */

export interface ThumbItem { name: string; qty?: number; image?: string | null }

export function Thumb({ item, size = 48 }: { item: ThumbItem; size?: number }) {
  const px = { width: size, height: size };
  return (
    <span className="relative inline-grid shrink-0 place-items-center overflow-hidden border border-champagne-300/60 bg-gradient-to-br from-ivory-100 to-champagne-200" style={px}>
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" width={size} height={size} loading="lazy" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="font-display text-lg text-champagne-700">{item.name.trim().charAt(0).toUpperCase() || "S"}</span>
      )}
      {item.qty && item.qty > 1 && (
        <span className="absolute bottom-0 right-0 bg-charcoal-900 px-1 text-[0.6rem] font-medium leading-4 text-ivory-50">x{item.qty}</span>
      )}
    </span>
  );
}

/** Up to `max` pictures side by side, then "+N". */
export function ItemThumbs({ items, size = 56, max = 4 }: { items: ThumbItem[]; size?: number; max?: number }) {
  const shown = items.slice(0, max);
  const more = items.length - shown.length;
  return (
    <span className="flex items-center gap-2" role="img" aria-label={items.map((i) => `${i.name}${i.qty && i.qty > 1 ? ` x ${i.qty}` : ""}`).join(", ")}>
      {shown.map((i, n) => <Thumb key={`${i.name}-${n}`} item={i} size={size} />)}
      {more > 0 && <span className="grid place-items-center border border-champagne-300/60 bg-ivory-100 text-xs font-medium text-champagne-700" style={{ width: size, height: size }}>+{more}</span>}
    </span>
  );
}
