"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ShippingConfig } from "@/lib/shipping";
import type { BankSettings, Category, Product, UsdcSettings } from "@/lib/types";

interface CatalogValue {
  products: Product[];
  categories: Category[];
  /** Business WhatsApp link (no text), e.g. https://wa.me/234... */
  whatsappBase: string | null;
  shipping: ShippingConfig;
  /** Milliseconds between carousel pictures. 0 means no auto-advance. */
  carouselMs: number;
  usdc: UsdcSettings;
  bank: BankSettings;
  /** Card payments (Paystack) are switched on and set up. */
  paystackOn: boolean;
  /** The Starmius AI helper: on only when switched on and a key is set. */
  assistant: { on: boolean; suggestions: string[]; telegramUrl: string | null };
}

const CatalogContext = createContext<CatalogValue>({ products: [], categories: [], whatsappBase: null, shipping: { defaultNGN: 0, defaultUSDC: 0, zones: [], cityRules: [] }, carouselMs: 5000, usdc: { evmAddress: "", solanaAddress: "", disabledChains: [], disabledTokens: [] }, bank: { enabled: false, bankName: "", accountName: "", accountNumber: "", note: "" }, paystackOn: true, assistant: { on: false, suggestions: [], telegramUrl: null } });

export function CatalogProvider({ products, categories, whatsappBase, shipping, carouselMs, usdc, bank, paystackOn, assistant, children }: CatalogValue & { children: ReactNode }) {
  return <CatalogContext.Provider value={{ products, categories, whatsappBase, shipping, carouselMs, usdc, bank, paystackOn, assistant }}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);
