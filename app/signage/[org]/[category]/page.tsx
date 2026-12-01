import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { showroom } from "@/lib/signage/server";
import { fromPrice, priceUnit } from "@/lib/signage/catalogue";
import { siteMeta } from "@/lib/site/meta";
import { SignageIcon } from "@/lib/signage/icons";
import { SignageFrame } from "@/components/signage/frame";
import { Crumbs, Process, ProductCard } from "@/components/signage/cards";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ org: string; category: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { org, category } = await params;
  const sr = await showroom(org, true).catch(() => null);
  const c = sr?.cat.categories.find((x) => x.slug === category);
  if (!sr || !c) return { title: "Not found" };
  return siteMeta(sr.org, `/signage/${sr.org.slug}/${c.slug}`, {
    title: `${c.seo_title ?? `${c.name} Canberra`} | ${sr.org.name}`,
    description: c.seo_description ?? `${c.description ?? c.blurb ?? c.name} Canberra — get a live quote online.`,
    ...(sr.preview ? { robots: { index: false } } : {}),
  });
}

/** One category: its subcategories and products, each with a "from" price when its prices are checked. */
export default async function CategoryPage({ params }: P) {
  const { org: slug, category } = await params;
  const sr = await showroom(slug, true);
  const c = sr?.cat.categories.find((x) => x.slug === category);
  if (!sr || !c) notFound();
  const { org, cat, book } = sr;
  const base = `/signage/${org.slug}`;
  const subs = cat.subs.filter((s) => s.category_id === c.id);
  const products = cat.products.filter((p) => p.category_id === c.id);
  const groups = subs.map((s) => ({ s, ps: products.filter((p) => p.subcategory_id === s.id) })).filter((g) => g.ps.length);
  const loose = products.filter((p) => !p.subcategory_id || !subs.some((s) => s.id === p.subcategory_id));
  // when every subcategory holds exactly one product of the same name, show one grid (no repeated headings)
  const flat = groups.every((g) => g.ps.length === 1 && g.ps[0].name === g.s.name);
  const card = (p: (typeof products)[number]) => <ProductCard key={p.id} href={`${base}/${c.slug}/${p.slug}`} name={p.name} blurb={p.blurb} icon={p.icon} photo={p.photo_url} from={fromPrice(p, book)} unit={priceUnit(p, book)} mode={p.quote_mode} />;
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: `${c.name} — ${org.name}`, itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${base}/${c.slug}/${p.slug}` })) };
  return (
    <SignageFrame org={org} cat={cat} base={base} preview={sr.preview}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="bg-[var(--char)] text-white">
        <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14">
          <Crumbs items={[{ href: base, label: "Signage" }, { label: c.name }]} />
          <div className="mt-5 flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--or)]"><SignageIcon name={c.icon} className="h-7 w-7 text-white" /></span>
            <div>
              <h1 className="sg-display text-[2.25rem] sm:text-[3.25rem]">{c.name} <span className="text-white/50">Canberra</span></h1>
              <p className="mt-3 max-w-[44rem] text-[1.0625rem] leading-relaxed text-white/80">{c.description ?? c.blurb}</p>
            </div>
          </div>
          {!flat && groups.length > 1 && (
            <ul className="mt-7 flex flex-wrap gap-2">{groups.map(({ s }) => <li key={s.id}><a href={`#${s.slug}`} className="inline-flex rounded-full px-4 py-2 text-[0.875rem] font-medium text-white ring-1 ring-white/30 hover:bg-white/10">{s.name}</a></li>)}</ul>
          )}
        </div>
      </section>
      <section className="bg-[var(--mist)] py-12 sm:py-16">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          {flat ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[...groups.flatMap((g) => g.ps), ...loose].map(card)}</div> : (
            <div className="space-y-12">
              {groups.map(({ s, ps }) => (
                <div key={s.id} id={s.slug} className="scroll-mt-24">
                  <h2 className="text-[1.5rem] font-extrabold tracking-tight text-[var(--ink)]">{s.name}</h2>
                  {s.blurb && <p className="mt-1 text-[0.9375rem] text-[var(--muted)]">{s.blurb}</p>}
                  <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{ps.map(card)}</div>
                </div>
              ))}
              {loose.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{loose.map(card)}</div>}
            </div>
          )}
          <p className="mt-10 text-[0.9375rem] text-[var(--muted)]">Can&rsquo;t see what you need? <Link className="font-semibold text-[var(--or-deep)] underline" href={`${base}#custom`}>Ask us about a custom project</Link>.</p>
        </div>
      </section>
      <section className="bg-[var(--paper)] py-12"><div className="mx-auto max-w-[1240px] px-4 sm:px-6"><Process /></div></section>
    </SignageFrame>
  );
}
