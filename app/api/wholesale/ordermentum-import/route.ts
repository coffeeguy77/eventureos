import { NextResponse, type NextRequest } from "next/server";
import { canManage, requireOrg } from "@/lib/context";
import { zonedTimeUTC } from "@/lib/format";
import { looksLikeCoffee, weightFromName } from "@/lib/wholesale/rules";
import { isLinesExport, isSummaryExport, readOrdermentumExport } from "@/lib/wholesale/ordermentum-export";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const NOTE = "Imported from the Ordermentum export (full history)";
const NOTE_UNPAID = `${NOTE}. Ordermentum didn't record a payment — it may have been paid in Xero.`;

/**
 * Bring in Ordermentum's full order history from its two exports (Order Summary + Order Line Items). Safe to run
 * again: orders already here (same OMO number) are left alone, customers are matched by their Ordermentum customer ID
 * (then by name), products by SKU. Customers and products that only appear in old orders are added as inactive.
 * Orders Ordermentum never marked paid are imported as "n/a" with a note, so years of Xero-paid invoices don't show up
 * as overdue.
 */
export async function POST(request: NextRequest) {
  const { supabase: db, org, role } = await requireOrg();
  if (!canManage(role)) return NextResponse.json({ error: "Only owners, admins and managers can import orders." }, { status: 403 });
  let summary = "", lines = "";
  try {
    const form = await request.formData();
    for (const v of form.getAll("files")) {
      if (typeof v === "string") continue;
      const text = await v.text();
      if (isSummaryExport(text)) summary = text; else if (isLinesExport(text)) lines = text;
    }
  } catch { return NextResponse.json({ error: "Couldn't read the uploaded files." }, { status: 400 }); }
  if (!summary || !lines) return NextResponse.json({ error: `Add both Ordermentum exports: ${!summary ? "Order Summary (CSV)" : ""}${!summary && !lines ? " and " : ""}${!lines ? "Order Line Items (CSV)" : ""} is missing.` }, { status: 400 });

  let data;
  try { data = readOrdermentumExport(summary, lines); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  const tz = org.timezone || "Australia/Sydney";
  const at = (local: string | null) => (local ? zonedTimeUTC(local.slice(0, 10), local.slice(11, 16), tz) : null);
  const fail = (step: string, msg: string) => NextResponse.json({ error: `${step}: ${msg}` }, { status: 500 });

  // Customers: by Ordermentum ID, then by name; new ones come in inactive (they're from old orders)
  const { data: custRows, error: cErr } = await db.from("wholesale_customers").select("id, name, external_ref").eq("organisation_id", org.id);
  if (cErr) return fail("Customers", cErr.message);
  const byRef = new Map<string, string>(), byName = new Map<string, string>();
  for (const c of (custRows ?? []) as { id: string; name: string; external_ref: string | null }[]) {
    if (c.external_ref) byRef.set(c.external_ref, c.id);
    byName.set(c.name.trim().toLowerCase(), c.id);
  }
  const custId = new Map<string, string>();
  const newCust = data.customers.filter((c) => {
    const id = byRef.get(c.ref) ?? byName.get(c.name.trim().toLowerCase());
    if (id) custId.set(c.ref, id);
    return !id;
  });
  if (newCust.length) {
    const { data: made, error } = await db.from("wholesale_customers").insert(newCust.map((c) => ({
      organisation_id: org.id, name: c.name, address1: c.address1, address2: c.address2, suburb: c.suburb, state: c.state, postcode: c.postcode,
      payment_mode: c.card ? "card" : "invoice", source: "ordermentum", external_ref: c.ref, active: false, last_order_at: at(c.lastOrder),
    }))).select("id, external_ref");
    if (error) return fail("Adding customers", error.message);
    for (const c of (made ?? []) as { id: string; external_ref: string }[]) custId.set(c.external_ref, c.id);
  }

  // Products: by SKU (any case); ones only in old orders come in inactive
  const { data: prodRows, error: pErr } = await db.from("wholesale_products").select("id, sku, weight_kg").eq("organisation_id", org.id);
  if (pErr) return fail("Products", pErr.message);
  const prod = new Map<string, { id: string; w: number | null }>();
  for (const p of (prodRows ?? []) as { id: string; sku: string | null; weight_kg: number | null }[]) if (p.sku) prod.set(p.sku.toLowerCase(), { id: p.id, w: p.weight_kg == null ? null : Number(p.weight_kg) });
  const newProd = data.products.filter((p) => !prod.has(p.sku.toLowerCase()));
  if (newProd.length) {
    const { data: made, error } = await db.from("wholesale_products").insert(newProd.map((p) => ({
      organisation_id: org.id, sku: p.sku, name: p.name, unit_price: p.unitPrice, tax_rate: p.taxRate, active: false,
      weight_kg: looksLikeCoffee(p.name) ? weightFromName(p.name) : null,
    }))).select("id, sku, weight_kg");
    if (error) return fail("Adding products", error.message);
    for (const p of (made ?? []) as { id: string; sku: string; weight_kg: number | null }[]) prod.set(p.sku.toLowerCase(), { id: p.id, w: p.weight_kg == null ? null : Number(p.weight_kg) });
  }

  // Orders not already here
  const have = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data: rows, error } = await db.from("wholesale_orders").select("number").eq("organisation_id", org.id).range(from, from + 999);
    if (error) return fail("Orders", error.message);
    for (const r of (rows ?? []) as { number: string }[]) have.add(r.number);
    if (!rows || rows.length < 1000) break;
  }
  const todo = data.orders.filter((o) => !have.has(o.number));
  let orders = 0, lineCount = 0, noCustomer = 0;
  for (let i = 0; i < todo.length; i += 200) {
    const chunk = todo.slice(i, i + 200);
    const { data: made, error } = await db.from("wholesale_orders").insert(chunk.map((o) => {
      const cid = custId.get(o.customerRef) ?? null;
      if (!cid) noCustomer++;
      return {
        organisation_id: org.id, customer_id: cid, number: o.number, source: "ordermentum", status: o.cancelled ? "cancelled" : "delivered",
        order_date: o.orderDate, delivery_date: o.deliveryDate, due_date: o.dueDate,
        subtotal: o.subtotal, freight: o.freight, gst: o.gst, discount: 0, total: o.total,
        payment_mode: o.card ? "card" : "invoice", payment_status: o.paidAt ? "paid" : "n/a", paid_at: at(o.paidAt),
        customer_note: o.comment, office_note: o.paidAt ? NOTE : NOTE_UNPAID, fulfilment: "delivery",
      };
    })).select("id, number");
    if (error) return fail(`Orders (${orders} done)`, error.message);
    const ids = new Map(((made ?? []) as { id: string; number: string }[]).map((m) => [m.number, m.id]));
    orders += ids.size;
    const rows = chunk.flatMap((o) => o.lines.map((l, pos) => {
      const p = l.sku ? prod.get(l.sku.toLowerCase()) : undefined;
      return {
        organisation_id: org.id, order_id: ids.get(o.number)!, product_id: p?.id ?? null, sku: l.sku, name: l.name,
        quantity: l.quantity, unit_price: l.unitPrice, tax_rate: l.taxRate, line_total: Math.round(l.quantity * l.unitPrice * 100) / 100,
        weight_kg: p?.w ?? null, comment: l.comment, position: pos,
      };
    })).filter((r) => r.order_id);
    for (let j = 0; j < rows.length; j += 1000) {
      const { error: lErr } = await db.from("wholesale_order_lines").insert(rows.slice(j, j + 1000));
      if (lErr) return fail(`Order lines (${orders} orders done)`, lErr.message);
    }
    lineCount += rows.length;
  }

  return NextResponse.json({
    inFile: data.orders.length, alreadyHere: data.orders.length - todo.length, orders, lines: lineCount,
    newCustomers: newCust.length, newProducts: newProd.length, noCustomer, problems: data.problems.slice(0, 20),
  });
}
