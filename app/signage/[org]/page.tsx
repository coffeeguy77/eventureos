import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calculator, Layers, MapPin, Play, UploadCloud } from "lucide-react";
import { showroom } from "@/lib/signage/server";
import { siteMeta } from "@/lib/site/meta";
import { darkLogo } from "@/components/site/agency/brand";
import { SignageFrame } from "@/components/signage/frame";
import { CategoryCard, Process } from "@/components/signage/cards";
import { CatalogueSearch } from "@/components/signage/search";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ org: string }> }): Promise<Metadata> {
  const sr = await showroom((await params).org, true).catch(() => null);
  if (!sr) return { title: "Not found" };
  return siteMeta(sr.org, `/signage/${sr.org.slug}`, {
    title: `Signage, Printing & 3D Printing Canberra | ${sr.org.name}`,
    description: `Custom signage, vinyl, vehicle wraps, banners, stickers and 3D printing in Canberra. Choose a product, get a live quote and upload your artwork online.`,
    ...(sr.preview ? { robots: { index: false } } : {}),
  });
}

/** The signage showroom: a product catalogue and the way into every product's live quote. */
export default async function SignageHome({ params }: { params: Promise<{ org: string }> }) {
  const sr = await showroom((await params).org, true);
  if (!sr) notFound();
  const { org, cat, s } = sr;
  const base = `/signage/${org.slug}`;
  const logo = darkLogo(org);
  const custom = cat.categories.find((c) => /custom/i.test(c.slug));
  const grid = cat.categories.filter((c) => c.id !== custom?.id);
  const items = cat.products.map((p) => {
    const c = cat.categories.find((x) => x.id === p.category_id)!;
    const sub = cat.subs.find((x) => x.id === p.subcategory_id);
    return { href: `${base}/${c.slug}/${p.slug}`, name: p.name, category: c.name, icon: p.icon, text: [p.name, p.blurb, p.keywords, sub?.name, c.name, c.blurb].join(" ").toLowerCase() };
  });
  const ld = { "@context": "https://schema.org", "@type": "LocalBusiness", name: org.name, ...(org.contact_phone ? { telephone: org.contact_phone } : {}), ...(org.address ? { address: org.address } : {}), areaServed: "Canberra",
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Signage and printing", itemListElement: cat.categories.map((c) => ({ "@type": "OfferCatalog", name: c.name })) } };
  return (
    <SignageFrame org={org} cat={cat} base={base} preview={sr.preview}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--char)] text-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h1 className="sg-display text-[3rem] sm:text-[4.5rem]">{s.heroTitle ?? "You imagine it."}<br /><span className="text-[var(--or)]">{s.heroAccent ?? "We make it."}</span></h1>
            <p className="mt-6 max-w-[34rem] text-[1.125rem] leading-relaxed text-white/80">{s.intro ?? "Canberra's signage, printing and 3D manufacturing studio. Customise your product, upload your artwork and get a quote online."}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#products" className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-[var(--or)] px-7 text-[1.0625rem] font-semibold text-white hover:bg-[var(--or-deep)]"><Calculator className="h-5 w-5" aria-hidden />Build your quote now</a>
              <a href="#process" className="inline-flex h-14 items-center justify-center gap-2 rounded-lg px-7 text-[1.0625rem] font-semibold text-white ring-1 ring-white/40 hover:bg-white/10"><Play className="h-4 w-4" aria-hidden />See how it works</a>
            </div>
            <ul className="mt-9 grid grid-cols-2 gap-x-6 gap-y-3 text-[0.9375rem] text-white/85 sm:flex sm:flex-wrap">
              <li className="flex items-center gap-2"><Calculator className="h-4 w-4 text-[var(--or)]" aria-hidden />Live online quotes</li>
              <li className="flex items-center gap-2"><Layers className="h-4 w-4 text-[var(--or)]" aria-hidden />Wide material range</li>
              <li className="flex items-center gap-2"><UploadCloud className="h-4 w-4 text-[var(--or)]" aria-hidden />Upload artwork online</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[var(--or)]" aria-hidden />Made in Canberra</li>
            </ul>
          </div>
          {/* The one bold moment: the business's own sign, as a lit fascia */}
          <div aria-hidden className="relative hidden lg:block">
            <div className="sg-cut relative -skew-y-3 rounded-sm bg-[var(--char2)] px-10 py-14 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] ring-1 ring-white/10">
              <div className="absolute inset-x-0 bottom-0 h-2 bg-[var(--or)]" />
              <div className="absolute -right-3 top-6 h-[70%] w-3 bg-[var(--or)]" />
              {logo ? <img src={logo} alt="" className="mx-auto h-20 w-auto max-w-full object-contain drop-shadow-[0_0_18px_rgba(255,255,255,.25)]" /> : <p className="text-center text-[3rem] font-extrabold tracking-tight">{org.name}</p>}
              <p className="mt-6 text-center text-[1.125rem] font-bold uppercase tracking-[0.2em] text-white/90">Signs <span className="text-[var(--or)]">|</span> Print <span className="text-[var(--or)]">|</span> 3D manufacturing</p>
            </div>
          </div>
        </div>
      </section>

      {/* Catalogue */}
      <section id="products" className="scroll-mt-20 bg-[var(--mist)] py-14 sm:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="text-center">
            <h2 className="sg-display text-[2.25rem] sm:text-[2.75rem]">What can we create for you?</h2>
            <p className="mt-3 text-[1.0625rem] text-[var(--muted)]">Choose a product to customise it, see a live quote and send your job online.</p>
          </div>
          <div className="mt-8"><CatalogueSearch items={items} /></div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {grid.map((c) => <CategoryCard key={c.id} href={`${base}/${c.slug}`} name={c.name} blurb={c.blurb} icon={c.icon} photo={c.photo_url} />)}
          </div>
          {custom && (
            <div id="custom" className="mt-5 grid scroll-mt-24 items-center gap-6 overflow-hidden rounded-xl bg-[var(--char)] p-6 text-white sm:p-8 md:grid-cols-[1fr_auto]">
              <div>
                <h3 className="text-[1.5rem] font-extrabold tracking-tight">Need something unique?</h3>
                <p className="mt-2 max-w-2xl text-[1rem] text-white/80">{custom.description ?? "Have a custom idea or a multi-product project? We can help with design, manufacturing and installation."}</p>
              </div>
              <Link href={`${base}/${custom.slug}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--or)] px-6 font-semibold text-white hover:bg-[var(--or-deep)]">Start a custom project <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          )}
        </div>
      </section>

      {/* Process */}
      <section id="process" className="scroll-mt-20 bg-[var(--paper)] py-14 sm:py-16">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_2fr] lg:items-center">
          <div><h2 className="sg-display text-[2rem]">Our simple quote process</h2><p className="mt-2 text-[1rem] text-[var(--muted)]">From idea to finished product in five steps.</p></div>
          <Process />
        </div>
      </section>

      {/* Local */}
      <section className="border-t border-[var(--line)] bg-[var(--mist)] py-14 sm:py-16">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6">
          <h2 className="sg-display text-[2rem]">{s.localTitle ?? "Canberra's local printing & signage"}</h2>
          <p className="mt-4 whitespace-pre-line text-[1.0625rem] leading-relaxed text-[var(--muted)]">{s.localText ?? `${org.name} makes signage, custom printing and 3D printed parts for businesses, events and organisations across Canberra and the surrounding region — from shopfront signs and vehicle graphics to large-format prints and prototypes.`}</p>
        </div>
      </section>
    </SignageFrame>
  );
}
