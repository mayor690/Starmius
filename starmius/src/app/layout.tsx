import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { headers } from "next/headers";
import { site } from "@/data/site";
import { AuthProvider } from "@/components/auth-provider";
import { AssistantWidget } from "@/components/assistant-widget";
import { SearchProvider } from "@/components/search-provider";
import { CartProvider } from "@/components/cart-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CatalogProvider } from "@/components/catalog-provider";
import { Analytics } from "@/components/analytics";
import { BannerSlot } from "@/components/banner-slot";
import { HideOnAdmin } from "@/components/hide-on-admin";
import { getAllProducts, getAssistantPublic, getBank, getCategories, getCarouselSeconds, getPaystackOn, getShipping, getUsdc, getWhatsappBase } from "@/lib/store";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-cormorant", display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

/**
 * The address used for share links and share images. NEXT_PUBLIC_SITE_URL wins when it is set to the real site.
 * Otherwise the address the visitor actually used is read from the request, so previews and custom domains just work.
 */
async function siteBase(): Promise<URL> {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env && !/localhost|127\.0\.0\.1/.test(env)) return new URL(env);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return new URL(site.url);
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.)/.test(host) ? "http" : "https");
  return new URL(`${proto}://${host}`);
}

export async function generateMetadata(): Promise<Metadata> {
  const name = `${site.name} ${site.descriptor}`;
  const title = `${name} | ${site.tagline}`;
  return {
    metadataBase: await siteBase(),
    title: { default: title, template: `%s | ${name}` },
    description: site.description,
    applicationName: name,
    keywords: ["skincare", "face cream", "body cream", "beauty products", "Nigeria", "Starmius"],
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: site.name, statusBarStyle: "black-translucent" },
    // The share picture comes from opengraph-image.png and twitter-image.png in this folder.
    openGraph: { siteName: name, locale: site.locale, type: "website", title, description: site.description, url: "/" },
    twitter: { card: "summary_large_image", title, description: site.description },
  };
}

// Matches the dark header, so phone browsers colour their bar to suit.
export const viewport: Viewport = { themeColor: "#141211", colorScheme: "light" };

// Catalogue and contact details are edited by the owner at runtime, so pages render per request.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [products, categories, whatsappBase, shipping, carouselSeconds, usdc, bank, paystackOn, assistant] = await Promise.all([getAllProducts(), getCategories(), getWhatsappBase(), getShipping(), getCarouselSeconds(), getUsdc(), getBank(), getPaystackOn(), getAssistantPublic()]);
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <AuthProvider>
          <CatalogProvider products={products} categories={categories} whatsappBase={whatsappBase} shipping={shipping} carouselMs={carouselSeconds * 1000} usdc={usdc} bank={bank} paystackOn={paystackOn} assistant={assistant}>
            <CartProvider>
              <SearchProvider>
              <Analytics />
              <HideOnAdmin><BannerSlot placement="top" /><Header /></HideOnAdmin>
              <HideOnAdmin><BannerSlot placement="popup" /><AssistantWidget /></HideOnAdmin>
              <main>{children}</main>
              <HideOnAdmin><BannerSlot placement="bottom" /><Footer /></HideOnAdmin>
              </SearchProvider>
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
