import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { SaleUnsubscribe } from "./button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

/** Public: the opt-out link in business-sale EOI emails. */
export default async function SaleUnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{36}$/i.test(token)) notFound();
  const { data } = await createServiceClient().from("sale_prospect_contacts").select("email, unsubscribed_at, organisations(name)").eq("unsubscribe_token", token).maybeSingle();
  if (!data) notFound();
  const d = data as unknown as { email: string | null; unsubscribed_at: string | null; organisations: { name: string } | null };
  const business = d.organisations?.name ?? "this business";
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-surface p-7 text-center shadow-card ring-1 ring-line">
        <h1 className="text-[1.375rem] font-semibold text-ink">Emails from {business}</h1>
        {d.email && <p className="mt-2 text-[0.9375rem] text-ink-muted">For {d.email}</p>}
        <div className="mt-6"><SaleUnsubscribe token={token} business={business} done={!!d.unsubscribed_at} /></div>
      </div>
    </div>
  );
}
