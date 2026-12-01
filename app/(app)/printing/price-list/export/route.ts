import { canManage, requireOrg } from "@/lib/context";

/** The price guide as a CSV (dollars ex GST), for checking in a spreadsheet. */
export async function GET() {
  const { supabase, org, role } = await requireOrg();
  if (!canManage(role)) return new Response("Not allowed", { status: 403 });
  const { data } = await supabase.from("print_price_items").select("ref, category, product, variant, unit, price_cents, minimum_cents, cost_cents, price_2023_cents, price_2026_cents, uplift_pct, source_page, reviewed, enabled, flag").eq("organisation_id", org.id).order("ref").limit(10000);
  const d = (c: unknown) => (c == null ? "" : (Number(c) / 100).toFixed(2));
  const cell = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ["ref", "category", "product", "variant", "unit", "price_ex_gst", "minimum_ex_gst", "cost_ex_gst", "price_2023", "proposed_2026", "uplift_pct", "source_page", "reviewed", "shown_to_customers", "flag"];
  const lines = ((data ?? []) as Record<string, unknown>[]).map((r) => [r.ref, r.category, r.product, r.variant, r.unit, d(r.price_cents), d(r.minimum_cents), d(r.cost_cents), d(r.price_2023_cents), d(r.price_2026_cents), r.uplift_pct, r.source_page, r.reviewed ? "yes" : "no", r.enabled ? "yes" : "no", r.flag].map(cell).join(","));
  return new Response([head.join(","), ...lines].join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="sign-price-guide.csv"`, "cache-control": "no-store" } });
}
