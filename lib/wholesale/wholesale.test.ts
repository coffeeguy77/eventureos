import { test } from "node:test";
import assert from "node:assert/strict";
import { currentRun, deliveryDateFor, looksLikeCoffee, nameKey, orderTotals, priceFor, runTotals, weightFromName } from "./rules";
import { parseOrdermentumEmail } from "./ordermentum-email";

test("delivery run: no cut-off, Thursday", () => {
  assert.equal(deliveryDateFor("2026-10-20", 4), "2026-10-22"); // Tue → this Thu
  assert.equal(deliveryDateFor("2026-10-21", 4), "2026-10-22"); // Wed → this Thu
  assert.equal(deliveryDateFor("2026-10-22", 4), "2026-10-29"); // Thu → next Thu
  assert.equal(deliveryDateFor("2026-10-24", 4), "2026-10-29"); // Sat → next Thu
  assert.equal(currentRun("2026-10-22", 4), "2026-10-22");
  assert.equal(currentRun("2026-10-23", 4), "2026-10-29");
});

test("weights, names, prices, totals", () => {
  assert.equal(weightFromName("Parliament Blend 1 kg"), 1);
  assert.equal(weightFromName("Decaf 250g"), 0.25);
  assert.equal(weightFromName("Chai powder"), null);
  assert.equal(nameKey("Parliament Blend 1 kg"), nameKey("parliament blend 1KG"));
  const p = { id: "a", unit_price: 35, tax_rate: 0 };
  assert.equal(priceFor(p, "Husk", [{ product_id: "a", price_group: "Husk", unit_price: 32 }]), 32);
  assert.equal(priceFor(p, "Other", [{ product_id: "a", price_group: "Husk", unit_price: 32 }]), 35);
  assert.deepEqual(orderTotals([{ quantity: 15, unit_price: 35, tax_rate: 0 }, { quantity: 2, unit_price: 32.5, tax_rate: 10 }]), { subtotal: 590, freight: 0, gst: 6.5, total: 596.5 });
  const rt = runTotals([{ name: "Parliament Blend 1 kg", quantity: 15, weight_kg: 1 }, { name: "Parliament Blend 1kg", quantity: 5, weight_kg: 1 }, { name: "Cups 8oz", quantity: 2, weight_kg: null }]);
  assert.equal(looksLikeCoffee("Seasonal Espresso Blend 1kg"), true);
  assert.equal(looksLikeCoffee("Cafetto Espresso Machine Cleaner 1Kg"), false);
  assert.deepEqual(rt.map((r) => [r.quantity, r.kg]), [[20, 20], [2, null]]);
});

// Same layout as the real emails, with made-up details
const SIMPLE = `TAX INVOICE OMI9001

To Test Cafe North
12 Example Street, Mitchell
ACT, 2911
Australia

Phone: 0400000001

From Roaster Co

Delivery Address1 Roaster Lane, Mitchell
ACT, 2911
Australia

Phone: 0400000002
ABN: 11111111111

Order number #OMO9001
Order date 20 Oct 2026
Delivery Date 22 Oct 2026

VIEW ORDER

ITEM QTY PRICE TOTAL

House Blend 1 kg
15 $35.00 $525.00
Subtotal $525.00
Freight $0.00
GST $0.00
Surcharge $0.00
Credit $-0.00
Discount $0.00
Total $525.00
Total $525.00`;

test("reads a simple order email", () => {
  const o = parseOrdermentumEmail("Invoice - Roaster Co #OMI9001", SIMPLE)!;
  assert.equal(o.invoiceNumber, "OMI9001");
  assert.equal(o.orderNumber, "OMO9001");
  assert.equal(o.orderDate, "2026-10-20");
  assert.equal(o.deliveryDate, "2026-10-22");
  assert.equal(o.customerName, "Test Cafe North");
  assert.equal(o.phone, "0400000001");
  assert.equal(o.shipTo, null);
  assert.deepEqual(o.lines, [{ name: "House Blend 1 kg", quantity: 15, unit_price: 35, line_total: 525 }]);
  assert.equal(o.total, 525);
  assert.deepEqual(o.problems, []);
});

test("delivery address for the customer, several items with GST, all on one line (HTML flattened)", () => {
  const t = `Tax Invoice OMI9002 To Example Golf Club Delivery AddressExample Golf Club, 7 Fake St, Yarralumla ACT, 2600 Australia Phone: 0400000003 From Roaster Co Delivery Address1 Roaster Lane Order number #OMO9002 Order date 5 Oct 2026 Delivery Date 8 Oct 2026 VIEW ORDER ITEM QTY PRICE TOTAL Seasonal Espresso Blend 1kg 4 $30.00 $120.00 Takeaway Cups 8oz (1000) 2 $65.00 $130.00 Decaf 250g 3 $12.50 $37.50 Subtotal $287.50 Freight $10.00 GST $14.00 Surcharge $0.00 Credit $-0.00 Discount $0.00 Total $311.50 Total $311.50`;
  const o = parseOrdermentumEmail("Invoice - Roaster Co #OMI9002", t)!;
  assert.equal(o.customerName, "Example Golf Club");
  assert.match(o.shipTo ?? "", /^Example Golf Club, 7 Fake St/);
  assert.deepEqual(o.lines.map((l) => [l.name, l.quantity, l.line_total]), [["Seasonal Espresso Blend 1kg", 4, 120], ["Takeaway Cups 8oz (1000)", 2, 130], ["Decaf 250g", 3, 37.5]]);
  assert.equal(o.freight, 10); assert.equal(o.gst, 14); assert.equal(o.total, 311.5);
  assert.deepEqual(o.problems, []);
});

test("flags what doesn't add up; ignores other emails", () => {
  const bad = SIMPLE.replace("Subtotal $525.00", "Subtotal $500.00");
  assert.ok(parseOrdermentumEmail("Invoice - Roaster Co #OMI9001", bad)!.problems.some((p) => /add up/.test(p)));
  assert.equal(parseOrdermentumEmail("Your weekly report", "Hello"), null);
});

import { matchCustomer } from "./match";
test("matching the customer on an order email", () => {
  const cs = [
    { id: "1", name: "Laneway Espresso", business_name: "Laneway Group Pty Ltd", phone: "0478 000 111", delivery_weekday: null },
    { id: "2", name: "Cafe Laneway Mitchell", business_name: null, phone: null, delivery_weekday: null },
    { id: "3", name: "CMAG Cafe", business_name: "Embrace Group Pty Limited", phone: null, delivery_weekday: null },
  ];
  assert.equal(matchCustomer({ customerName: "Cafe Laneway Mitchell", customerBlock: "", phone: null }, cs)?.id, "2");
  assert.equal(matchCustomer({ customerName: "Embrace Group Pty Limited CMAG Cafe176 London Circuit", customerBlock: "Embrace Group Pty Limited CMAG Cafe176 London Circuit", phone: null }, cs)?.id, "3");
  assert.equal(matchCustomer({ customerName: "Someone New", customerBlock: "Someone New 1 Road", phone: "+61 478 000 111" }, cs)?.id, "1");
  assert.equal(matchCustomer({ customerName: "Someone New", customerBlock: "Someone New 1 Road", phone: null }, cs), null);
});

test("packBoxes: 10 kg boxes, biggest bags first, other items in their own box", async () => {
  const { packBoxes } = await import("./rules");
  const thirty = packBoxes([{ name: "Parliament 1kg", quantity: 30, weight_kg: 1 }]);
  assert.equal(thirty.length, 3);
  assert.deepEqual(thirty.map((b) => b.kg), [10, 10, 10]);
  const mixed = packBoxes([{ name: "Blend 1kg", quantity: 12, weight_kg: 1 }, { name: "Decaf 250g", quantity: 4, weight_kg: 0.25 }, { name: "Machine cleaner", quantity: 2, weight_kg: null }]);
  assert.deepEqual(mixed.map((b) => [b.kind, b.kg]), [["coffee", 10], ["coffee", 3], ["other", 0]]);
  assert.deepEqual(mixed[2].items, [{ name: "Machine cleaner", quantity: 2 }]);
  assert.equal(packBoxes([{ name: "Green 30kg", quantity: 1, weight_kg: 30 }]).length, 1);
  assert.equal(packBoxes([{ name: "Cups", quantity: 5, weight_kg: null }]).length, 1);
  assert.equal(packBoxes([]).length, 0);
  assert.equal(packBoxes([{ name: "Blend 5kg", quantity: 3, weight_kg: 5 }], 12).length, 2);
});

test("readWholesale: box size, categories and price groups", async () => {
  const { readWholesale, mergeNames } = await import("./settings");
  const w = readWholesale({ wholesale: { box_kg: 12, categories: ["Coffee", " Coffee ", "", 3], price_groups: ["Husk"] } });
  assert.equal(w.boxKg, 12);
  assert.deepEqual(w.categories, ["Coffee"]);
  assert.equal(readWholesale({}).boxKg, 10);
  assert.deepEqual(mergeNames(["Husk"], ["husk", "Cafe", null]), ["Cafe", "Husk"]);
});

import { checkoutLines, orderFulfilment, cleanFulfilment } from "./rules";

test("checkoutLines: items at GST-inclusive prices plus delivery, adding up to the total", () => {
  const l = checkoutLines([{ name: "Parliament Blend 1 kg", quantity: 2, unit_price: 35, tax_rate: 0 }], 40, 11400);
  assert.deepEqual(l, [
    { name: "Parliament Blend 1 kg", unitCents: 3500, quantity: 2, description: "GST-free" },
    { name: "Delivery", unitCents: 4400, quantity: 1, description: "Includes GST" },
  ]);
  assert.equal(checkoutLines([{ name: "Syrup", quantity: 3, unit_price: 10, tax_rate: 10 }], 0, 3300)?.[0].unitCents, 1100);
  assert.equal(checkoutLines([{ name: "Odd", quantity: 3, unit_price: 3.33, tax_rate: 10 }], 0, 1099), null, "rounding mismatch falls back");
});

test("orderFulfilment", () => {
  assert.equal(orderFulfilment("pickup", "delivery"), "pickup");
  assert.equal(orderFulfilment("delivery", "pickup"), "pickup"); // anyone can choose to collect
  assert.equal(orderFulfilment("delivery", undefined), "delivery");
  assert.equal(orderFulfilment("either", "pickup"), "pickup");
  assert.equal(orderFulfilment("either", undefined), "delivery");
  assert.equal(cleanFulfilment("junk"), "delivery");
});

test("Ordermentum export: summary + line items become orders with lines", async () => {
  const { readOrdermentumExport, isSummaryExport, isLinesExport } = await import("./ordermentum-export");
  const summary = `State,Customer,CustomerId,CustomerAddress1,CustomerAddress2,CustomerSuburb,CustomerState,CustomerPostCode,CustomerDefaultPaymentMethod,OrderNumber,OrderDate,ExcelisedOrderDate,DeliveryDate,DeliveryDateTime,DueDate,DueDateTime,PaidDate,PaidDateTime,InvoicePaymentMethod,Notes,Comment,TotalCost,TotalGST,TotalPaid,TotalDue,TotalFreight
Placed,Flame king brothers,110, Capital golf course,,Narrabundah,Act,2604,card,OMO2759,25/11/2026,25-11-2026 23:50,26/11/2026,,26/11/2026,,26/11/2026,26-11-2026 12:21,card,,,150.00,17.00,null,187.00,20.00
Cancelled,"Royal Canberra Golf Club",46,x,,Yarralumla,ACT,2600,other,OMO2,01/04/2021,01-04-2021 09:00,,,,,,,other,,"hi, there",70.00,0.00,null,70.00,0.00`;
  const lines = `Name,SKU,Quantity,State,Customer,UnitPrice,GST,OrderNumber,ExcelisedOrderDate,ItemComment
Equipment Hire,equipment-hire,1.0000,Placed,Flame king brothers,100.0000,10,OMO2759,25-Nov-2026 23:50:00,
Grinder Hire,grindr,1.0000,Placed,Flame king brothers,50.0000,5,OMO2759,25-Nov-2026 23:50:00,
Royals Blend 1KG,royalsblend-1KG,2.0000,Cancelled,Royal Canberra Golf Club,35.0000,,OMO2,01-Apr-2021 09:00:00,`;
  assert.ok(isSummaryExport(summary) && isLinesExport(lines) && !isSummaryExport(lines));
  const r = readOrdermentumExport(summary, lines);
  assert.equal(r.problems.length, 0);
  assert.deepEqual(r.orders.map((o) => o.number), ["OMO2", "OMO2759"]);
  const fk = r.orders[1];
  assert.equal(fk.total, 187); assert.equal(fk.paidAt, "2026-11-26T12:21"); assert.equal(fk.lines[0].taxRate, 10);
  assert.equal(r.orders[0].cancelled, true); assert.equal(r.orders[0].comment, "hi, there"); assert.equal(r.orders[0].paidAt, null);
  assert.equal(r.customers.length, 2); assert.equal(r.products.length, 3);
});
