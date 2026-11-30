import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { TICKET_STATUS } from "@/lib/wholesale/ticket-kinds";
import { TicketThread } from "@/components/wholesale/ticket-thread";
import { PortalReply } from "./reply";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help request", robots: { index: false, follow: false } };

export default async function TicketPage({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org, access } = found;
  const { data: t } = await db.from("wholesale_tickets").select("id, number, subject, status, customer_unread, order:wholesale_orders(id, number), venue:wholesale_venues(name)").eq("id", id).eq("customer_id", c.id).maybeSingle();
  if (!t) notFound();
  if (t.customer_unread) await db.from("wholesale_tickets").update({ customer_unread: false }).eq("id", id);
  const { data: msgs } = await db.from("wholesale_ticket_messages").select("id, author_kind, author_name, body, created_at").eq("ticket_id", id).order("created_at");
  const s = TICKET_STATUS[t.status as keyof typeof TICKET_STATUS] ?? TICKET_STATUS.open;
  const order = t.order as unknown as { id: string; number: string } | null;
  const venue = t.venue as unknown as { name: string } | null;
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <Link href={`/order/${token}/help`} className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />All help requests</Link>
      <h1 className="mt-3 text-[1.625rem] font-bold leading-tight tracking-tight text-ink sm:text-[2rem]">#{t.number} · {t.subject as string}</h1>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">{s.label}{order ? <> · <Link href={`/order/${token}/history/${order.id}`} className="font-medium text-[var(--pb)] hover:underline">Order {order.number}</Link></> : null}{venue ? ` · ${venue.name}` : ""}</p>
      <div className="mt-6"><TicketThread messages={(msgs ?? []) as { id: string; author_kind: "customer" | "staff" | "system"; author_name: string | null; body: string; created_at: string }[]} mine="customer" tz={org.timezone} otherName={org.name} /></div>
      <div className="mt-6"><PortalReply token={token} ticketId={id} defaultName={access.name ?? ""} resolved={t.status === "resolved"} /></div>
    </main>
  );
}
