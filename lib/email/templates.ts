/** Branded, email-client-safe invitation emails (inline styles, table layout). */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const safeColour = (c?: string | null) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#6028EC");

function layout(o: { brand: string; logoUrl?: string | null; businessName: string; heading: string; paragraphs: string[]; button?: { label: string; url: string } | null; footer: string }) {
  const colour = safeColour(o.brand);
  const logo = o.logoUrl && /^https:\/\//.test(o.logoUrl)
    ? `<img src="${esc(o.logoUrl)}" alt="${esc(o.businessName)}" height="40" style="display:block;height:40px;max-width:200px;border:0">`
    : `<div style="font:600 18px/1.3 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">${esc(o.businessName)}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#f4f4f5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;border:1px solid #e4e4e7">
<tr><td style="padding:28px 28px 8px">${logo}</td></tr>
<tr><td style="padding:12px 28px 0;font:600 20px/1.35 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">${esc(o.heading)}</td></tr>
${o.paragraphs.map((p) => `<tr><td style="padding:12px 28px 0;font:400 15px/1.55 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#3f3f46">${esc(p)}</td></tr>`).join("")}
${o.button ? `<tr><td style="padding:24px 28px 8px"><a href="${esc(o.button.url)}" style="display:inline-block;background:${colour};color:#ffffff;text-decoration:none;font:600 15px/1 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:14px 22px;border-radius:10px">${esc(o.button.label)}</a></td></tr>
<tr><td style="padding:8px 28px 28px;font:400 12.5px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#71717a">If the button doesn't work, copy this link:<br><a href="${esc(o.button.url)}" style="color:#71717a;word-break:break-all">${esc(o.button.url)}</a></td></tr>` : `<tr><td style="padding:0 0 24px"></td></tr>`}
</table>
<p style="margin:16px 0 0;font:400 12px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#a1a1aa">${esc(o.footer)}</p>
</td></tr></table></body></html>`;
}

export function teamInviteEmail(o: { businessName: string; inviterName: string; roleLabel: string; roleHint: string; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `${o.inviterName} invited you to join ${o.businessName} on EventureOS`;
  const paragraphs = [
    `${o.inviterName} has invited you to ${o.businessName}'s EventureOS as ${o.roleLabel} — ${o.roleHint.charAt(0).toLowerCase()}${o.roleHint.slice(1)}.`,
    "Create your account with this email address and you'll be in straight away.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: `Join ${o.businessName}`, paragraphs,
    button: { label: "Accept invitation", url: o.url }, footer: `Sent by EventureOS on behalf of ${o.businessName}. Not expecting this? You can ignore it.` });
  const text = `${paragraphs.join("\n\n")}\n\nAccept: ${o.url}\n\nNot expecting this? You can ignore it.`;
  return { subject, html, text };
}

/** A business account EventureOS has set up for a client: the owner's welcome and sign-up link. */
export function clientWelcomeEmail(o: { businessName: string; ownerName: string | null; url: string; apps: string[] }) {
  const subject = `Your EventureOS account for ${o.businessName} is ready`;
  const paragraphs = [
    `Hi${o.ownerName ? ` ${o.ownerName}` : ""}, we've set up ${o.businessName} on EventureOS and made you its owner.`,
    o.apps.length ? `Switched on for you: ${o.apps.join(", ")}, plus enquiries, clients, quotes, events, calendar, invoices and the customer portal.` : "Enquiries, clients, quotes, events, calendar, invoices and the customer portal are ready to use.",
    "Create your account with this email address and you'll go straight in.",
  ];
  const html = layout({ brand: "#6028EC", businessName: "EventureOS", heading: `Welcome to EventureOS`, paragraphs,
    button: { label: "Set up my account", url: o.url }, footer: "Not expecting this? You can ignore it." });
  const text = `${paragraphs.join("\n\n")}\n\nSet up your account: ${o.url}\n\nNot expecting this? You can ignore it.`;
  return { subject, html, text };
}

export function portalInviteEmail(o: { businessName: string; inviterName: string | null; firstName: string; eventName: string; eventDate: string | null; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `You've been added to ${o.eventName} with ${o.businessName}`;
  const paragraphs = [
    `Hi ${o.firstName},`,
    `${o.inviterName ? `${o.inviterName} added you` : "You've been added"} to ${o.eventName}${o.eventDate ? ` (${o.eventDate})` : ""} with ${o.businessName}.`,
    "In the booking portal you can see the details, the quote, invoices and documents, and message us. Sign in with this email address — we'll send you a one-time code, no password needed.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Your booking portal", paragraphs,
    button: { label: "Open the booking", url: o.url }, footer: `Sent on behalf of ${o.businessName}. Not expecting this? You can ignore it.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen the booking: ${o.url}`;
  return { subject, html, text };
}

/** Invite someone at a client to their portal, opening one ongoing project (Nerd Herd → Projects). */
export function projectInviteEmail(o: { businessName: string; inviterName: string | null; firstName: string; projectName: string; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `Your portal for ${o.projectName} with ${o.businessName}`;
  const paragraphs = [
    `Hi ${o.firstName},`,
    `${o.inviterName ? `${o.inviterName} has given you` : "You've been given"} access to ${o.projectName} in the ${o.businessName} client portal.`,
    "You can see where the project is up to and what's been done, and ask for changes or new tasks. Sign in with this email address — we'll send you a one-time code, no password needed.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Your client portal", paragraphs,
    button: { label: "Open the project", url: o.url }, footer: `Sent on behalf of ${o.businessName}. Not expecting this? You can ignore it.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen the project: ${o.url}`;
  return { subject, html, text };
}

export function bookingApprovalEmail(o: { businessName: string; eventName: string; customer: string | null; when: string; dateText: string | null; venue: string | null; url: string }) {
  const subject = `Approve booking: ${o.eventName} — ${o.when}`;
  const paragraphs = [
    `${o.customer ?? "A customer"} just accepted the quote for ${o.eventName}${o.dateText ? ` on ${o.dateText}` : ""}${o.venue ? ` at ${o.venue}` : ""} — ${o.when}.`,
    "It is NOT confirmed yet: it isn't on the calendar and no invoice has been raised. Their portal tells them you still need to confirm.",
    "Check you have the staff and equipment, then approve it on the event page. If you can't do it, call the customer and cancel the event.",
  ];
  const html = layout({ brand: "#D97706", businessName: o.businessName, heading: `Short-notice booking: ${o.when}`, paragraphs,
    button: { label: "Review and approve", url: o.url }, footer: `Sent by EventureOS to ${o.businessName}'s owners and admins. Change this in Settings → Automations → Booking approval.` });
  const text = `${paragraphs.join("\n\n")}\n\nReview and approve: ${o.url}`;
  return { subject, html, text };
}

export function xeroQuoteAcceptedEmail(o: { businessName: string; customer: string; quoteNumber: string; amount: string; acceptedAt: string; upcoming: string[]; url: string }) {
  const subject = `${o.customer} accepted ${o.quoteNumber} in Xero — confirm the booking`;
  const paragraphs = [
    `${o.customer} accepted quote ${o.quoteNumber} (${o.amount}) in Xero at ${o.acceptedAt}.`,
    "Quotes accepted in Xero skip EventureOS's booking approval, so nothing has been confirmed with them. Check the date, make sure you have staff and equipment, and reply so they know where they stand.",
    o.upcoming.length ? `Upcoming bookings on your calendar for them: ${o.upcoming.join("; ")}.` : "There's nothing on your calendar for them yet — if the event is soon, contact them now.",
  ];
  const html = layout({ brand: "#D97706", businessName: o.businessName, heading: `Quote accepted in Xero: ${o.customer}`, paragraphs,
    button: { label: "Open the client", url: o.url }, footer: `Sent by EventureOS to ${o.businessName}'s owners and admins when a quote is accepted in Xero.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen the client: ${o.url}`;
  return { subject, html, text };
}

export function staffAppInviteEmail(o: { businessName: string; firstName: string; inviterName: string | null; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `Your ${o.businessName} staff app`;
  const paragraphs = [
    `Hi ${o.firstName},`,
    `${o.inviterName ? `${o.inviterName} has set you up` : "You've been set up"} on the ${o.businessName} staff app — your shifts, job addresses and details, the job board for swapping shifts, your hours and pay, all in one place.`,
    "Open it on your phone and sign in with this email address (we'll email you a code, no password). Then add it to your home screen so it opens like an app: on iPhone tap Share → Add to Home Screen; on Android tap the ⋮ menu → Add to Home screen.",
    "Keep accepting the Google Calendar invites too — your calendar gives you the reminders, the app gives you everything else.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Your staff app", paragraphs,
    button: { label: "Open the staff app", url: o.url }, footer: `Sent on behalf of ${o.businessName}.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen the staff app: ${o.url}`;
  return { subject, html, text };
}

export function staffSignInEmail(o: { businessName: string; firstName: string; url: string; code: string | null; brand?: string | null; logoUrl?: string | null }) {
  const subject = `Sign in to the ${o.businessName} staff app`;
  const paragraphs = [
    `Hi ${o.firstName},`,
    "Tap the button to sign in to the staff app. The link works once and expires in an hour.",
    ...(o.code ? [`Using the app from your iPhone home screen? Type this code into the app instead: ${o.code}`] : []),
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Sign in to the staff app", paragraphs,
    button: { label: "Sign in", url: o.url }, footer: `Didn't ask for this? You can ignore it — nobody can sign in without this email. Sent on behalf of ${o.businessName}.` });
  const text = `${paragraphs.join("\n\n")}\n\nSign in: ${o.url}`;
  return { subject, html, text };
}

/** A wholesale customer's private ordering link (sent when the business clicks "Email the ordering link"). */
export function wholesaleLinkEmail(o: { businessName: string; customerName: string; deliveryDay: string; url: string; brand?: string | null; logoUrl?: string | null;
  pickup?: "delivery" | "pickup" | "either" | "post"; pays?: string | null; welcome?: boolean }) {
  const welcome = o.welcome !== false;
  const subject = welcome ? `Welcome to ${o.businessName} wholesale — your ordering link` : `Your ${o.businessName} ordering link`;
  const how = o.pickup === "pickup" ? `Orders are ready to pick up from ${o.deliveryDay} — no delivery fee and no minimum.`
    : o.pickup === "either" ? `Choose delivery (next ${o.deliveryDay}) or pick it up yourself — pickup has no delivery fee.`
    : `Orders go on the next ${o.deliveryDay} delivery.`;
  const paragraphs = [
    `Hi ${o.customerName},`,
    welcome ? `Welcome aboard — your ${o.businessName} wholesale account is ready. You can place orders online any time, with your own prices.` : `Here's your link to place ${o.businessName} orders online, with your own prices.`,
    how,
    ...(o.pays ? [o.pays] : []),
    "Keep this link — it's just for your business, so there's nothing to sign up for. Bookmark it or add it to your phone's home screen, and use “Same as last order” to reorder in seconds.",
    "Any questions, just reply to this email.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: welcome ? "Welcome — your ordering link" : "Your ordering link", paragraphs,
    button: { label: "Place an order", url: o.url }, footer: `Sent by ${o.businessName}. Please don't share this link outside your business.` });
  const text = `${paragraphs.join("\n\n")}\n\nPlace an order: ${o.url}`;
  return { subject, html, text };
}

/** Monthly summary for a client's gift card account (only sent when the card was used that month). */
export function giftcardSummaryEmail(o: { businessName: string; accountName: string; contactName: string; month: string; spent: string; uses: number; days: number; balance: string | null;
  top: { person: string; uses: number; spent: string }[]; unnamed: number; toppedUp: string | null; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `${o.accountName} gift card — ${o.month} summary`;
  const paragraphs = [
    `Hi ${o.contactName},`,
    `In ${o.month} your ${o.businessName} gift card was used ${o.uses} time${o.uses === 1 ? "" : "s"} on ${o.days} day${o.days === 1 ? "" : "s"}, for ${o.spent} in total.${o.toppedUp ? ` ${o.toppedUp} was added.` : ""}${o.balance ? ` The balance is now ${o.balance}.` : ""}`,
    ...(o.top.length ? [`Most use: ${o.top.map((t) => `${t.person} — ${t.uses} time${t.uses === 1 ? "" : "s"}, ${t.spent}`).join("; ")}.`] : []),
    ...(o.unnamed ? [`${o.unnamed} order${o.unnamed === 1 ? " had" : "s had"} no name on ${o.unnamed === 1 ? "it" : "them"} — you can see who usually orders the same thing on your page.`] : []),
    "See every use, day by day, on your page.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: `${o.month} at a glance`, paragraphs, button: { label: "See the full report", url: o.url }, footer: `Sent by ${o.businessName} once a month when your card has been used.` });
  return { subject, html, text: `${paragraphs.join("\n\n")}\n\n${o.url}` };
}

/** Christmas / holiday closure mail-out: the dates, the last and first deliveries, and the customer's planner link. */
export function wholesaleHolidayEmail(o: { businessName: string; customerName: string; closedFrom: string; closedTo: string; lastDelivery: string; resumeDelivery: string;
  plannerUrl: string; roastWindow?: string | null; readyDays: number; message?: string | null; brand?: string | null; logoUrl?: string | null; newPortal?: boolean }) {
  const subject = `Christmas closure — plan your order before ${o.lastDelivery}`;
  const paragraphs = [
    `Hi ${o.customerName},`,
    `${o.businessName} is closed from ${o.closedFrom} to ${o.closedTo}. Our last delivery this year is ${o.lastDelivery}, and normal deliveries start again ${o.resumeDelivery}.`,
    ...(o.message ? [o.message] : []),
    "To make sure you don't run out, we've set up a Christmas planner. It looks at what you've ordered over the last 3 months, lets you tap the days you'll be closed and add a buffer, and works out one bigger order to see you through. Then add it to your order in one tap.",
    `We'll roast it to your order and label every box: "Ready to use" coffee for the first ${o.readyDays} days, and "Fresh roast" coffee${o.roastWindow ? ` roasted ${o.roastWindow}` : ""} to keep sealed and use after that, so it's at its best when you get to it.`,
    ...(o.newPortal !== false ? ["This is also our new online ordering system — from the new year, please order through this link instead of Ordermentum. It's just for your business, so keep it handy."] : []),
    "Any questions, just reply to this email.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Plan your Christmas order", paragraphs,
    button: { label: "Open my Christmas planner", url: o.plannerUrl }, footer: `Sent by ${o.businessName}. Please don't share this link outside your business.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen your Christmas planner: ${o.plannerUrl}`;
  return { subject, html, text };
}

/** A wholesale customer's own renewal reminder — only ever sent because they switched it on in their portal. */
export function contractRenewalEmail(o: { businessName: string; customerName: string; title: string; termEnd: string; notice: string | null; autoRenew: boolean; url: string; brand?: string | null; logoUrl?: string | null }) {
  const subject = `Reminder: your ${o.businessName} agreement ${o.autoRenew ? "renews" : "ends"} ${o.termEnd}`;
  const paragraphs = [
    `Hi ${o.customerName},`,
    `You asked us to remind you before your ${o.title} comes up. The current term ${o.autoRenew ? "renews automatically" : "ends"} on ${o.termEnd}.`,
    ...(o.notice ? [`If you don't want it to renew, written notice needs to reach us by ${o.notice}. If you're happy to continue, there's nothing you need to do.`] : []),
    "You can see the agreement, your dates and the reminder setting in your account at any time.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Your agreement reminder", paragraphs,
    button: { label: "View my agreement", url: o.url }, footer: `Sent by ${o.businessName} because you switched on renewal reminders. You can turn them off on the same page.` });
  const text = `${paragraphs.join("\n\n")}\n\nView my agreement: ${o.url}`;
  return { subject, html, text };
}

export function wholesaleOrderEmail(o: { businessName: string; customerName: string; number: string; delivery: string; lines: string[]; total: string; paidNote: string; url: string; brand?: string | null; logoUrl?: string | null; pickupUrl?: string | null }) {
  const subject = `Order ${o.number} confirmed — ${o.businessName}`;
  const paragraphs = [`Hi ${o.customerName},`, o.pickupUrl ? `Thanks — we've got your order ${o.number} for ${o.delivery}.` : `Thanks — we've got your order ${o.number} for delivery ${o.delivery}.`, ...o.lines, `Total ${o.total}. ${o.paidNote}`,
    ...(o.pickupUrl ? ["When you come to collect, open your pickup pass and show the QR code at the counter."] : [])];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: `Order ${o.number}`, paragraphs,
    button: o.pickupUrl ? { label: "Open my pickup pass", url: o.pickupUrl } : { label: "Order again", url: o.url }, footer: `Sent by ${o.businessName}. Reply to this email if anything needs changing.` });
  const text = `${paragraphs.join("\n\n")}${o.pickupUrl ? `\n\nPickup pass: ${o.pickupUrl}` : ""}\n\nOrder again: ${o.url}`;
  return { subject, html, text };
}

/** To kitchen staff: catering jobs that are new, changed or cancelled (one block of lines per job). */
export function kitchenJobsEmail(o: { businessName: string; firstName: string; subject: string; blocks: string[][]; url: string; brand?: string | null; logoUrl?: string | null }) {
  const paragraphs = [`Hi ${o.firstName},`, "Here's what's new or changed in catering:", ...o.blocks.map((b) => b.filter(Boolean).join(" · "))];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.subject, paragraphs,
    button: { label: "Open the Kitchen tab", url: o.url }, footer: `Sent by ${o.businessName} because you're set up as kitchen staff.` });
  const text = `Hi ${o.firstName},\n\nHere's what's new or changed in catering:\n\n${o.blocks.map((b) => b.filter(Boolean).join("\n")).join("\n\n")}\n\nOpen the Kitchen tab: ${o.url}`;
  return { subject: o.subject, html, text };
}

/** The franchise application link, sent when the business clicks "Send application" on an enquiry. */
export function franchiseApplicationEmail(o: { businessName: string; firstName: string; url: string; note?: string | null; brand?: string | null; logoUrl?: string | null }) {
  const subject = `Your ${o.businessName} franchise application`;
  const paragraphs = [
    `Hi ${o.firstName},`,
    `Thanks for your interest in joining ${o.businessName}. The next step is a short application — it takes about 10 minutes and tells us about you, where you'd like to open and how you'd fund it.`,
    ...(o.note ? [o.note] : []),
    "Once it's in, we'll read it carefully and be in touch about a meeting.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: "Your application", paragraphs,
    button: { label: "Start my application", url: o.url }, footer: `Sent by ${o.businessName}. This link is just for you.` });
  const text = `${paragraphs.join("\n\n")}\n\nStart your application: ${o.url}`;
  return { subject, html, text };
}

/** A receipt or paid tax invoice sent from the invoice page (the PDF is attached). */
export function invoiceDocEmail(o: { businessName: string; heading: string; message: string; url: string; brand?: string | null; logoUrl?: string | null; signatureText?: string | null }) {
  const paragraphs = o.message.split(/\n{2,}/).map((p) => p.replace(/\n/g, " ").trim()).filter(Boolean);
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.heading, paragraphs,
    button: { label: "View invoice & receipts", url: o.url }, footer: `Sent by ${o.businessName}. The PDF is attached to this email.` });
  const text = `${o.message}\n\nView your invoice and receipts: ${o.url}${o.signatureText ? `\n\n${o.signatureText}` : ""}`;
  return { html, text };
}

/** A print job quote: the lines, the total and a link to approve it (and send more artwork). */
export function printQuoteEmail(o: { businessName: string; firstName: string; number: string; lines: { description: string; amount: string }[]; exGst: string; gst: string; total: string; note?: string | null; url: string; brand?: string | null; logoUrl?: string | null }) {
  const paragraphs = [
    `Hi ${o.firstName},`,
    `Here's your quote for print job ${o.number}:`,
    ...o.lines.map((l) => `${l.description} — ${l.amount}`),
    `Subtotal ${o.exGst} + GST ${o.gst} = ${o.total}`,
    ...(o.note ? [o.note] : []),
    "Approve it with the button below and we'll get printing. You can also send more artwork there.",
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: `Quote for print job ${o.number}: ${o.total}`, paragraphs,
    button: { label: "View & approve the quote", url: o.url }, footer: `Sent by ${o.businessName}.` });
  const text = `${paragraphs.join("\n")}\n\nView & approve: ${o.url}`;
  return { html, text };
}

/** A hosting notice (overdue, suspension warning, suspended, back online), written from the business's templates. */
export function hostingNoticeEmail(o: { brandName: string; subject: string; message: string; payUrl: string | null; brand?: string | null; logoUrl?: string | null }) {
  const paragraphs = o.message.split(/\n{2,}/).map((p) => p.replace(/\n/g, " ").trim()).filter(Boolean);
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.brandName, heading: o.subject, paragraphs,
    button: o.payUrl ? { label: "Pay the invoice", url: o.payUrl } : null, footer: `Sent by ${o.brandName}.` });
  return { html, text: o.message };
}

/** An account statement: what's owing, invoice by invoice, with one button to view and pay (all or some). */
export function statementEmail(o: { businessName: string; customerName: string; message: string; lines: { number: string; due: string; amount: string }[]; total: string; url: string; brand?: string | null; logoUrl?: string | null; heading?: string }) {
  const paragraphs = [
    ...o.message.split(/\n{2,}/).map((p) => p.replace(/\n/g, " ").trim()).filter(Boolean),
    ...o.lines.map((l) => `Invoice ${l.number} — ${l.amount} (${l.due})`),
    `Total owing: ${o.total}`,
  ];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.heading ?? `Your account statement`, paragraphs,
    button: { label: "View statement & pay", url: o.url }, footer: `Sent by ${o.businessName}. Open any invoice from your statement, and pay all or just some of them.` });
  const text = `${o.message}\n\n${o.lines.map((l) => `Invoice ${l.number} — ${l.amount} (${l.due})`).join("\n")}\nTotal owing: ${o.total}\n\nView your statement and pay: ${o.url}`;
  return { html, text };
}

/** To a staff member: their roster for the week was published or changed (one line per shift). */
export function rosterEmail(o: { businessName: string; firstName: string; subject: string; intro: string; lines: string[]; url: string; brand?: string | null; logoUrl?: string | null }) {
  const paragraphs = [`Hi ${o.firstName},`, o.intro, ...(o.lines.length ? o.lines : ["No shifts this week."])];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.subject, paragraphs,
    button: { label: "Open the staff app", url: o.url }, footer: `Sent by ${o.businessName} because you're on the roster.` });
  const text = `${paragraphs.join("\n\n")}\n\nOpen the staff app: ${o.url}`;
  return { subject: o.subject, html, text };
}

/** An appointment: booked, changed, waiting for a reply, or cancelled — with the details and a button (manage / portal). */
export function appointmentEmail(o: { businessName: string; heading: string; intro: string; details: string[]; button: { label: string; url: string }; extra?: string | null; brand?: string | null; logoUrl?: string | null }) {
  const paragraphs = [o.intro, ...o.details, ...(o.extra ? [o.extra] : [])];
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.heading, paragraphs, button: o.button, footer: `Sent by ${o.businessName}. The calendar file is attached — open it to add this to your calendar.` });
  const text = `${paragraphs.join("\n\n")}\n\n${o.button.label}: ${o.button.url}`;
  return { html, text };
}

/** A personal-looking email from the support team (ticket replies, quotes, nudges): the message, an optional button, then the sender's signature. */
export function ticketMail(o: { message: string; button?: { label: string; url: string } | null; signatureHtml?: string | null; signatureText?: string | null; brand?: string | null; footer?: string | null }) {
  const colour = safeColour(o.brand);
  const font = "font:400 15px/1.55 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#27272a";
  const paras = o.message.trim().split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;${font}">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const btn = o.button ? `<p style="margin:6px 0 20px"><a href="${esc(o.button.url)}" style="display:inline-block;background:${colour};color:#ffffff;text-decoration:none;font:600 15px/1 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:13px 20px;border-radius:10px">${esc(o.button.label)}</a></p>` : "";
  const sig = o.signatureHtml ? `<div style="margin-top:18px">${o.signatureHtml}</div>` : "";
  const foot = o.footer ? `<p style="margin:22px 0 0;font:400 12px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#a1a1aa">${esc(o.footer)}</p>` : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:20px 16px;background:#ffffff"><div style="max-width:600px">${paras}${btn}${sig}${foot}</div></body></html>`;
  const text = `${o.message.trim()}${o.button ? `\n\n${o.button.label}: ${o.button.url}` : ""}${o.signatureText ? `\n\n${o.signatureText}` : ""}${o.footer ? `\n\n${o.footer}` : ""}`;
  return { html, text };
}

/** Tell a team member something happened on a ticket (client replied, viewed or accepted the quote, paid…). */
export function staffTicketAlert(o: { businessName: string; heading: string; lines: string[]; url: string; brand?: string | null; logoUrl?: string | null }) {
  const html = layout({ brand: o.brand ?? "#6028EC", logoUrl: o.logoUrl, businessName: o.businessName, heading: o.heading, paragraphs: o.lines, button: { label: "Open the ticket", url: o.url }, footer: `EventureOS · Nerd Herd alerts for ${o.businessName}. Turn these off in Nerd Herd → Settings.` });
  const text = `${o.heading}\n\n${o.lines.join("\n\n")}\n\nOpen the ticket: ${o.url}`;
  return { html, text };
}
