import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fmtDate } from "@/lib/format";
import { HIRE_GST_RATE, hireTotals, hireWeeksDue } from "./hire";
import { todayIn } from "./orders";

/**
 * Weekly hire invoices: for each customer with equipment on hire, one invoice (a wholesale order with kind "hire")
 * covering every hire week that has begun and isn't billed yet. Runs from the daily job; safe to run again — each
 * hire's billed_through moves forward only after its invoice is saved. Customers see it in Order history.
 */
export async function billHires(db: SupabaseClient, opts: { orgId?: string; customerId?: string } = {}): Promise<{ invoices: number; lines: number; errors: string[] }> {
  let q = db.from("wholesale_hires").select("id, organisation_id, customer_id, venue_id, item, serial, weekly_rate, start_date, returned_on, billed_through, venue:wholesale_venues(name)");
  if (opts.orgId) q = q.eq("organisation_id", opts.orgId);
  if (opts.customerId) q = q.eq("customer_id", opts.customerId);
  const { data, error } = await q;
  if (error) return { invoices: 0, lines: 0, errors: /wholesale_hires|does not exist/i.test(error.message) ? [] : [error.message] };
  type H = { id: string; organisation_id: string; customer_id: string; venue_id: string | null; item: string; serial: string | null; weekly_rate: number; start_date: string; returned_on: string | null; billed_through: string | null; venue: { name: string } | null };
  const hires = (data ?? []) as unknown as H[];
  const orgIds = [...new Set(hires.map((h) => h.organisation_id))];
  const tz = new Map<string, string>();
  if (orgIds.length) for (const o of ((await db.from("organisations").select("id, timezone").in("id", orgIds)).data ?? []) as { id: string; timezone: string }[]) tz.set(o.id, o.timezone);

  // group what's due by customer
  const due = new Map<string, { orgId: string; lines: { hire: H; from: string; to: string }[] }>();
  for (const h of hires) {
    const weeks = hireWeeksDue(h, todayIn(tz.get(h.organisation_id) ?? "Australia/Sydney"));
    if (!weeks.length) continue;
    const g = due.get(h.customer_id) ?? { orgId: h.organisation_id, lines: [] };
    for (const w of weeks) g.lines.push({ hire: h, ...w });
    due.set(h.customer_id, g);
  }

  let invoices = 0, lines = 0; const errors: string[] = [];
  for (const [customerId, g] of due) {
    try {
      const { data: c } = await db.from("wholesale_customers").select("id, name, payment_terms_days").eq("id", customerId).single();
      const today = todayIn(tz.get(g.orgId) ?? "Australia/Sydney");
      g.lines.sort((a, b) => a.from.localeCompare(b.from) || a.hire.item.localeCompare(b.hire.item));
      const t = hireTotals(g.lines.map((l) => ({ amount: Number(l.hire.weekly_rate) })));
      const { data: seq, error: sErr } = await db.rpc("wholesale_next_seq", { p_org: g.orgId });
      if (sErr) throw new Error(sErr.message);
      const due_ = new Date(`${today}T00:00:00Z`); due_.setUTCDate(due_.getUTCDate() + Number(c?.payment_terms_days ?? 0));
      const venues = [...new Set(g.lines.map((l) => l.hire.venue_id).filter(Boolean))];
      const { data: inv, error: iErr } = await db.from("wholesale_orders").insert({
        organisation_id: g.orgId, customer_id: customerId, number: `W-${seq}`, seq, source: "eventureos", kind: "hire", status: "delivered",
        order_date: today, delivery_date: null, subtotal: t.subtotal, freight: 0, gst: t.gst, total: t.total,
        payment_mode: "invoice", payment_status: "unpaid", due_date: due_.toISOString().slice(0, 10), office_note: "Weekly equipment hire",
        venue_id: venues.length === 1 ? venues[0] : null,
      }).select("id, number").single();
      if (iErr || !inv) throw new Error(iErr?.message ?? "couldn't save the invoice");
      const { error: lErr } = await db.from("wholesale_order_lines").insert(g.lines.map((l, i) => ({
        organisation_id: g.orgId, order_id: inv.id, product_id: null, sku: null,
        name: `${l.hire.item} hire${l.hire.venue?.name ? ` — ${l.hire.venue.name}` : ""}, week ${fmtDate(l.from)} to ${fmtDate(l.to)}${l.hire.serial ? ` (serial ${l.hire.serial})` : ""}`.slice(0, 300),
        quantity: 1, unit_price: Number(l.hire.weekly_rate), tax_rate: HIRE_GST_RATE, line_total: Number(l.hire.weekly_rate), position: i,
      })));
      if (lErr) { await db.from("wholesale_orders").delete().eq("id", inv.id); throw new Error(lErr.message); }
      // move each hire's billed_through to the end of its last billed week
      const last = new Map<string, string>();
      for (const l of g.lines) if (!last.has(l.hire.id) || l.to > last.get(l.hire.id)!) last.set(l.hire.id, l.to);
      for (const [id, through] of last) await db.from("wholesale_hires").update({ billed_through: through, updated_at: new Date().toISOString() }).eq("id", id);
      await db.from("notifications").insert({ organisation_id: g.orgId, type: "wholesale.hire_invoice", title: `Hire invoice ${inv.number} for ${c?.name ?? "a customer"}`.slice(0, 200), body: `${g.lines.length} hire week${g.lines.length === 1 ? "" : "s"} · $${t.total.toFixed(2)} inc GST`, link: `/wholesale/orders/${inv.id}`, entity_type: "wholesale_order", entity_id: inv.id }).then(() => null, () => null);
      invoices++; lines += g.lines.length;
    } catch (e) { errors.push(`${customerId}: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return { invoices, lines, errors };
}
