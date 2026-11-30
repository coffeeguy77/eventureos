import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MessageSquarePlus } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { TICKET_STATUS } from "@/lib/wholesale/ticket-kinds";
import { fmtDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help", robots: { index: false, follow: false } };

const TONE: Record<string, string> = { amber: "bg-amber-50 text-amber-800 ring-amber-100", blue: "bg-sky-50 text-sky-700 ring-sky-100", green: "bg-emerald-50 text-emerald-700 ring-emerald-100" };

/** The customer's help requests — report a problem with an order, a product or equipment; the replies come back here. */
export default async function HelpPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_tickets").select("id, number, subject, status, customer_unread, last_message_at, raised_by").eq("customer_id", c.id).order("last_message_at", { ascending: false }).limit(100);
  const list = (data ?? []) as { id: string; number: number; subject: string; status: keyof typeof TICKET_STATUS; customer_unread: boolean; last_message_at: string; raised_by: string | null }[];
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Help</h1>
          <p className="mt-1 text-[1.125rem] text-ink-muted">Something missing, damaged or not right? Tell {org.name} here — replies come back to this page.</p>
        </div>
        <Link href={`/order/${token}/help/new`} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95"><MessageSquarePlus className="h-5 w-5" />Report a problem</Link>
      </div>
      {list.length === 0 ? <p className="mt-8 rounded-3xl bg-surface p-6 text-[0.9375rem] text-ink-muted ring-1 ring-line">No help requests yet.</p> : (
        <ul className="mt-6 space-y-3">
          {list.map((t) => {
            const s = TICKET_STATUS[t.status] ?? TICKET_STATUS.open;
            return (
              <li key={t.id}>
                <Link href={`/order/${token}/help/${t.id}`} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line hover:ring-line-strong sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[1rem] font-semibold text-ink">#{t.number} · {t.subject}
                      <span className={`rounded-full px-2 py-0.5 text-[0.75rem] font-medium ring-1 ring-inset ${TONE[s.tone]}`}>{s.label}</span>
                      {t.customer_unread && <span className="rounded-full bg-[var(--pb)] px-2 py-0.5 text-[0.75rem] font-semibold text-white">New reply</span>}</p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">Last update {fmtDateTime(t.last_message_at, org.timezone)}{t.raised_by ? ` · raised by ${t.raised_by}` : ""}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
