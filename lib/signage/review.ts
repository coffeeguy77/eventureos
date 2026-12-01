import "server-only";
import { ANTHROPIC_URL, anthropicHeaders, parseJSONObject } from "@/lib/ai/claude";

/**
 * The annual price review (server): Claude searches the web for what has changed in the last year — sign and print
 * material costs, ACT/Australian wage rates, energy and freight, and what other Australian businesses charge — and
 * suggests a percentage change per price group, with sources. Nothing changes until a manager approves it, and even
 * then it lands in a draft price book that still has to be published.
 *
 * Uses the Messages API web search tool (web_search_20250305) — see
 * https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
 */
export interface Finding { topic: string; change_pct: number | null; explanation: string; sources: { title: string; url: string }[] }
export interface GroupChange { group: string; change_pct: number; reason: string }

type Block = { type: string; text?: string; content?: unknown; citations?: { url?: string; title?: string }[] };

const MODEL = () => process.env.SIGNAGE_REVIEW_MODEL?.trim() || process.env.AI_MODEL?.trim() || "claude-sonnet-4-6";

export async function researchPrices(input: { business: string; groups: { group: string; count: number; sample: string }[]; lastReview: string | null }): Promise<{ summary: string; findings: Finding[]; changes: GroupChange[] }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("The price review needs the Claude API key (ANTHROPIC_API_KEY) set in Vercel.");
  const system = [
    "You help an Australian signage, print and 3D printing business in Canberra review its prices once a year.",
    "Search the web for evidence from the last 12 months only, and cite it. Prefer official and primary sources: Australian Bureau of Statistics (PPI, CPI, wage price index), Fair Work Commission annual wage review, supplier and distributor price notices for sign materials (vinyl, ACM, acrylic, inks, filament), energy and freight price changes, and published prices of other Australian sign and print businesses.",
    "Never invent a number. If you can't find evidence for a group, give change_pct 0 and say so.",
    "Reply with ONE JSON object only: {\"summary\": string (3 sentences, plain English), \"findings\": [{\"topic\": string, \"change_pct\": number|null, \"explanation\": string, \"source_urls\": string[]}], \"changes\": [{\"group\": string (exactly as given), \"change_pct\": number (e.g. 4.5 for +4.5%), \"reason\": string}]}.",
  ].join("\n");
  const user = `Business: ${input.business}, Canberra ACT.\nLast review: ${input.lastReview ?? "never"}.\nPrice groups (name — number of prices — examples):\n${input.groups.map((g) => `- ${g.group} — ${g.count} — ${g.sample}`).join("\n")}\n\nResearch what has changed and suggest a percentage change for each group.`;
  let messages: { role: "user" | "assistant"; content: unknown }[] = [{ role: "user", content: user }];
  const blocks: Block[] = [];
  for (let turn = 0; turn < 4; turn++) {
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST", headers: anthropicHeaders(key), signal: AbortSignal.timeout(170_000),
      body: JSON.stringify({ model: MODEL(), max_tokens: 6000, system, messages,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 12, user_location: { type: "approximate", city: "Canberra", region: "Australian Capital Territory", country: "AU", timezone: "Australia/Sydney" } }] }),
    });
    if (!res.ok) throw new Error(`The research didn't run (Claude API ${res.status}: ${(await res.text()).slice(0, 200)})`);
    const j = (await res.json()) as { content: Block[]; stop_reason: string };
    blocks.push(...j.content);
    if (j.stop_reason !== "pause_turn") break;
    messages = [...messages, { role: "assistant", content: j.content }];       // continue a paused search turn unchanged
  }
  // the only sources we accept are pages the search actually returned
  const seen = new Map<string, string>();
  for (const b of blocks) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content as { url?: string; title?: string }[]) if (r.url) seen.set(r.url, r.title ?? r.url);
    for (const c of b.citations ?? []) if (c.url) seen.set(c.url, c.title ?? c.url);
  }
  const text = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
  const obj = parseJSONObject(text) as { summary?: string; findings?: { topic?: string; change_pct?: number | null; explanation?: string; source_urls?: string[] }[]; changes?: { group?: string; change_pct?: number; reason?: string }[] };
  const groups = new Set(input.groups.map((g) => g.group));
  const pct = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.max(-30, Math.min(30, Math.round(n * 10) / 10)) : 0; };
  return {
    summary: String(obj.summary ?? "").slice(0, 1200),
    findings: (obj.findings ?? []).slice(0, 20).map((f) => ({
      topic: String(f.topic ?? "").slice(0, 200), change_pct: f.change_pct == null ? null : pct(f.change_pct), explanation: String(f.explanation ?? "").slice(0, 1200),
      sources: (f.source_urls ?? []).filter((u) => seen.has(u)).slice(0, 6).map((u) => ({ url: u, title: seen.get(u)!.slice(0, 200) })),
    })),
    changes: (obj.changes ?? []).filter((c) => groups.has(String(c.group))).map((c) => ({ group: String(c.group), change_pct: pct(c.change_pct), reason: String(c.reason ?? "").slice(0, 600) })),
  };
}

/** Round a new price to a sensible step: to 5c under $10, 10c under $100, else to the dollar. */
export function roundPrice(cents: number) {
  const step = cents < 1000 ? 5 : cents < 10000 ? 10 : 100;
  return Math.round(cents / step) * step;
}
