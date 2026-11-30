import { cn } from "@/lib/cn";

/** A help request's messages, as a chat: your side on the right. Plain text only. */
export function TicketThread({ messages, mine, tz, otherName }: { messages: { id: string; author_kind: "customer" | "staff" | "system"; author_name: string | null; body: string; created_at: string }[]; mine: "customer" | "staff"; tz: string; otherName: string }) {
  const when = (ts: string) => new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date(ts));
  return (
    <ol className="space-y-3">
      {messages.map((m) => {
        if (m.author_kind === "system") return <li key={m.id} className="text-center text-[0.8125rem] text-ink-muted">{m.body} · {when(m.created_at)}</li>;
        const me = m.author_kind === mine;
        return (
          <li key={m.id} className={cn("flex", me ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 ring-1 ring-inset", me ? (mine === "customer" ? "bg-[color-mix(in_srgb,var(--pb)_10%,transparent)] ring-[color-mix(in_srgb,var(--pb)_25%,transparent)]" : "bg-brand-50 ring-brand-100") : "bg-surface ring-line")}>
              <p className="text-[0.75rem] font-semibold text-ink-muted">{m.author_name || (m.author_kind === "staff" ? otherName : "Customer")} · {when(m.created_at)}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-ink">{m.body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
