import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Badge } from "@/components/ui/badge";
import { TICKET_STATUS } from "@/lib/wholesale/ticket-kinds";
import { TicketThread } from "@/components/wholesale/ticket-thread";
import { StaffReply } from "@/components/wholesale/staff-reply";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help request" };

export default async function WholesaleTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org } = await requireOrg();
  const { data: t } = await supabase.from("wholesale_tickets").select("id, number, subject, status, office_unread, raised_by, customer:wholesale_customers(id, name), order:wholesale_orders(id, number), venue:wholesale_venues(name)").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!t) notFound();
  if (t.office_unread) await supabase.from("wholesale_tickets").update({ office_unread: false }).eq("id", id);
  const { data: msgs } = await supabase.from("wholesale_ticket_messages").select("id, author_kind, author_name, body, created_at").eq("ticket_id", id).order("created_at");
  const s = TICKET_STATUS[t.status as keyof typeof TICKET_STATUS] ?? TICKET_STATUS.open;
  const cust = t.customer as unknown as { id: string; name: string } | null;
  const order = t.order as unknown as { id: string; number: string } | null;
  const venue = t.venue as unknown as { name: string } | null;
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/wholesale/help" className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Help requests</Link>
      <h1 className="mt-3 text-[1.5rem] font-bold tracking-tight text-ink">#{t.number} · {t.subject as string}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.875rem] text-ink-muted"><Badge tone={s.tone === "blue" ? "neutral" : s.tone}>{s.label}</Badge>
        {cust && <Link href={`/wholesale/customers/${cust.id}`} className="font-medium text-ink hover:text-brand-700">{cust.name}</Link>}
        {order && <Link href={`/wholesale/orders/${order.id}`} className="font-medium text-brand-700 hover:underline">Order {order.number}</Link>}
        {venue && <span>{venue.name}</span>}{t.raised_by && <span>Raised by {t.raised_by as string}</span>}</p>
      <div className="mt-6"><TicketThread messages={(msgs ?? []) as { id: string; author_kind: "customer" | "staff" | "system"; author_name: string | null; body: string; created_at: string }[]} mine="staff" tz={org.timezone} otherName={org.name} /></div>
      <div className="mt-6"><StaffReply ticketId={id} resolved={t.status === "resolved"} /></div>
    </div>
  );
}
