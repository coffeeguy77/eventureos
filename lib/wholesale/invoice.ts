import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { appBaseUrl } from "@/lib/integrations/registry";
import { buildInvoicePdf, type DocLine } from "@/lib/invoices/document-pdf";
import { directDepositFor } from "@/lib/accounts/core";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { invoiceDocEmail } from "@/lib/email/templates";
import { fmtDate, money } from "@/lib/format";

/**
 * The tax invoice for a wholesale order (or hire invoice): a PDF the customer can submit for payment, shown with
 * their PO number. Opened from a private link (the order's view token) and attached to the invoice email.
 */
export const wholesaleInvoiceLink = (viewToken: string) => `${appBaseUrl()}/order/invoice/${viewToken}`;

async function logoBytes(url: string | null | undefined): Promise<Uint8Array | null> {
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const b = new Uint8Array(await res.arrayBuffer());
    return b.length < 3_000_000 && ((b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8)) ? b : null;
  } catch { return null; }
}

export async function wholesaleInvoicePdf(db: SupabaseClient, by: { orderId?: string; viewToken?: string }): Promise<{ bytes: Uint8Array; file: string; paid: boolean; orderId: string } | null> {
  let q = db.from("wholesale_orders").select("*, customer:wholesale_customers(name, business_name, contact_name, abn, email, billing_email, address1, address2, suburb, state, postcode), lines:wholesale_order_lines(name, quantity, unit_price, tax_rate, line_total, position)");
  if (by.orderId && /^[0-9a-f-]{36}$/i.test(by.orderId)) q = q.eq("id", by.orderId);
  else if (by.viewToken && /^[0-9a-f]{48}$/.test(by.viewToken)) q = q.eq("view_token", by.viewToken);
  else return null;
  const { data: o } = await q.maybeSingle();
  if (!o || o.status === "cancelled" || o.status === "pending") return null;
  const { data: org } = await db.from("organisations").select("name, address, contact_phone, contact_email, website, brand_colour, logo_url, settings").eq("id", o.organisation_id).maybeSingle();
  if (!org) return null;
  const c = o.customer as { name: string; business_name: string | null; contact_name: string | null; abn: string | null; email: string | null; billing_email: string | null; address1: string | null; address2: string | null; suburb: string | null; state: string | null; postcode: string | null } | null;
  const ls = ((o.lines ?? []) as { name: string; quantity: number; unit_price: number; tax_rate: number; line_total: number; position: number }[]).sort((a, b) => a.position - b.position);
  const lines: DocLine[] = ls.map((l) => ({ description: `${l.name}${Number(l.tax_rate) === 0 ? " (GST free)" : ""}`, quantity: Number(l.quantity), unit: Number(l.unit_price), amount: Number(l.line_total) }));
  const freight = Number(o.freight ?? 0);
  if (freight > 0) lines.push({ description: o.fulfilment === "post" ? "Postage — courier" : "Delivery", quantity: 1, unit: freight, amount: freight });
  const settings = (org.settings ?? {}) as { business?: { abn?: unknown } };
  const abn = typeof settings.business?.abn === "string" ? settings.business.abn : null;
  const paid = o.payment_status === "paid";
  const total = Number(o.total);
  const bill = c ? { main: c.business_name || c.name, sub: [c.business_name && c.business_name !== c.name ? c.name : null, c.contact_name ? `Attn: ${c.contact_name}` : null, c.address1, c.address2, [c.suburb, c.state, c.postcode].filter(Boolean).join(" ") || null, c.abn ? `ABN ${c.abn}` : null].filter(Boolean) as string[] } : null;
  const ref = [o.po_number ? `PO ${o.po_number}` : null, o.ordered_by_name ? `Ordered by ${o.ordered_by_name}` : null].filter(Boolean).join(" · ") || null;
  const bytes = await buildInvoicePdf({
    org: { name: org.name as string, abn, address: org.address as string | null, phone: org.contact_phone as string | null, email: org.contact_email as string | null, website: org.website as string | null, brand: org.brand_colour as string | null, logo: await logoBytes(org.logo_url as string | null) },
    billTo: bill,
    invoice: { number: o.number as string, issueDate: o.order_date as string, dueDate: paid ? null : (o.due_date as string | null), reference: ref,
      eventLabel: o.fulfilment === "post" ? (o.shipped_at ? `Posted ${fmtDate(o.shipped_at as string, "long")}${o.tracking_number ? ` · tracking ${o.tracking_carrier ? `${o.tracking_carrier} ` : ""}${o.tracking_number}` : ""}` : null) : o.delivery_date ? `${o.fulfilment === "pickup" ? "Pickup" : "Delivery"} ${fmtDate(o.delivery_date as string, "long")}` : null,
      currency: "AUD", subtotal: Math.round((Number(o.subtotal) + freight) * 100) / 100, taxTotal: Number(o.gst), total, balance: paid ? 0 : total, status: paid ? "paid" : "sent" },
    lines, lineTax: "ex", payments: paid ? [{ date: (o.paid_at as string | null) ?? (o.order_date as string), label: o.payment_mode === "card" ? "Card" : "Payment", amount: total }] : [], credits: [],
    payUrl: null, bank: paid ? null : directDepositFor(org.settings),
  });
  return { bytes, paid, orderId: o.id as string, file: `${paid ? "Paid tax invoice" : "Tax invoice"} ${o.number}${o.po_number ? ` PO ${o.po_number}` : ""}.pdf` };
}

/** Email the tax invoice (PDF attached) to the account's email(s) and the person who placed the order. */
export async function emailWholesaleInvoice(db: SupabaseClient, orderId: string): Promise<{ sentTo: string[] }> {
  if (!emailConfigured()) throw new Error("Email isn't set up.");
  const { data: o } = await db.from("wholesale_orders").select("id, organisation_id, number, total, due_date, po_number, view_token, ordered_by_email, ordered_by_name, payment_status, customer:wholesale_customers(name, email, billing_email)").eq("id", orderId).maybeSingle();
  if (!o) throw new Error("Order not found.");
  const c = o.customer as unknown as { name: string; email: string | null; billing_email: string | null } | null;
  const to = [...new Set([c?.billing_email, c?.email, o.ordered_by_email].map((e) => String(e ?? "").trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
  if (!to.length) throw new Error(`${c?.name ?? "This customer"} has no email address.`);
  const pdf = await wholesaleInvoicePdf(db, { orderId });
  if (!pdf) throw new Error("Couldn't make the invoice.");
  const { data: org } = await db.from("organisations").select("id, name, brand_colour, logo_url, contact_email").eq("id", o.organisation_id).single();
  const subject = `Tax invoice ${o.number}${o.po_number ? ` — PO ${o.po_number}` : ""} — ${org!.name}`;
  const message = [`Hi ${o.ordered_by_name || c?.name || "there"},`,
    `Your tax invoice ${o.number}${o.po_number ? ` for purchase order ${o.po_number}` : ""} is attached — ${money(Number(o.total), "AUD", { cents: true })}${o.payment_status === "paid" ? ", paid. Thank you." : o.due_date ? `, due ${fmtDate(o.due_date as string, "long")}.` : "."}`,
    "Payment details are on the invoice."].join("\n\n");
  const m = invoiceDocEmail({ businessName: org!.name as string, heading: `Tax invoice ${o.number}`, message, url: wholesaleInvoiceLink(o.view_token as string), brand: org!.brand_colour as string | null, logoUrl: org!.logo_url as string | null });
  const content = Buffer.from(pdf.bytes).toString("base64");
  for (const e of to) await sendEmail({ to: e, subject, html: m.html, text: m.text, replyTo: org!.contact_email as string | null, fromName: org!.name as string, orgId: org!.id as string, attachments: [{ filename: pdf.file.replace(/[^\w .-]+/g, ""), content }] });
  await db.from("wholesale_orders").update({ invoice_sent_at: new Date().toISOString() }).eq("id", orderId);
  return { sentTo: to };
}
