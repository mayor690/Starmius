"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { checkoutConfig } from "@/data/checkout";
import { payments, type PaymentMethod, type Token } from "@/data/payments";
import { site } from "@/data/site";
import { formatNGN, formatToken } from "@/lib/format";
import { NIGERIA_STATES, OUTSIDE_NIGERIA } from "@/lib/shipping";
import { priceCart } from "@/lib/pricing";
import { buildOrderMessage, cleanCustomer, whatsappUrl } from "@/lib/order-message";
import { USDC_WA_KEY } from "./whatsapp-notify";
import { track } from "@/lib/track";
import { addressProblem } from "@/lib/usdc";
import { useAuth } from "./auth-provider";
import { useCart } from "./cart-provider";
import { useCatalog } from "./catalog-provider";
import { BankPanel } from "./bank-panel";
import { CryptoPanel } from "./crypto-panel";
import { Thumb } from "./item-thumbs";
import { PaymentMethods } from "./payment-methods";
import { CityField } from "./city-field";
import { AddressPicker, SaveControls, type SaveChoice } from "./address-picker";
import { useAddressBook } from "./use-address-book";
import { MAX_ADDRESSES } from "@/lib/address-book";
import { OrderTotals } from "./order-totals";

const REF_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newOrderRef(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `STM-${Array.from(bytes, (b) => REF_CHARS[b % REF_CHARS.length]).join("")}`;
}

const EVM_HASH = /^0x[a-fA-F0-9]{64}$/;
const SOL_SIG = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;

export function CheckoutForm() {
  const router = useRouter();
  const { selectedLines: lines, lines: bag, hydrated, removeMany } = useCart();
  const { session } = useAuth();

  const { usdc, bank, paystackOn } = useCatalog();
  // Naira, bank transfer when it is set up, plus each crypto token the owner has not switched off.
  const methods = payments.methods.filter((m) => {
    if (!m.enabled) return false;
    if (m.id === "naira") return paystackOn;
    if (m.id === "bank") return bank.enabled && Boolean(bank.accountNumber);
    return !usdc.disabledTokens.includes(m.id === "usdc" ? "USDC" : "USDT");
  });

  const [method, setMethod] = useState<PaymentMethod["id"]>(methods[0]?.id ?? "naira");
  const [values, setValues] = useState<Record<string, string>>({});
  const token: Token | null = method === "usdc" ? "USDC" : method === "usdt" ? "USDT" : null;
  const chains = useMemo(
    () => (token ? payments.crypto.chains.filter((c) => c.enabled && c.tokens[token] && !usdc.disabledChains.includes(c.id)) : []),
    [token, usdc.disabledChains],
  );
  const [chainId, setChainId] = useState("");
  const [hash, setHash] = useState("");
  // The order reference goes in the transfer narration, so it is fixed before the customer pays.
  const [orderRef] = useState(newOrderRef);
  const [senderName, setSenderName] = useState("");
  const [transferRef, setTransferRef] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!session) return;
    setValues((v) => ({
      ...(session.name ? { fullName: session.name } : {}),
      ...(session.email ? { email: session.email } : {}),
      ...v,
    }));
  }, [session]);

  // Saved delivery details: pick one, tweak it, or deliver somewhere else.
  const verified = session?.verified === true;
  const book = useAddressBook(verified);
  const [choice, setChoice] = useState("new");
  const [saveIt, setSaveIt] = useState(true);
  const [saveLabel, setSaveLabel] = useState("");
  const [saveMode, setSaveMode] = useState<SaveChoice>("update");
  const appliedDefault = useRef(false);
  const picked = book.list.find((a) => a.id === choice);
  const DELIVERY_FIELDS = ["fullName", "phone", "address", "city", "state", "notes"] as const;
  const changed = picked ? DELIVERY_FIELDS.some((f) => (values[f] ?? "").trim() !== picked[f]) : false;

  function choose(id: string) {
    setChoice(id); setSaveMode("update"); setError("");
    const a = book.list.find((x) => x.id === id);
    setValues((v) => a
      ? { ...v, fullName: a.fullName, phone: a.phone, address: a.address, city: a.city, state: a.state, notes: a.notes, email: a.email || v.email || session?.email || "" }
      : { email: v.email ?? session?.email ?? "" });
  }

  // The default address fills the form once, as soon as the saved list is ready.
  useEffect(() => {
    if (!book.ready || appliedDefault.current) return;
    appliedDefault.current = true;
    const d = book.list.find((a) => a.isDefault) ?? book.list[0];
    if (d) choose(d.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.ready]);

  /** Keeps the details for next time, if the customer wants that. Never blocks the order. */
  function rememberDetails() {
    if (!saveIt) return;
    const c = cleanCustomer(values);
    if (!c.fullName || !c.phone || !c.address || !c.city || !c.state) return;
    if (picked && !changed) return;
    const label = saveLabel.trim() || picked?.label || (book.list.length ? `Address ${book.list.length + 1}` : "Home");
    const fields = { label, fullName: c.fullName, email: c.email, phone: c.phone, address: c.address, city: c.city, state: c.state, notes: c.notes };
    if (picked && saveMode === "update") void book.save({ ...fields, label: picked.label }, { id: picked.id });
    else void book.save(fields);
  }

  const { whatsappBase, products, shipping } = useCatalog();
  // Delivery fee depends on the chosen state, so totals are recomputed here.
  const priced = useMemo(() => priceCart(lines, products, shipping, values.state, values.city), [lines, products, shipping, values.state, values.city]);
  // A chain that does not offer the chosen token (for example Arc has no USDT) falls back to the first one that does.
  const chain = useMemo(() => chains.find((c) => c.id === chainId) ?? chains[0], [chains, chainId]);
  const tokenInfo = chain && token ? chain.tokens[token] : undefined;
  const address = chain ? (chain.family === "evm" ? usdc.evmAddress : usdc.solanaAddress) : "";
  const addressReady = address !== "" && !addressProblem(chain?.family ?? "evm", address);

  // Which networks work for each token, shown as little icons on the payment cards.
  const netsByMethod = useMemo(() => {
    const ok = (t: Token) => payments.crypto.chains.filter((c) => c.enabled && c.tokens[t] && !usdc.disabledChains.includes(c.id)).map((c) => c.id);
    return { usdc: ok("USDC"), usdt: ok("USDT") };
  }, [usdc.disabledChains]);

  if (!hydrated) return <p className="py-24 text-center text-muted">Loading</p>;
  if (!priced.items.length) {
    const noneTicked = bag.length > 0;
    return (
      <div className="flex flex-col items-center gap-8 py-24 text-center">
        <p className="max-w-sm text-muted">{noneTicked ? "No items are selected for payment. Tick the items you want to pay for in your bag." : site.cart.empty}</p>
        {noneTicked
          ? <Link href="/cart" className="btn btn-primary">Back to your bag</Link>
          : <Link href="/shop" className="btn btn-outline">{site.cart.continue}</Link>}
      </div>
    );
  }

  const set = (name: string, v: string) => setValues((p) => ({ ...p, [name]: v }));

  async function payNaira() {
    setBusy(true);
    rememberDetails();
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines, customer: values }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Could not start payment.");
      window.location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start payment.");
      setBusy(false);
    }
  }

  /** Saves the order on the server, then opens WhatsApp with a message built from the server's own amounts. */
  async function confirmOffline(kind: "bank" | "crypto") {
    if (!priced.shippingKnown) { setError("Please select your state so delivery can be added."); return; }
    if (!whatsappBase) { setError("WhatsApp contact is not configured."); return; }
    if (kind === "crypto") {
      if (!chain || !token || !addressReady) { setError("Crypto payment is not available right now."); return; }
      const valid = chain.family === "evm" ? EVM_HASH.test(hash.trim()) : SOL_SIG.test(hash.trim());
      if (!valid) { setError("Please paste a valid transaction hash for the selected chain."); return; }
    }
    setBusy(true);
    // Open the WhatsApp tab now, while the tap still counts, and fill it in once the order is saved.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: kind === "bank" ? "bank" : method, ref: orderRef, items: lines, customer: values,
          ...(kind === "bank" ? { senderName, transferRef } : { chainId: chain?.id, txHash: hash.trim() }),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string; ref?: string; amountNGN?: number; shippingNGN?: number; amountUSD?: number; shippingUSD?: number;
        items?: { name: string; qty: number; lineNGN: number; lineUSD?: number }[];
      };
      if (!res.ok || !data.ref || !data.items || data.amountNGN === undefined) throw new Error(data.error ?? "We could not record your order. Please try again.");

      const crypto = kind === "crypto" && token;
      const message = buildOrderMessage({
        method: kind,
        ...(crypto ? { token, chain: chain?.name, hash: hash.trim() } : { senderName: senderName.trim(), transferRef: transferRef.trim() }),
        reference: data.ref,
        customer: cleanCustomer(values),
        items: data.items.map((i) => ({ name: i.name, qty: i.qty, total: crypto ? formatToken(i.lineUSD ?? 0, token) : formatNGN(i.lineNGN) })),
        delivery: crypto ? formatToken(data.shippingUSD ?? 0, token) : formatNGN(data.shippingNGN ?? 0),
        totalPaid: crypto ? formatToken(data.amountUSD ?? 0, token) : formatNGN(data.amountNGN),
        trackUrl: `${window.location.origin}/track?ref=${encodeURIComponent(data.ref)}`,
      });
      const url = whatsappUrl(message, whatsappBase);
      if (!url) throw new Error("WhatsApp contact is not configured.");
      try { sessionStorage.setItem(USDC_WA_KEY, url); } catch { /* storage unavailable */ }
      if (tab) tab.location.href = url;
      rememberDetails();
      removeMany(lines.map((l) => l.slug));
      router.push(`/checkout/complete?method=${kind === "bank" ? "bank" : method}&ref=${encodeURIComponent(data.ref)}`);
    } catch (e) {
      tab?.close();
      setError(e instanceof Error ? e.message : "We could not record your order. Please try again.");
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    track({ t: method === "naira" ? "co" : method === "bank" ? "bank" : "usdc" });
    if (method === "naira") void payNaira();
    else if (method === "bank") void confirmOffline("bank");
    else void confirmOffline("crypto");
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-16 lg:grid-cols-[1.5fr_1fr]">
      <div className="flex flex-col gap-12">
        <section aria-labelledby="details" className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
          <h2 id="details" className="eyebrow sm:col-span-2">{book.ready && book.list.length > 0 ? "Deliver to" : "Your details"}</h2>
          {book.ready && book.list.length > 0 && <AddressPicker list={book.list} choice={choice} onChoose={choose} />}
          {checkoutConfig.fields.map((f) => (
            <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
              <label htmlFor={f.name} className="field-label">{f.label}</label>
              {f.type === "state" ? (
                <select id={f.name} name={f.name} required autoComplete={f.autoComplete} className="field" value={values[f.name] ?? ""} onChange={(e) => setValues((p) => ({ ...p, state: e.target.value, city: "" }))}>
                  <option value="" disabled>Select your state</option>
                  {NIGERIA_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  <option value={OUTSIDE_NIGERIA}>{OUTSIDE_NIGERIA}</option>
                </select>
              ) : f.type === "city" ? (
                <CityField key={values.state ?? ""} id={f.name} state={values.state ?? ""} value={values.city ?? ""} onChange={(v) => set("city", v)} autoComplete={f.autoComplete} />
              ) : f.type === "textarea" ? (
                <textarea id={f.name} name={f.name} rows={2} className="field resize-none" value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              ) : (
                <input id={f.name} name={f.name} type={f.type} required={f.required} autoComplete={f.autoComplete} className="field" value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              )}
            </div>
          ))}
          <SaveControls
            enabled={saveIt} onEnabled={setSaveIt} label={saveLabel} onLabel={setSaveLabel}
            picked={picked} changed={changed} mode={saveMode} onMode={setSaveMode} verified={verified} atLimit={book.list.length >= MAX_ADDRESSES}
          />
        </section>

        <section aria-labelledby="payment" className="flex flex-col gap-6">
          <div>
            <h2 id="payment" className="eyebrow">Payment</h2>
            <p className="mt-2 text-sm text-muted">Choose what suits you. Every order gets a reference you can track.</p>
          </div>
          <PaymentMethods methods={methods} value={method} onChange={(id) => { setMethod(id as typeof method); setError(""); }} chains={netsByMethod} />

          {method === "bank" && (
            <BankPanel bank={bank} reference={orderRef} totalNGN={priced.totalNGN} shippingKnown={priced.shippingKnown} steps={checkoutConfig.bankSteps}
              senderName={senderName} onSender={setSenderName} transferRef={transferRef} onTransferRef={setTransferRef} />
          )}

          {token && (
            <CryptoPanel
              token={token} chains={chains} chain={chain} onChain={setChainId} amount={formatToken(priced.totalUSDC, token)} shippingKnown={priced.shippingKnown}
              address={address} addressReady={addressReady} tokenContract={tokenInfo?.contract} hash={hash} onHash={setHash}
            />
          )}

          <ul className="grid gap-3 text-xs text-muted sm:grid-cols-3" aria-label="Why you can order with confidence">
            {[
              ["Every order is tracked", "Follow it from payment to delivery."],
              ["Confirmed by people", "We check each payment before we pack."],
              ["Talk to us any time", "Your order details go straight to our WhatsApp."],
            ].map(([t, d]) => (
              <li key={t} className="border-t border-champagne-500/60 pt-3"><span className="block font-medium text-ink">{t}</span>{d}</li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="h-fit border border-champagne-300/50 bg-ivory-100/60 p-8">
        <h2 className="eyebrow mb-6">Summary</h2>
        <ul className="mb-8 flex flex-col gap-3 text-sm">
          {priced.items.map((i) => (
            <li key={i.product.slug} className="flex items-center gap-4">
              <Thumb item={{ name: i.product.name, qty: i.qty, image: i.product.images[0] }} size={52} />
              <span className="min-w-0 flex-1 leading-snug">{i.product.name}<span className="block text-xs text-muted">Qty {i.qty}</span></span>
            </li>
          ))}
        </ul>
        <OrderTotals priced={priced} />
        {error && <p role="alert" className="mt-6 text-sm text-red-800">{error}</p>}
        <button type="submit" className="btn btn-primary mt-8 w-full" disabled={busy || (token !== null && !addressReady)}>
          {busy ? "Please wait" : method === "naira" ? "Pay in Naira" : method === "bank" ? "I have paid, confirm on WhatsApp" : "Confirm on WhatsApp"}
        </button>
        <p className="mt-5 text-center text-xs leading-relaxed text-muted">{site.shipping.note}</p>
      </aside>
    </form>
  );
}
