import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { showroom } from "@/lib/signage/server";
import { siteMeta } from "@/lib/site/meta";
import { SignageFrame } from "@/components/signage/frame";
import { Crumbs } from "@/components/signage/cards";
import { Basket } from "@/components/signage/basket";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ org: string }> }): Promise<Metadata> {
  const sr = await showroom((await params).org, true).catch(() => null);
  if (!sr) return { title: "Not found" };
  return siteMeta(sr.org, `/signage/${sr.org.slug}/quote`, { title: `Your quote | ${sr.org.name}`, robots: { index: false } });
}

/** The quote basket: every product the customer added, priced again, then saved or sent to the team. */
export default async function QuotePage({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ save?: string }> }) {
  const sr = await showroom((await params).org, true);
  if (!sr) notFound();
  const base = `/signage/${sr.org.slug}`;
  return (
    <SignageFrame org={sr.org} cat={sr.cat} base={base} preview={sr.preview}>
      <section className="bg-[var(--char)] text-white">
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6"><Crumbs items={[{ href: base, label: "Signage" }, { label: "Your quote" }]} /><h1 className="sg-display mt-3 text-[2.25rem] sm:text-[3rem]">Your quote</h1></div>
      </section>
      <section className="bg-[var(--mist)] py-8 sm:py-12"><div className="mx-auto max-w-[1240px] px-4 sm:px-6"><Basket slug={sr.org.slug} base={base} preview={sr.preview} saveFirst={(await searchParams).save === "1"} /></div></section>
    </SignageFrame>
  );
}
