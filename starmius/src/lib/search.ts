import type { Category, Product } from "./types";

/** Lowercase, strip accents, collapse spaces. */
export function norm(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function tokens(query: string): string[] {
  return norm(query).split(" ").filter(Boolean).slice(0, 6);
}

const words = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean);
const wordStart = (text: string, t: string) => words(text).some((w) => w.startsWith(t));

/** Best score for one token, 0 when it matches nothing. A single letter only
 *  counts at the start of a word, so typing "f" lists "Face..." not every
 *  product that happens to contain an f somewhere in its description. */
function scoreToken(t: string, p: Product, cat: string): number {
  const name = norm(p.name);
  const tagline = norm(p.tagline);
  const other = norm(`${p.description} ${(p.benefits ?? []).join(" ")} ${p.size ?? ""}`);
  let best = 0;
  if (name.startsWith(t)) best = 120;
  else if (wordStart(name, t)) best = 100;
  else if (t.length > 1 && name.includes(t)) best = 70;
  if (wordStart(cat, t)) best = Math.max(best, 60);
  else if (t.length > 1 && cat.includes(t)) best = Math.max(best, 40);
  if (wordStart(tagline, t)) best = Math.max(best, 50);
  else if (t.length > 1 && tagline.includes(t)) best = Math.max(best, 35);
  if (wordStart(other, t)) best = Math.max(best, 30);
  else if (t.length > 2 && other.includes(t)) best = Math.max(best, 20);
  return best;
}

export function searchProducts(query: string, products: Product[], categories: Category[]): Product[] {
  const ts = tokens(query);
  if (!ts.length) return [];
  const catName = new Map(categories.map((c) => [c.id, norm(c.name)]));
  const scored: { p: Product; s: number }[] = [];
  for (const p of products) {
    const cat = catName.get(p.categoryId) ?? "";
    let total = 0;
    let ok = true;
    for (const t of ts) {
      const s = scoreToken(t, p, cat);
      if (!s) { ok = false; break; }
      total += s;
    }
    if (!ok) continue;
    if (p.featured) total += 4;
    if (p.stock === "out_of_stock") total -= 15;
    scored.push({ p, s: total });
  }
  return scored.sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name)).map((x) => x.p);
}

export function searchCategories(query: string, categories: Category[]): Category[] {
  const ts = tokens(query);
  if (!ts.length) return [];
  return categories.filter((c) => ts.every((t) => wordStart(norm(c.name), t) || (t.length > 1 && norm(c.name).includes(t))));
}

export interface Segment { text: string; hit: boolean }

/** Split text so the typed letters can be highlighted (accent-insensitive). */
export function highlight(text: string, query: string): Segment[] {
  const ts = tokens(query);
  if (!ts.length) return [{ text, hit: false }];
  // Accent stripping keeps length for the Latin text we use, so indexes line up.
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (plain.length !== text.length) return [{ text, hit: false }];
  const mark = new Array<boolean>(text.length).fill(false);
  for (const t of ts) {
    const re = new RegExp(`(^|[^a-z0-9])(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(plain))) {
      const start = m.index + (m[1]?.length ?? 0);
      for (let i = start; i < start + t.length; i++) mark[i] = true;
      if (m.index === re.lastIndex) re.lastIndex++;
    }
  }
  const out: Segment[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.hit === mark[i]) last.text += text[i];
    else out.push({ text: text[i] as string, hit: !!mark[i] });
  }
  return out;
}
