import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { fmtDate } from "@/lib/format";
import { NewTicketForm } from "./form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Report a problem", robots: { index: false, follow: false } };

export default async function NewTicketPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ order?: string; kind?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, access } = found;
  const { data: orders } = await db.from("wholesale_orders").select("id, number, order_date, delivery_date, kind").eq("customer_id", c.id).neq("status", "pending").order("order_date", { ascending: false }).limit(25);
  const { data: venues } = await db.from("wholesale_venues").select("id, name").eq("customer_id", c.id).eq("active", true).order("position");
  const opts = ((orders ?? []) as { id: string; number: string; order_date: string; delivery_date: string | null; kind?: string }[])
    .map((o) => ({ id: o.id, label: `${o.number} · ${o.kind === "hire" ? "hire invoice" : o.delivery_date ? `delivered ${fmtDate(o.delivery_date)}` : `ordered ${fmtDate(o.order_date)}`}` }));
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Report a problem</h1>
      <p className="mt-1 text-[1.0625rem] text-ink-muted">We&apos;ll reply here, usually the same business day.</p>
      <NewTicketForm token={token} orders={opts} venues={(venues ?? []) as { id: string; name: string }[]} defaultOrder={sp.order && opts.some((o) => o.id === sp.order) ? sp.order : ""} defaultKind={sp.kind ?? ""} defaultName={access.name ?? ""} />
    </main>
  );
}
