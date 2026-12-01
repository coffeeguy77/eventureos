import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formMachines, loadMachines, showroom } from "@/lib/signage/server";
import { fromPrice } from "@/lib/signage/catalogue";
import { productForm } from "@/lib/signage/form";
import { siteMeta } from "@/lib/site/meta";
import { SignageIcon } from "@/lib/signage/icons";
import { SignageFrame } from "@/components/signage/frame";
import { Crumbs, Media } from "@/components/signage/cards";
import { Configurator } from "@/components/signage/configurator";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ org: string; category: string; product: string }>; searchParams: Promise<{ w?: string; h?: string; q?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { org, category, product } = await params;
  const sr = await showroom(org, true).catch(() => null);
  const c = sr?.cat.categories.find((x) => x.slug === category), p = sr?.cat.products.find((x) => x.slug === product && x.category_id === c?.id);
  if (!sr || !c || !p) return { title: "Not found" };
  return siteMeta(sr.org, `/signage/${sr.org.slug}/${c.slug}/${p.slug}`, {
    title: `${p.seo_title ?? `${p.name} Canberra`} | ${sr.org.name}`,
    description: p.seo_description ?? `${p.blurb ?? p.name} Made in Canberra — get a live quote online.`,
    ...(p.photo_url ? { openGraph: { images: [p.photo_url] } } : {}),
    ...(sr.preview ? { robots: { index: false } } : {}),
  });
}

/** One product: what it is, and its configurator with a live quote. */
export default async function ProductPage({ params, searchParams }: P) {
  const { org: slug, category, product } = await params;
  const sp = await searchParams;
  const sr = await showroom(slug, true);
  const c = sr?.cat.categories.find((x) => x.slug === category);
  const p = sr?.cat.products.find((x) => x.slug === product && x.category_id === c?.id);
  if (!sr || !c || !p) notFound();
  const { org, cat, book } = sr;
  const base = `/signage/${org.slug}`;
  const machines = p.engine === "print3d" ? formMachines(await loadMachines(org.id)) : [];
  const form = productForm(p, cat, book, machines);
  const others = cat.products.filter((x) => x.category_id === c.id && x.id !== p.id).slice(0, 8);
  const n = (v?: string) => { const x = Math.round(Number(v)); return Number.isFinite(x) && x > 0 && x <= 100000 ? x : undefined; };
  const from = fromPrice(p, book);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description ?? p.blurb ?? undefined, ...(p.photo_url ? { image: p.photo_url } : {}),
    brand: { "@type": "Brand", name: org.name }, ...(from != null ? { offers: { "@type": "Offer", priceCurrency: "AUD", price: (from / 100).toFixed(2), availability: "https://schema.org/InStock", areaServed: "Canberra" } } : {}) };
  return (
    <SignageFrame org={org} cat={cat} base={base} preview={sr.preview}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="bg-[var(--char)] text-white">
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
          <Crumbs items={[{ href: base, label: "Signage" }, { href: `${base}/${c.slug}`, label: c.name }, { label: p.name }]} />
          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--or)]"><SignageIcon name={p.icon} className="h-7 w-7 text-white" /></span>
            <div><h1 className="sg-display text-[2rem] sm:text-[2.75rem]">{p.name}</h1>{p.blurb && <p className="mt-1 text-[1rem] text-white/80">{p.blurb}</p>}</div>
          </div>
        </div>
      </section>
      <section className="bg-[var(--mist)] py-8 sm:py-10">
        <div className="mx-auto grid max-w-[1240px] gap-6 px-4 sm:px-6 xl:grid-cols-[260px_1fr]">
          <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
            <div className="overflow-hidden rounded-xl ring-1 ring-[var(--line)]"><div className="aspect-[4/3]"><Media photo={p.photo_url} icon={p.icon} alt={p.name} /></div></div>
            <div>
              <h2 className="text-[1.125rem] font-extrabold tracking-tight text-[var(--ink)]">About {p.name.toLowerCase()}</h2>
              <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-[var(--muted)]">{p.description ?? p.blurb ?? c.description}</p>
            </div>
            {others.length > 0 && (
              <div className="rounded-xl bg-[var(--paper)] p-4 ring-1 ring-[var(--line)]">
                <h2 className="text-[0.9375rem] font-bold text-[var(--ink)]">Also in {c.name}</h2>
                <ul className="mt-2 space-y-1.5">{others.map((o) => <li key={o.id}><Link href={`${base}/${c.slug}/${o.slug}`} className="flex items-center gap-2 text-[0.875rem] text-[var(--ink)] hover:text-[var(--or-deep)]"><SignageIcon name={o.icon} className="h-4 w-4 text-[var(--or)]" />{o.name}</Link></li>)}</ul>
              </div>
            )}
          </aside>
          <Configurator slug={org.slug} base={base} catSlug={c.slug} form={form} preview={sr.preview} initial={{ w: n(sp.w), h: n(sp.h), q: n(sp.q) }} />
        </div>
      </section>
    </SignageFrame>
  );
}
