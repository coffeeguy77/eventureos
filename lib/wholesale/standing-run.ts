import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { customerByToken, placeOrderFor, todayIn } from "./orders";
import { cleanLines, nextStandingDate, standingDue } from "./standing";
import { fmtDate } from "@/lib/format";
import { deliveryClosed, readHoliday } from "./holiday";

/**
 * Daily job: place standing orders that are due (STANDING_LEAD_DAYS before their delivery day), with the customer's
 * prices and payment (card charged / on account) exactly as if they'd ordered. A failed one (card declined, product
 * gone) is kept, its date moves on, and the office gets a notification so they can sort it out.
 */
export async function runStandingOrders(db: SupabaseClient): Promise<{ placed: number; failed: number; errors: string[] }> {
  const { data, error } = await db.from("wholesale_standing_orders").select("id, organisation_id, customer_id, venue_id, name, lines, repeat_weeks, next_date, active, note").eq("active", true).not("repeat_weeks", "is", null).not("next_date", "is", null);
  if (error) return { placed: 0, failed: 0, errors: /wholesale_standing_orders|does not exist/i.test(error.message) ? [] : [error.message] };
  type S = { id: string; organisation_id: string; customer_id: string; venue_id: string | null; name: string; lines: unknown; repeat_weeks: number; next_date: string; active: boolean; note: string | null };
  let placed = 0, failed = 0; const errors: string[] = [];
  for (const s of (data ?? []) as S[]) {
    try {
      const { data: tok } = await db.from("wholesale_customers").select("order_token, active").eq("id", s.customer_id).maybeSingle();
      if (!tok?.order_token || !tok.active) continue;
      const found = await customerByToken(db, tok.order_token as string);
      if (!found) continue;
      const today = todayIn(found.org.timezone);
      if (!standingDue(s, today)) continue;
      const deliver = s.next_date;
      // Closed for a holiday: skip this one quietly and move on to the next run
      if (deliveryClosed(deliver, readHoliday(found.org.settings))) {
        await db.from("wholesale_standing_orders").update({ next_date: nextStandingDate(deliver, s.repeat_weeks, today), updated_at: new Date().toISOString() }).eq("id", s.id);
        continue;
      }
      const r = await placeOrderFor(db, found.customer, found.org, cleanLines(s.lines), s.note, null, { standing: s.name, deliveryDate: deliver, venueId: s.venue_id });
      const next = nextStandingDate(deliver, s.repeat_weeks, today);
      if (r.ok) {
        const { data: o } = await db.from("wholesale_orders").select("id").eq("organisation_id", found.org.id).eq("number", r.number).maybeSingle();
        await db.from("wholesale_standing_orders").update({ next_date: next, last_order_id: o?.id ?? null, last_error: null, updated_at: new Date().toISOString() }).eq("id", s.id);
        placed++;
      } else {
        await db.from("wholesale_standing_orders").update({ next_date: next, last_error: `${fmtDate(deliver)}: ${r.error}`.slice(0, 400), updated_at: new Date().toISOString() }).eq("id", s.id);
        await db.from("notifications").insert({ organisation_id: found.org.id, type: "wholesale.standing_failed", title: `Standing order not placed: ${found.customer.name}`.slice(0, 200), body: `${s.name} for ${fmtDate(deliver)} — ${r.error}`.slice(0, 300), link: `/wholesale/customers/${s.customer_id}?tab=standing`, entity_type: "wholesale_customer", entity_id: s.customer_id }).then(() => null, () => null);
        failed++;
      }
    } catch (e) { errors.push(`${s.id}: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return { placed, failed, errors };
}
