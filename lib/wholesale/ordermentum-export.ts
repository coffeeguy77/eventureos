import { parseCsv } from "@/lib/reconcile/core";

/**
 * Read Ordermentum's two order exports (pure, tested): Orders → select all → Export → "Order Summary (CSV)" and
 * "Order Line Items (CSV)". The summary gives each order's customer, dates, totals and payment; the line items give
 * what was on it. Order totals in the summary are ex GST and ex freight, and equal the sum of the lines.
 */

export interface OmExportCustomer { ref: string; name: string; address1: string | null; address2: string | null; suburb: string | null; state: string | null; postcode: string | null; card: boolean; lastOrder: string }
export interface OmExportLine { sku: string | null; name: string; quantity: number; unitPrice: number; taxRate: number; comment: string | null }
export interface OmExportOrder {
  number: string; customerRef: string; cancelled: boolean;
  orderDate: string; deliveryDate: string | null; dueDate: string | null;
  subtotal: number; freight: number; gst: number; total: number;
  card: boolean; paidAt: string | null; comment: string | null; lines: OmExportLine[];
}
export interface OmExport { orders: OmExportOrder[]; customers: OmExportCustomer[]; products: { sku: string; name: string; unitPrice: number; taxRate: number }[]; problems: string[] }

function table(text: string): Record<string, string>[] {
  const rows = parseCsv(text);
  const head = (rows[0] ?? []).map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
const num = (s: string | undefined) => { const n = Number(String(s ?? "").replace(/[$,]/g, "")); return Number.isFinite(n) ? n : 0; };
const blank = (s: string | undefined) => (s && s.trim() && s !== "null" ? s.trim() : null);
/** 29/11/2026 → 2026-11-29 */
function dmy(s: string | undefined): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((s ?? "").trim());
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}
/** 29-11-2026 17:48 → 2026-11-29T17:48 (local time) */
function dmyTime(s: string | undefined): string | null {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{2})/.exec((s ?? "").trim());
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T${m[4].padStart(2, "0")}:${m[5]}` : null;
}

export function isSummaryExport(text: string) { return /(^|,)"?OrderNumber"?,/.test(text.slice(0, 2000)) && /TotalCost/.test(text.slice(0, 2000)); }
export function isLinesExport(text: string) { return /(^|,)"?UnitPrice"?(,|$)/.test(text.slice(0, 2000)) && /OrderNumber/.test(text.slice(0, 2000)); }

export function readOrdermentumExport(summaryCsv: string, linesCsv: string): OmExport {
  const problems: string[] = [];
  const S = table(summaryCsv), L = table(linesCsv);
  if (!S.length || !("OrderNumber" in S[0]) || !("TotalCost" in S[0])) throw new Error("That isn't Ordermentum's Order Summary export (no OrderNumber / TotalCost columns).");
  if (!L.length || !("OrderNumber" in L[0]) || !("UnitPrice" in L[0])) throw new Error("That isn't Ordermentum's Order Line Items export (no OrderNumber / UnitPrice columns).");

  const byOrder = new Map<string, OmExportLine[]>();
  const latest = new Map<string, { at: string; p: { sku: string; name: string; unitPrice: number; taxRate: number } }>();
  for (const r of L) {
    const n = r.OrderNumber; if (!n) continue;
    const sku = blank(r.SKU);
    const line: OmExportLine = { sku, name: r.Name || sku || "Item", quantity: num(r.Quantity), unitPrice: num(r.UnitPrice), taxRate: num(r.GST) > 0 ? 10 : 0, comment: blank(r.ItemComment) };
    (byOrder.get(n) ?? byOrder.set(n, []).get(n)!).push(line);
    if (sku) {
      const at = r.ExcelisedOrderDate ?? "";
      const key = sku.toLowerCase(), was = latest.get(key);
      const t = Date.parse(at.replace(/-/g, " ")) || 0, wt = was ? Date.parse(was.at.replace(/-/g, " ")) || 0 : -1;
      if (!was || t >= wt) latest.set(key, { at, p: { sku, name: line.name, unitPrice: line.unitPrice, taxRate: line.taxRate } });
    }
  }

  const customers = new Map<string, OmExportCustomer>();
  const orders: OmExportOrder[] = [];
  for (const r of S) {
    const number = r.OrderNumber; if (!number) continue;
    const ref = r.CustomerId || r.Customer;
    const at = dmyTime(r.ExcelisedOrderDate);
    const orderDate = at?.slice(0, 10) ?? dmy(r.OrderDate);
    if (!orderDate) { problems.push(`${number}: no order date`); continue; }
    const lines = byOrder.get(number) ?? [];
    if (!lines.length) problems.push(`${number}: no lines in the line items export`);
    const subtotal = num(r.TotalCost), freight = num(r.TotalFreight), gst = num(r.TotalGST);
    const sum = Math.round(lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0) * 100) / 100;
    if (lines.length && Math.abs(sum - subtotal) > 0.05) problems.push(`${number}: lines add to $${sum.toFixed(2)}, order says $${subtotal.toFixed(2)}`);
    orders.push({
      number, customerRef: ref, cancelled: /cancel/i.test(r.State), orderDate, deliveryDate: dmy(r.DeliveryDate), dueDate: dmy(r.DueDate),
      subtotal, freight, gst, total: Math.round((subtotal + freight + gst) * 100) / 100,
      card: r.InvoicePaymentMethod === "card", paidAt: dmyTime(r.PaidDateTime), comment: blank(r.Comment), lines,
    });
    const c = customers.get(ref);
    if (!c || (at ?? "") >= c.lastOrder) customers.set(ref, {
      ref, name: r.Customer || ref, address1: blank(r.CustomerAddress1), address2: blank(r.CustomerAddress2), suburb: blank(r.CustomerSuburb),
      state: blank(r.CustomerState), postcode: blank(r.CustomerPostCode), card: r.CustomerDefaultPaymentMethod === "card", lastOrder: at ?? orderDate,
    });
  }
  orders.sort((a, b) => (Number(a.number.replace(/\D/g, "")) || 0) - (Number(b.number.replace(/\D/g, "")) || 0));
  return { orders, customers: [...customers.values()], products: [...latest.values()].map((x) => x.p), problems };
}
