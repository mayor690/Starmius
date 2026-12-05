import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/data/site";
import { getAllProducts, getCategories, getProductsByCategory } from "@/lib/products";
import { searchProducts } from "@/lib/search";
import { BannerSlot } from "@/components/banner-slot";
import { CategoryFilter } from "@/components/category-filter";
import { ProductGrid } from "@/components/product-card";
import { SearchPill } from "@/components/search-pill";
import { SectionHeading } from "@/components/section-heading";

type Params = Promise<{ category?: string; q?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const { q } = await searchParams;
  return q?.trim()
    ? { title: `Search: ${q.trim().slice(0, 60)}`, robots: { index: false, follow: true } }
    : { title: site.shop.title, description: site.shop.intro };
}

export default async function ShopPage({ searchParams }: { searchParams: Params }) {
  const { category, q: rawQ } = await searchParams;
  const q = rawQ?.trim().slice(0, 80) ?? "";
  const categories = await getCategories();
  const active = q ? undefined : categories.find((c) => c.id === category);
  const list = q ? searchProducts(q, await getAllProducts(), categories) : await getProductsByCategory(active?.id);

  return (
    <div className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-32">
      <SectionHeading
        eyebrow={q ? "Search" : site.shop.eyebrow}
        title={q ? `Results for \u201c${q}\u201d` : active?.name ?? site.shop.title}
        intro={q ? `${list.length} ${list.length === 1 ? "product" : "products"} found.` : active?.description ?? site.shop.intro}
      />
      <div className="mt-10"><SearchPill query={q || undefined} /></div>
      {q && (
        <p className="mt-4 text-center text-sm"><Link href="/shop" className="font-medium text-champagne-700 underline underline-offset-4">Clear search</Link></p>
      )}
      <div className="mb-20 mt-10"><CategoryFilter active={active?.id} /></div>
      {!q && <BannerSlot placement="shop" className="mb-16" />}
      <ProductGrid products={list} empty={q ? `No products match \u201c${q}\u201d. Try a shorter word.` : site.shop.empty} />
    </div>
  );
}
