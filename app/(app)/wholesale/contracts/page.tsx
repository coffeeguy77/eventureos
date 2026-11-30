import Link from "next/link";
import { BellRing, FileSignature, FileText } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Card, EmptyState } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { contractState, type ContractRow } from "@/lib/wholesale/contracts";
import { todayIn } from "@/lib/wholesale/orders";
import { fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contracts" };

export default async function WholesaleContractsPage() {
  const { supabase, org } = await requireOrg();
  const today = todayIn(org.timezone);
  const { data, error } = await supabase.from("wholesale_contracts").select("*, customer:wholesale_customers(id, name)").eq("organisation_id", org.id);
  if (error) return <Card className="p-6 text-[0.875rem] text-ink-muted">Agreements need their database update first: run <span className="font-mono">supabase/migrations/0127_wholesale_contracts.sql</span>, then refresh.</Card>;
  type Row = ContractRow & { customer: { id: string; name: string } | null };
  const rows = ((data ?? []) as unknown as Row[]).map((r) => ({ r, s: contractState(r, today) }));
  const order = (x: (typeof rows)[number]) => (x.r.status === "ended" ? 3 : x.r.status === "draft" ? 2 : x.s.end ? 0 : 1);
  rows.sort((a, b) => order(a) - order(b) || (a.s.end ?? "9999").localeCompare(b.s.end ?? "9999"));
  const active = rows.filter((x) => x.r.status === "active");
  const soon = active.filter((x) => x.s.daysToEnd !== null && x.s.daysToEnd <= 90).length;
  const unsigned = active.filter((x) => !x.r.signed || !x.r.document_path).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight text-ink sm:text-[2.25rem]">Contracts</h1>
          <p className="mt-1 text-[0.875rem] text-ink-muted">Supply agreements, renewal dates and notice deadlines. Add one from the customer&apos;s Agreement tab.</p>
        </div>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[["Active agreements", active.length], ["Ending or renewing in 90 days", soon], ["No signed copy on file", unsigned]].map(([k, v]) => (
          <div key={k as string} className="rounded-2xl bg-surface p-4 ring-1 ring-line"><p className="text-[0.75rem] text-ink-muted">{k}</p><p className="mt-1 text-[1.5rem] font-bold tabular text-ink">{v}</p></div>
        ))}
      </div>
      {rows.length === 0 ? <Card><EmptyState title="No agreements yet">Open a customer and use the Agreement tab to add their supply agreement.</EmptyState></Card> : (
        <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-[0.8438rem]">
              <thead><tr className="bg-zinc-50 text-left text-[0.75rem] font-semibold text-ink-muted"><th className="py-2.5 pl-5 pr-3">Customer</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Term ends</th><th className="px-3 py-2.5">Notice by</th><th className="px-3 py-2.5 text-right">Price/kg</th><th className="px-3 py-2.5">Signed copy</th><th className="py-2.5 pl-3 pr-5">Reminder</th></tr></thead>
              <tbody>
                {rows.map(({ r, s }) => (
                  <tr key={r.id} className="border-t border-line hover:bg-zinc-50/70">
                    <td className="py-3 pl-5 pr-3"><Link href={`/wholesale/customers/${r.customer_id}?tab=agreement`} className="flex items-center gap-2 font-semibold text-ink hover:text-brand-700"><FileSignature className="h-4 w-4 shrink-0 text-brand-600" />{r.customer?.name ?? "Customer"}</Link><span className="block pl-6 text-[0.75rem] text-ink-muted">{r.contact_name ?? r.title}</span></td>
                    <td className="px-3 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink">{s.end ? fmtDate(s.end) : "—"}{s.daysToEnd !== null && s.daysToEnd >= 0 && r.status === "active" && <span className="block text-[0.75rem] text-ink-muted">{s.daysToEnd} days</span>}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink">{s.notice ? fmtDate(s.notice) : "—"}</td>
                    <td className="px-3 py-3 text-right tabular text-ink">{r.price_per_kg == null ? "—" : money(Number(r.price_per_kg), org.currency, { cents: true })}</td>
                    <td className="px-3 py-3">{r.document_path ? <span className="inline-flex items-center gap-1 text-emerald-700"><FileText className="h-4 w-4" />On file</span> : <span className="text-amber-700">{r.signed ? "File missing" : "Not signed"}</span>}</td>
                    <td className="py-3 pl-3 pr-5">{r.reminder_opt_in ? <span className="inline-flex items-center gap-1 text-emerald-700"><BellRing className="h-4 w-4" />{r.reminder_days} days before</span> : <span className="text-ink-muted">Off</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
