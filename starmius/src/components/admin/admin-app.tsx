"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { adminApi } from "@/lib/admin-api";
import type { Category, Product, SiteSettings } from "@/lib/types";
import { CategoryManager } from "./category-manager";
import { OrdersPanel } from "./orders-panel";
import { ProductManager } from "./product-manager";
import { isSettingsTab, SiteSettingsForm, type SettingsTab } from "./site-settings-form";
import { StatsPanel } from "./stats-panel";
import { SubTabs, type TabDef } from "./sub-tabs";

type Section = "orders" | "catalogue" | "stats" | "settings";
type CatalogueTab = "products" | "categories";

const SECTIONS: TabDef<Section>[] = [
  { id: "orders", label: "Orders" },
  { id: "catalogue", label: "Catalogue" },
  { id: "stats", label: "Stats" },
  { id: "settings", label: "Settings" },
];
const CATALOGUE: TabDef<CatalogueTab>[] = [{ id: "products", label: "Products" }, { id: "categories", label: "Categories" }];

/** The address bar remembers where you are (for example #settings/payments), so a refresh or a bookmark lands in the same place. */
function readHash(): { section: Section; sub: string } | null {
  const [a = "", b = ""] = window.location.hash.replace(/^#/, "").split("/");
  return SECTIONS.some((s) => s.id === a) ? { section: a as Section, sub: b } : null;
}

/** Keeps a section's screen alive once opened, so unsaved edits are not lost when you look at another section. */
function Pane({ active, seen, children }: { active: boolean; seen: boolean; children: ReactNode }) {
  if (!seen) return null;
  return <div hidden={!active}>{children}</div>;
}

export function AdminApp({ role, who, initialProducts, initialCategories, initialSettings, paystackConfigured }: {
  role: "owner" | "payments"; who: string; initialProducts: Product[]; initialCategories: Category[]; initialSettings: SiteSettings | null; paystackConfigured: boolean;
}) {
  const router = useRouter();
  const owner = role === "owner";
  const sections = owner ? SECTIONS : SECTIONS.filter((t) => t.id === "orders");
  const [section, setSectionState] = useState<Section>("orders");
  const [catalogueTab, setCatalogueTab] = useState<CatalogueTab>("products");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("contact");
  const [seen, setSeen] = useState<Set<Section>>(new Set<Section>(["orders"]));
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [pending, setPending] = useState(0);

  const go = useCallback((next: Section, sub?: string) => {
    setSectionState(next);
    setSeen((cur) => (cur.has(next) ? cur : new Set(cur).add(next)));
    if (next === "catalogue" && sub === "categories") setCatalogueTab("categories");
    if (next === "catalogue" && sub === "products") setCatalogueTab("products");
    if (next === "settings" && sub && isSettingsTab(sub)) setSettingsTab(sub);
  }, []);

  useEffect(() => {
    const apply = () => { const h = readHash(); if (h && (owner || h.section === "orders")) go(h.section, h.sub); };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [go, owner]);

  const sub = section === "catalogue" ? catalogueTab : section === "settings" ? settingsTab : "";
  useEffect(() => {
    const hash = `#${section}${sub ? `/${sub}` : ""}`;
    if (window.location.hash !== hash) window.history.replaceState(null, "", hash);
  }, [section, sub]);

  // Show the waiting count on the Orders tab from the start, so a new payment is noticed.
  useEffect(() => { adminApi<{ orders: { status: string }[] }>("/api/admin/orders", "GET").then((r) => setPending(r.orders.filter((o) => o.status === "pending").length)).catch(() => undefined); }, []);

  async function signOut() {
    await adminApi("/api/admin/session", "DELETE").catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  }

  const nav = sections.map((t) => (t.id === "orders" ? { ...t, badge: pending } : t));

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <p className="gold-text font-display text-3xl font-medium tracking-[0.2em]">STARMIUS</p>
          <p className="eyebrow mt-2">{owner ? "Owner dashboard" : `Payments desk \u00b7 ${who}`}</p>
        </div>
        <div className="flex items-center gap-6 text-xs uppercase tracking-[0.25em]">
          {owner && <a href="/" target="_blank" rel="noopener noreferrer" className="text-champagne-700 hover:text-ink">View shop</a>}
          <button type="button" onClick={() => void signOut()} className="text-muted hover:text-ink">Sign out</button>
        </div>
      </header>

      <SubTabs tabs={nav} value={section} onChange={(id) => go(id)} label="Dashboard sections" variant="main" idPrefix="admin" />

      <div role="tabpanel" id={`admin-panel-${section}`} aria-labelledby={`admin-tab-${section}`} className="mt-10">
        <Pane active={section === "orders"} seen={seen.has("orders")}>
          <OrdersPanel onPending={setPending} owner={owner} />
        </Pane>
        {owner && (
          <Pane active={section === "catalogue"} seen={seen.has("catalogue")}>
            <h2 className="font-display text-3xl font-medium">Catalogue</h2>
            <div className="mt-6"><SubTabs tabs={CATALOGUE} value={catalogueTab} onChange={setCatalogueTab} label="Catalogue sections" idPrefix="catalogue" /></div>
            <p className="mt-5 text-sm text-muted">{catalogueTab === "products" ? "Everything you sell: prices in naira and dollars, stock, pictures and descriptions." : "The groups shoppers filter by on the Shop page."}</p>
            <div className="mt-8">
              {catalogueTab === "products" && <ProductManager products={products} categories={categories} onChange={setProducts} />}
              {catalogueTab === "categories" && <CategoryManager categories={categories} products={products} onChange={setCategories} />}
            </div>
          </Pane>
        )}
        {owner && <Pane active={section === "stats"} seen={seen.has("stats")}><StatsPanel /></Pane>}
        {owner && initialSettings && (
          <Pane active={section === "settings"} seen={seen.has("settings")}>
            <SiteSettingsForm initial={initialSettings} paystackConfigured={paystackConfigured} tab={settingsTab} onTab={setSettingsTab} />
          </Pane>
        )}
      </div>
    </div>
  );
}
