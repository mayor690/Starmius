"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCatalog } from "./catalog-provider";
import { Sparkle } from "./sparkle";

interface Msg { role: "user" | "assistant"; content: string; failed?: boolean }

const KEY = "starmius:ai-chat";
const NAME = "Starmius AI";
const NOTICE = "Please don't share phone numbers, addresses or health details here.";

const ERRORS: Record<string, string> = {
  busy: "I'm a little busy right now. Please try again in a moment, or message the team directly.",
  limit: "I've answered a lot of questions today. Please message the team directly and they'll help.",
  slow: "You're sending messages quite fast. Give it a few seconds and try again.",
  off: "The assistant isn't available right now. Please message the team directly.",
  error: "Sorry, I couldn't answer that. Please message the team directly.",
};

/** Plain text with a few safe touches: **bold**, bullets, and links to our own pages. No HTML is ever inserted. */
function Rich({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const parts = (line: string) =>
    line.split(/(\*\*[^*]+\*\*|\/(?:product\/[a-z0-9-]+|shop|track|cart|checkout|account|contact))/g).map((p, i) => {
      if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
      if (/^\/(product\/[a-z0-9-]+|shop|track|cart|checkout|account|contact)$/.test(p))
        return <Link key={i} href={p} onClick={onNavigate} className="font-medium text-champagne-700 underline underline-offset-4">{p.startsWith("/product/") ? "View product" : p}</Link>;
      return <Fragment key={i}>{p}</Fragment>;
    });
  return (
    <>
      {text.split("\n").map((line, i) => {
        const bullet = /^\s*[-*•]\s+/.test(line);
        return bullet
          ? <p key={i} className="flex gap-2"><span aria-hidden="true">•</span><span>{parts(line.replace(/^\s*[-*•]\s+/, ""))}</span></p>
          : line.trim() ? <p key={i}>{parts(line)}</p> : <span key={i} className="block h-1.5" />;
      })}
    </>
  );
}

export function AssistantWidget() {
  const { assistant, whatsappBase } = useCatalog();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(KEY);
      const v: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(v)) setMsgs(v.filter((m): m is Msg => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string").slice(-20));
    } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { window.sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch { /* storage unavailable */ }
  }, [msgs]);

  useEffect(() => {
    if (!open) return;
    const small = window.innerWidth < 640;
    const prev = document.body.style.overflow;
    if (small) document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => { window.clearTimeout(id); document.body.style.overflow = prev; };
  }, [open]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, open]);

  const close = useCallback(() => { setOpen(false); triggerRef.current?.focus(); }, []);

  async function send(text: string) {
    const q = text.trim().slice(0, 500);
    if (!q || busy) return;
    const next: Msg[] = [...msgs.filter((m) => !m.failed), { role: "user", content: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-8).map((m) => ({ role: m.role, content: m.content })) }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (res.ok && data.reply) setMsgs([...next, { role: "assistant", content: data.reply }]);
      else setMsgs([...next, { role: "assistant", content: ERRORS[data.error ?? "error"] ?? (ERRORS.error as string), failed: true }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: ERRORS.busy as string, failed: true }]);
    } finally {
      setBusy(false);
    }
  }

  if (!assistant.on) return null;

  const lastQ = [...msgs].reverse().find((m) => m.role === "user")?.content.slice(0, 200) ?? "";
  const waHref = whatsappBase ? `${whatsappBase}?text=${encodeURIComponent(`Hello Starmius, I was chatting with ${NAME} and would like help.${lastQ ? `\n\nMy question: ${lastQ}` : ""}`)}` : null;
  const handoff = () => { void fetch("/api/assistant/handoff", { method: "POST", keepalive: true }).catch(() => undefined); };
  const link = "inline-flex min-h-11 items-center justify-center rounded-full border border-champagne-500/70 px-4 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink hover:bg-ivory-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-600";

  return (
    <>
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Ask ${NAME}`}
          className="fixed bottom-4 right-4 z-[45] inline-flex min-h-12 items-center gap-2 rounded-full border border-champagne-500/60 bg-charcoal-950 px-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-champagne-200 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.7)] transition-colors hover:bg-charcoal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
        >
          <Sparkle className="size-4 text-champagne-300" />
          <span>Ask {NAME}</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`${NAME} chat`}
          onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); close(); } }}
          className="assistant-pop fixed inset-0 z-[65] flex flex-col bg-ivory-50 sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[34rem] sm:max-h-[calc(100vh-2rem)] sm:w-[24rem] sm:border sm:border-champagne-500/50 sm:shadow-2xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-champagne-500/30 bg-charcoal-950 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full border border-champagne-500/60 text-champagne-300"><Sparkle className="size-4" /></span>
              <div>
                <p className="font-display text-xl leading-none text-champagne-200">{NAME}</p>
                <p className="mt-1 text-[0.62rem] uppercase tracking-[0.2em] text-ivory-200">AI assistant · not medical advice</p>
              </div>
            </div>
            <button type="button" onClick={close} aria-label="Close chat" className="grid size-11 place-items-center text-ivory-100 hover:text-champagne-300">
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </header>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {msgs.length === 0 && (
              <div>
                <p className="font-display text-2xl text-ink">Hello, how can I help?</p>
                <p className="mt-1 text-sm text-muted">Ask about products, prices, delivery, payments or your order.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {assistant.suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => void send(s)} className="min-h-11 rounded-full border border-champagne-500/60 bg-white px-4 text-left text-sm text-ink hover:border-champagne-600">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] space-y-1 px-4 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "bg-charcoal-950 text-ivory-50" : "border border-champagne-300/60 bg-white text-ink"}`}>
                  {m.role === "user" ? m.content : <Rich text={m.content} onNavigate={close} />}
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-muted" role="status"><span className="motion-safe:animate-pulse">{NAME} is typing…</span></p>}
            <div ref={endRef} />
          </div>

          <div className="space-y-2 border-t border-champagne-300/50 bg-ivory-100/70 px-4 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.62rem] font-medium uppercase tracking-[0.2em] text-muted">Talk to a person</span>
              {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" onClick={handoff} className={link}>WhatsApp</a>}
              {assistant.telegramUrl && <a href={assistant.telegramUrl} target="_blank" rel="noopener noreferrer" onClick={handoff} className={link}>Telegram</a>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                aria-label={`Message ${NAME}`}
                placeholder="Type your question"
                enterKeyHint="send"
                autoComplete="off"
                className="min-h-12 min-w-0 flex-1 border border-champagne-500/50 bg-white px-3 text-base text-ink outline-none placeholder:text-muted focus:border-champagne-600"
              />
              <button type="submit" disabled={busy || !input.trim()} className="min-h-12 shrink-0 bg-charcoal-950 px-5 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-champagne-200 disabled:opacity-40">Send</button>
            </form>
            <p className="pb-3 text-[0.68rem] leading-snug text-muted">{NOTICE}</p>
          </div>
        </div>
      )}
    </>
  );
}
