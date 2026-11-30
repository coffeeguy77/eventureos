import Link from "next/link";
import { requireOrg } from "@/lib/context";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState } from "@/components/ui/card";
import { TICKET_STATUS } from "@/lib/wholesale/ticket-kinds";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help requests" };

/** Customers' help requests from their portal — open ones first. */
export default async function WholesaleHelpPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { supabase, org } = await requireOrg();
  const all = (await searchParams).show === "all";
  let q = supabase.from("wholesale_tickets").select("id, number, subject, status, office_unread, last_message_at, raised_by, customer:wholesale_customers(id, name)").eq("organisation_id", org.id).order("last_message_at", { ascending: false }).limit(200);
  if (!all) q = q.neq("status", "resolved");
  const { data, error } = await q;
  if (error) return <Card className="p-6 text-[0.875rem] text-ink-muted">Help requests need their database update first: run <span className="font-mono">supabase/migrations/0130_wholesale_portal_v2.sql</span>, then refresh.</Card>;
  const rows = (data ?? []) as unknown as { id: string; number: number; subject: string; status: keyof typeof TICKET_STATUS; office_unread: boolean; last_message_at: string; raised_by: string | null; customer: { id: string; name: string } | null }[];
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[1.75rem] font-bold tracking-tight text-ink sm:text-[2.25rem]">Help requests</h1>
          <p className="mt-1 text-[0.875rem] text-ink-muted">Problems customers report in their ordering portal. Replies show in their portal.</p></div>
        <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 text-[0.8125rem] font-medium">
          <Link href="/wholesale/help" className={cn("rounded-lg px-3 py-1.5", !all ? "bg-surface text-ink shadow-sm" : "text-ink-muted")}>Open</Link>
          <Link href="/wholesale/help?show=all" className={cn("rounded-lg px-3 py-1.5", all ? "bg-surface text-ink shadow-sm" : "text-ink-muted")}>All</Link>
        </div>
      </div>
      {rows.length === 0 ? <Card><EmptyState title={all ? "No help requests yet" : "Nothing open"}>Customers report problems from Help in their ordering portal.</EmptyState></Card> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          {rows.map((t) => {
            const s = TICKET_STATUS[t.status] ?? TICKET_STATUS.open;
            return (
              <li key={t.id}><Link href={`/wholesale/help/${t.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-zinc-50/70">
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", t.office_unread ? "bg-brand-500" : "bg-transparent")} aria-label={t.office_unread ? "Unread" : undefined} />
                <span className="min-w-0 flex-1"><span className={cn("block text-[0.9375rem] text-ink", t.office_unread && "font-semibold")}>#{t.number} · {t.customer?.name ?? "Customer"} — {t.subject}</span>
                  <span className="block text-[0.8125rem] text-ink-muted">{fmtDateTime(t.last_message_at, org.timezone)}{t.raised_by ? ` · ${t.raised_by}` : ""}</span></span>
                <Badge tone={s.tone === "blue" ? "neutral" : s.tone}>{s.label}</Badge>
              </Link></li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
