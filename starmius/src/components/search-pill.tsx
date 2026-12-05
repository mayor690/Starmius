"use client";

import { Icon } from "./icons";
import { useSearch } from "./search-provider";

/** A visible search field on the Shop page. Opens the same search as the header. */
export function SearchPill({ query }: { query?: string }) {
  const { open } = useSearch();
  return (
    <button
      type="button"
      onClick={open}
      aria-label={query ? `Search again. Current search: ${query}` : "Search the collection"}
      className="mx-auto flex min-h-12 w-full max-w-md items-center gap-3 rounded-full border border-champagne-500/60 bg-white px-5 text-left text-sm text-muted shadow-sm transition-colors hover:border-champagne-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-600"
    >
      <Icon name="search" className="size-4 shrink-0 text-champagne-700" />
      <span className="flex-1 truncate">{query ? query : "Search the collection"}</span>
      <kbd className="hidden border border-ivory-300 px-1.5 py-0.5 text-[0.6rem] text-muted sm:inline">/</kbd>
    </button>
  );
}
