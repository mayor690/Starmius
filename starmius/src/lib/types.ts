import type { Token } from "@/data/payments";
import type { ShippingConfig } from "./shipping";

export type StockStatus = "in_stock" | "low_stock" | "preorder" | "out_of_stock";

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface Product {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  categoryId: string;
  priceNGN: number;
  priceUSDC: number;
  stock: StockStatus;
  /** Items left. Leave out to not track a count. 0 means sold out. */
  quantity?: number;
  /** Paths under /public (e.g. "/products/glow-cream.jpg") or allowed remote URLs. Empty is fine. */
  images: string[];
  size?: string;
  featured?: boolean;
  benefits?: string[];
  ingredients?: string;
  howToUse?: string;
}

export interface SocialLink {
  id: string;
  label: string;
  handle?: string;
  url: string;
  /** Icon key from components/icons.tsx */
  icon: string;
  showInFooter?: boolean;
  showInContact?: boolean;
}

/** Bank transfer details shown to customers at checkout. Public by design. */
export interface BankSettings {
  enabled: boolean;
  bankName: string;
  accountName: string;
  /** Ten digits (NUBAN). */
  accountNumber: string;
  /** Extra line shown under the details, e.g. "Transfers from any bank or P2P app are fine". */
  note: string;
}

/** Where crypto (USDC and USDT) payments are received. Chain definitions and token contracts stay in data/payments.ts. */
export interface UsdcSettings {
  /** One address that works on every EVM chain. Empty until you set it. */
  evmAddress: string;
  solanaAddress: string;
  /** Chain ids switched off at checkout. */
  disabledChains: string[];
  /** Tokens switched off at checkout (USDC or USDT). */
  disabledTokens: Token[];
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string;
  href?: string;
  icon: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface InfoBlock {
  label: string;
  lines: string[];
}

/** Owner-editable site details. The phone number is never stored; it is fixed in data/contact.ts. */
export interface SiteSettings {
  socials: SocialLink[];
  /** Shown on the contact page and in the footer. */
  phone: string;
  email: string;
  brandHandle: string;
  address: InfoBlock | null;
  hours: InfoBlock | null;
  /** "Only N left" shows once a tracked product has this many or fewer. */
  lowStockThreshold: number;
  shipping: ShippingConfig;
  banners: Banner[];
  /** Seconds between pictures in carousels. 0 turns auto-advance off. */
  carouselSeconds: number;
  usdc: UsdcSettings;
  bank: BankSettings;
  /** Show the card payment option (Paystack). Switch off if Paystack is unavailable. */
  paystackEnabled: boolean;
  /** Master switch for every banner, overlay and ad. Off hides them all without deleting anything. */
  adsEnabled: boolean;
  overlayFrequency: OverlayFrequency;
  assistant: AssistantSettings;
}

export interface Contact {
  brandHandle: string;
  channels: ContactChannel[];
  address: InfoBlock | null;
  hours: InfoBlock | null;
}

export type BannerType = "ad" | "promo" | "hot_sale";
export type BannerPlacement = "top" | "home" | "shop" | "popup" | "bottom";
export type BannerDevice = "all" | "mobile" | "desktop";
/** How often the homepage overlay may show again for the same visitor. */
export type OverlayFrequency = "session" | "6h" | "12h" | "24h" | "3d" | "7d";
export type BannerTone = "charcoal" | "champagne" | "ivory";

/** An advert, promotion or hot sale shown on the storefront. Managed in the dashboard. */
export interface Banner {
  id: string;
  type: BannerType;
  /** top: header bar (own promotion or sponsored). home / shop: cards in the page. popup: dims the homepage until closed (own only). bottom: ad above the footer, for sponsors. */
  placement: BannerPlacement;
  title: string;
  text?: string;
  /** Small label. Defaults to the banner type (Hot sale, Promo, Featured). */
  badge?: string;
  ctaLabel?: string;
  /** Site path such as /shop?category=enlargements, or a full https:// link. */
  ctaHref?: string;
  /** Optional background photo, uploaded in the dashboard. */
  image?: string;
  /** Optional item photos (for example a product), shown as a framed picture next to the text. Two to four become a carousel. */
  itemImages?: string[];
  /** True for a business paying for this space. Shown as "Sponsored". When unset, a banner with an advertiser counts as sponsored. */
  sponsored?: boolean;
  /** The business paying for this space. Shown to visitors as "Sponsored by ...". */
  advertiser?: string;
  /** Bottom banner only: a picture with a link, or HTML ad code that runs in an isolated frame. */
  mode?: "image" | "html";
  /** Bottom banner, HTML mode: the embed code. Only the owner can add or change it. */
  html?: string;
  /** Bottom banner, HTML mode: frame height in pixels. */
  heightPx?: number;
  /** Bottom banner: which screens it shows on. */
  device?: BannerDevice;
  /** Bottom banner: stays pinned to the bottom of the screen, with a close button. */
  sticky?: boolean;
  /** What the advertiser paid you (NGN). Only used for your Stats page. */
  adRevenueNGN?: number;
  tone: BannerTone;
  active: boolean;
  /** Optional YYYY-MM-DD window (Nigeria time). Empty means no limit. */
  startsAt?: string;
  endsAt?: string;
}

/** The Starmius AI chat helper. Off until switched on here and GEMINI_API_KEY is set on the server. */
export interface AssistantSettings {
  enabled: boolean;
  /** Extra facts, policies and tone the owner wants the assistant to follow. */
  knowledge: string;
  /** Most questions answered per day across all visitors. */
  dailyCap: number;
  /** Tap-to-ask examples shown when the chat opens. */
  suggestions: string[];
}
