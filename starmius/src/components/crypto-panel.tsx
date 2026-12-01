"use client";

import type { CryptoChain, Token } from "@/data/payments";
import { CopyButton } from "./copy-button";
import { ChainIcon, UsdcIcon, UsdtIcon } from "./pay-icons";

const tone = (token: Token) => (token === "USDC"
  ? { wrap: "border-[#2775CA]/35 bg-[#F4F8FD]", ring: "ring-[#2775CA]", dot: "bg-[#2775CA]" }
  : { wrap: "border-[#26A17B]/35 bg-[#F3FAF7]", ring: "ring-[#26A17B]", dot: "bg-[#26A17B]" });

function Step({ n, title, children, dot }: { n: number; title: string; children: React.ReactNode; dot: string }) {
  return (
    <div className="flex gap-4">
      <span aria-hidden="true" className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium text-white ${dot}`}>{n}</span>
      <div className="min-w-0 flex-1">
        <p className="field-label">{title}</p>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

/** Pay with USDC or USDT: pick a network, send to the address, then paste the transaction hash. */
export function CryptoPanel({ token, chains, chain, onChain, amount, shippingKnown, address, addressReady, tokenContract, hash, onHash }: {
  token: Token; chains: CryptoChain[]; chain: CryptoChain | undefined; onChain: (id: string) => void; amount: string; shippingKnown: boolean;
  address: string; addressReady: boolean; tokenContract?: string; hash: string; onHash: (v: string) => void;
}) {
  const t = tone(token);
  return (
    <div className={`flex flex-col gap-7 border p-6 ${t.wrap}`}>
      <div className="flex items-center gap-4">
        {token === "USDC" ? <UsdcIcon className="size-12 shrink-0" /> : <UsdtIcon className="size-12 shrink-0" />}
        <div>
          <p className="field-label">You will send</p>
          <p className="font-display text-3xl font-medium tabular-nums">{shippingKnown ? amount : `${token} (pick your state)`}</p>
        </div>
      </div>
      {!shippingKnown && <p className="-mt-3 text-xs text-muted">Select your state above to add delivery to this amount.</p>}

      <Step n={1} title="Choose the network" dot={t.dot}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Network">
          {chains.map((c) => {
            const on = chain?.id === c.id;
            return (
              <label key={c.id} className={`flex min-h-12 cursor-pointer items-center gap-3 border bg-white/80 px-3 py-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-champagne-600 ${on ? `border-transparent ring-2 ${t.ring}` : "border-champagne-300/60 hover:border-champagne-500"}`}>
                <input type="radio" name="chain" value={c.id} checked={on} onChange={() => onChain(c.id)} className="sr-only" />
                <ChainIcon id={c.id} className="size-7 shrink-0 rounded-full" />
                <span className="text-sm font-medium">{c.name}</span>
              </label>
            );
          })}
        </div>
        {chain && (
          <p className="mt-3 border-l-2 border-champagne-600 bg-ivory-50 px-4 py-3 text-xs leading-relaxed">
            Send only <strong>{token}</strong> on <strong>{chain.name}</strong>. A different token or network can be lost for good.
          </p>
        )}
      </Step>

      <Step n={2} title="Send to this address" dot={t.dot}>
        {addressReady ? (
          <div className="bg-white/80 p-4">
            <div className="flex items-start justify-between gap-4">
              <code className="break-all text-sm leading-relaxed">{address}</code>
              <CopyButton text={address} />
            </div>
            {tokenContract && <p className="mt-3 break-all border-t border-champagne-300/40 pt-3 text-xs text-muted">{token} token on {chain?.name}: {tokenContract}</p>}
          </div>
        ) : (
          <p className="text-sm text-muted">This network is not available right now. Please choose another way to pay.</p>
        )}
      </Step>

      <Step n={3} title="Paste your transaction hash" dot={t.dot}>
        <input id="hash" className="field font-mono" value={hash} onChange={(e) => onHash(e.target.value)} autoComplete="off" spellCheck={false} placeholder={chain?.family === "solana" ? "Transaction signature" : "0x..."} />
        <p className="mt-2 text-xs leading-relaxed text-muted">Your wallet shows it after sending. We check it on the network, then confirm your order here and on WhatsApp.</p>
      </Step>
    </div>
  );
}
