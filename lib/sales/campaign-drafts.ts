/**
 * Starting drafts for the two EOI campaigns. Placeholders: {contact} (first name, or "there"), {business} (their
 * business name), {unsubscribe} (their personal opt-out link — required in every email). No savings are promised;
 * details of the sale are only shared once a buyer is qualified and has signed the confidentiality agreement.
 */
export const DEFAULT_SENDER = {
  name: "Shaun Matthews, Bean Culture",
  details: "Sent by Shaun Matthews on behalf of Bean Culture (ABN 33 600 754 676), Canberra ACT · 02 6223 2200 · info@beanculture.com.au",
};

export const DRAFTS: Record<"A" | "B", { subject: string; body: string }> = {
  A: {
    subject: "Confidential Coffee Roastery Acquisition Opportunity",
    body: `Hi {contact},

I'm Shaun Matthews, owner of Bean Culture in Canberra. We're inviting a small number of established roasters to express interest in acquiring the Bean Culture coffee roastery, and {business} stood out as a business that might benefit.

For a roaster looking to grow, it may offer:

- Established, operational roasting infrastructure and commercial roasting equipment
- Additional production capacity without the time and capital of setting up a new facility
- A ready-made base in Canberra and the ACT for wholesale growth and regional expansion
- Immediate access to a working roastery, subject to the terms of sale

Full details, including equipment, capacity, financials and what's included in the sale, are shared only after a short confidentiality agreement.

If you'd like to find out more, just reply to this email or call me on 02 6223 2200. If now isn't the right time, no reply is needed.

Kind regards,
Shaun Matthews
Bean Culture

You're receiving this because your business email is published for business enquiries. If you'd rather not hear from us about this, unsubscribe here: {unsubscribe}`,
  },
  B: {
    subject: "An Opportunity to Bring Your Coffee Roasting In-House",
    body: `Hi {contact},

I'm Shaun Matthews, owner of Bean Culture in Canberra. We're inviting a small number of café and hospitality groups to express interest in acquiring the Bean Culture coffee roastery, as an established way to bring coffee roasting in-house.

For a multi-site operator, owning a roastery can mean:

- Greater control over coffee quality and consistency across every location
- Less reliance on external suppliers and more control of the supply chain
- Your own proprietary blends and private-label coffee
- The potential to improve coffee margins and to open a new wholesale revenue stream
- An operating roastery with equipment in place, rather than building one from scratch

Every business is different, so we don't promise particular savings, but we're happy to work through the numbers with you.

Full details, including equipment, capacity, financials and what's included in the sale, are shared only after a short confidentiality agreement. If you'd like to find out more, just reply to this email or call me on 02 6223 2200. If now isn't the right time, no reply is needed.

Kind regards,
Shaun Matthews
Bean Culture

You're receiving this because your business email is published for business enquiries. If you'd rather not hear from us about this, unsubscribe here: {unsubscribe}`,
  },
};

/** Fill a draft for one recipient (preview). */
export function fillDraft(body: string, v: { contact?: string | null; business: string; unsubscribe: string }) {
  const first = (v.contact ?? "").trim().split(/\s+/)[0];
  return body.replace(/\{contact\}/g, first || "there").replace(/\{business\}/g, v.business).replace(/\{unsubscribe\}/g, v.unsubscribe);
}
