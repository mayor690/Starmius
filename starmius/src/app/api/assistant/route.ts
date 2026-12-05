import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { askGemini, buildContext, cleanTurns, findOrderRefs, geminiConfigured, orderFacts, RULES } from "@/lib/assistant";
import { bumpAsked } from "@/lib/assistant-usage";
import { getAssistantSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Per-visitor limits, kept in memory. The daily cap in settings is the shared, durable limit.
const hits = new Map<string, number[]>();
function tooFast(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  const lastMinute = list.filter((t) => now - t < 60_000).length;
  if (lastMinute >= 8 || list.length >= 60) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 2500) break; }
  return false;
}
const ipOf = (req: Request) => req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const ai = await getAssistantSettings();
  if (!ai.enabled || !geminiConfigured()) return json({ error: "off" }, 503);
  if (tooFast(ipOf(req))) return json({ error: "slow" }, 429);

  const text = await req.text();
  if (text.length > 8000) return json({ error: "too_long" }, 413);
  let body: { messages?: unknown };
  try { body = JSON.parse(text) as { messages?: unknown }; } catch { return json({ error: "bad_request" }, 400); }
  const turns = cleanTurns(body.messages);
  if (!turns) return json({ error: "bad_request" }, 400);

  if (!(await bumpAsked(ai.dailyCap).catch(() => false))) return json({ error: "limit" }, 429);

  const refs = findOrderRefs(turns[turns.length - 1]!.content);
  const [context, facts] = await Promise.all([buildContext(), refs.length ? orderFacts(refs) : Promise.resolve("")]);
  const result = await askGemini(`${RULES}\n\nSTORE FACTS:\n${context}`, turns, facts);
  if (!result.ok) return json({ error: result.kind }, result.kind === "busy" ? 503 : 502);
  return json({ reply: result.text });
}
