import type { ReactElement } from "react";

/** Marks for the ways to pay: the real USDC and USDT tokens, card, bank, and the networks. Decorative: always paired with text. */

interface P { className?: string }
const base = (className?: string) => ({ viewBox: "0 0 32 32", className: className ?? "size-8", "aria-hidden": true as const, focusable: false as const });

export function UsdcIcon({ className }: P) {
  return (
    <svg {...base(className)}>
      <circle cx="16" cy="16" r="16" fill="#2775CA" />
      <path d="M9.4 9.4a9.6 9.6 0 0 0 0 13.2M22.6 9.4a9.6 9.6 0 0 1 0 13.2" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M18.9 12.6c-.5-1-1.5-1.5-2.9-1.5-1.7 0-2.8.8-2.8 2 0 1.3 1 1.8 2.9 2.2l.9.2c1.6.4 2.7 1 2.7 2.4 0 1.5-1.3 2.4-3.1 2.4-1.5 0-2.6-.6-3.1-1.8M16 9.6v1.5m0 9.9v1.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function UsdtIcon({ className }: P) {
  return (
    <svg {...base(className)}>
      <circle cx="16" cy="16" r="16" fill="#26A17B" />
      <path d="M8.4 8.6h15.2v3.2h-6.1v2.1c3.2.2 5.6.9 5.6 1.8s-2.4 1.6-5.6 1.8v6.3h-3.4v-6.3c-3.2-.2-5.6-.9-5.6-1.8s2.4-1.6 5.6-1.8v-2.1H8.4z" fill="#fff" />
      <ellipse cx="16" cy="15.7" rx="4.4" ry=".95" fill="#26A17B" />
    </svg>
  );
}

export function CardIcon({ className }: P) {
  return (
    <svg {...base(className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="7.5" width="25" height="17" rx="3" />
      <path d="M3.5 13h25M8 19.5h6" />
    </svg>
  );
}

export function BankIcon({ className }: P) {
  return (
    <svg {...base(className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12.5 16 5l12 7.5M6.5 12.5h19M8 15.5v7m5.3-7v7m5.4-7v7m5.3-7v7M5 25h22" />
    </svg>
  );
}

function Disc({ fill, className, children }: { fill: string; className?: string; children?: ReactElement | ReactElement[] }) {
  return <svg {...base(className)}><circle cx="16" cy="16" r="16" fill={fill} />{children}</svg>;
}

const W = { fill: "#fff" } as const;

/** Simple brand-coloured marks for each network. */
export function ChainIcon({ id, className }: { id: string; className?: string }) {
  switch (id) {
    case "base":
      return <Disc fill="#0052FF" className={className}><circle cx="16" cy="16" r="7.2" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="38 8" transform="rotate(-20 16 16)" /></Disc>;
    case "ethereum":
      return <Disc fill="#627EEA" className={className}><path d="M16 5.5 9.8 16l6.2 3.7zM16 5.5l6.2 10.5-6.2 3.7zM9.8 17.5 16 26.5V21zM22.2 17.5 16 26.5V21z" {...W} opacity=".95" /></Disc>;
    case "polygon":
      return <Disc fill="#8247E5" className={className}><path d="M16 7.500 23 11.500v9L16 24.500l-7-4v-9z" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinejoin="round" /><path d="M13 14.200 16 12.500l3 1.700v3.600L16 19.500l-3-1.700z" {...W} /></Disc>;
    case "arbitrum":
      return <Disc fill="#213147" className={className}><path d="M16 6.500 7.800 11.200v9.600L16 25.500l8.200-4.700v-9.600z" fill="none" stroke="#28A0F0" strokeWidth="1.800" strokeLinejoin="round" /><text x="16" y="20.500" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Arial, sans-serif" fill="#fff">A</text></Disc>;
    case "optimism":
      return <Disc fill="#FF0420" className={className}><text x="16" y="20.500" textAnchor="middle" fontSize="11.500" fontWeight="700" fontFamily="Arial, sans-serif" fill="#fff">OP</text></Disc>;
    case "bnb":
      return <Disc fill="#F3BA2F" className={className}><path d="M16 12.600 19.400 16 16 19.400 12.600 16zM16 7.500l2.200 2.200L16 11.900 13.800 9.700zM16 20.100l2.200 2.200-2.200 2.200-2.200-2.200zM7.500 16l2.200-2.200L11.900 16l-2.200 2.200zM20.100 16l2.200-2.200 2.200 2.200-2.200 2.200z" {...W} /></Disc>;
    case "solana":
      return (
        <svg {...base(className)}>
          <defs><linearGradient id="solg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#9945FF" /><stop offset="1" stopColor="#14F195" /></linearGradient></defs>
          <circle cx="16" cy="16" r="16" fill="#111" />
          <path d="M10 20.500h12.300l-1.800 2H8.200zM10 9.500h12.300l-1.800 2H8.200zM22.300 15h-12.300l1.800-2h12.300z" fill="url(#solg)" transform="translate(0 .2)" />
        </svg>
      );
    case "arc":
      // The Arc mark: a silver arch with a hook, on a deep blue gradient.
      return (
        <svg viewBox="0 0 400 400" className={className ?? "size-8"} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="arc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#001636" />
              <stop offset="0.62" stopColor="#022a52" />
              <stop offset="1" stopColor="#4f7ea3" />
            </linearGradient>
            <linearGradient id="arc-fg" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#f8fafc" />
              <stop offset="1" stopColor="#a9b6c8" />
            </linearGradient>
            <clipPath id="arc-clip"><circle cx="200" cy="200" r="200" /></clipPath>
          </defs>
          <g clipPath="url(#arc-clip)">
            <rect width="400" height="400" fill="url(#arc-bg)" />
            <path
              d="M75 332C85 190 130 70 205 66C285 62 322 200 331 334C290 312 235 300 178 297L181 252L270 247C268 190 245 112 208 112C160 112 128 230 122 332Z"
              fill="url(#arc-fg)"
            />
          </g>
        </svg>
      );
    default:
      return <Disc fill="#8a6b40" className={className}><circle cx="16" cy="16" r="5" {...W} /></Disc>;
  }
}
