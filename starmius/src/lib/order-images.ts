import "server-only";
import { getAllProducts } from "./store";

/** Finds each product's main picture, so order screens can show what was bought. A removed product simply has none. */
export async function pictureBySlug(): Promise<(slug: string) => string | undefined> {
  const map = new Map((await getAllProducts()).map((p) => [p.slug, p.images[0]]));
  return (slug) => map.get(slug) || undefined;
}
