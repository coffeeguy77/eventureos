import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { RESERVED } from "@/lib/short-links";
import { customerBySlug, rememberedToken } from "@/lib/wholesale/friendly";
import { EmailMyLink } from "./form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wholesale ordering", robots: { index: false, follow: false } };

const safeColour = (c?: string | null) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#E8435A");

/**
 * A wholesale customer's friendly address, e.g. eventureos.com.au/beanculture/royalgolfclub (or
 * www.beanculture.com.au/wholesale/royalgolfclub). A phone that has opened their ordering link before goes straight in;
 * anyone else can have the link emailed to an address already on the account.
 */
export default async function FriendlyWholesale({ params }: { params: Promise<{ org: string; customer: string }> }) {
  const { org: orgSlug, customer: custSlug } = await params;
  if (RESERVED.includes(orgSlug)) notFound();
  const db = createServiceClient();
  const f = await customerBySlug(db, orgSlug, custSlug);
  if (!f) notFound();
  const tok = await rememberedToken(db, f.customer, (await cookies()).get("eos_ws")?.value);
  if (tok) redirect(`/order/${tok}`);
  const logo = f.org.logo_url && /^https:\/\//.test(f.org.logo_url) ? f.org.logo_url : null;
  return (
    <main className="min-h-screen bg-canvas text-ink" style={{ ["--pb" as string]: safeColour(f.org.brand_colour) }}>
      <header className="bg-[#3A0F2B] px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt={f.org.name} className="h-9 w-auto max-w-[11rem] object-contain brightness-0 invert" /> : <p className="text-[1.125rem] font-bold text-white">{f.org.name}</p>}
      </header>
      <div className="mx-auto max-w-md px-4 py-10">
        <p className="text-[0.875rem] font-semibold text-[var(--pb)]">Wholesale ordering</p>
        <h1 className="mt-1 text-[2rem] font-bold leading-tight tracking-tight">{f.customer.name}</h1>
        <p className="mt-2 text-[1rem] text-ink-muted">For your security, we&apos;ll email your private ordering link to the address on your account. Open it on this phone once and this page will take you straight in from then on.</p>
        <EmailMyLink orgSlug={f.org.slug} custSlug={custSlug} />
        <p className="mt-6 text-[0.875rem] text-ink-muted">Staff member? Ask your manager to share ordering with you from their Account page.{f.org.contact_email ? <> Need a hand? <a href={`mailto:${f.org.contact_email}`} className="font-medium text-[var(--pb)] underline">{f.org.contact_email}</a></> : null}</p>
      </div>
    </main>
  );
}
