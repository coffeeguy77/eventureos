import Link from "next/link";
import { ArrowRight, Calculator, Check, CloudUpload, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { SignageIcon } from "@/lib/signage/icons";

/** A product's or category's picture: its photo, or its icon on a charcoal panel with a cut-vinyl texture. */
export function Media({ photo, icon, alt, className = "" }: { photo: string | null; icon: string; alt: string; className?: string }) {
  if (photo) return <img src={photo} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  return (
    <div className={`sg-cut relative flex h-full w-full items-center justify-center bg-[var(--char)] ${className}`} aria-hidden>
      <div className="absolute inset-y-0 left-0 w-1.5 bg-[var(--or)]" />
      <SignageIcon name={icon} className="h-14 w-14 text-[var(--or)]" />
    </div>
  );
}

export function CategoryCard({ href, name, blurb, icon, photo }: { href: string; name: string; blurb: string | null; icon: string; photo: string | null }) {
  return (
    <Link href={href} className="sg-card group flex flex-col overflow-hidden rounded-xl bg-[var(--paper)] ring-1 ring-[var(--line)]">
      <div className="aspect-[16/9] overflow-hidden"><Media photo={photo} icon={icon} alt={name} /></div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2.5">
          <SignageIcon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-[var(--or)]" />
          <h3 className="text-[1.0625rem] font-bold leading-snug tracking-tight text-[var(--ink)]">{name}</h3>
        </div>
        {blurb && <p className="mt-1.5 pl-[30px] text-[0.875rem] leading-relaxed text-[var(--muted)]">{blurb}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pl-[30px] pt-3 text-[0.875rem] font-semibold text-[var(--ink)] group-hover:text-[var(--or-deep)]">Explore products <ArrowRight className="h-4 w-4" aria-hidden /></span>
      </div>
    </Link>
  );
}

const money = (c: number) => `$${(c / 100).toLocaleString("en-AU", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export function ProductCard({ href, name, blurb, icon, photo, from, unit, mode }: { href: string; name: string; blurb: string | null; icon: string; photo: string | null; from: number | null; unit: string; mode: string }) {
  return (
    <Link href={href} className="sg-card group flex flex-col overflow-hidden rounded-xl bg-[var(--paper)] ring-1 ring-[var(--line)]">
      <div className="aspect-[4/3] overflow-hidden"><Media photo={photo} icon={icon} alt={name} /></div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[1.0625rem] font-bold leading-snug tracking-tight text-[var(--ink)]">{name}</h3>
        {blurb && <p className="mt-1 text-[0.875rem] leading-relaxed text-[var(--muted)]">{blurb}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="text-[0.8125rem] text-[var(--muted)]">{from != null ? <>From <span className="text-[1.0625rem] font-bold text-[var(--ink)]">{money(from)}</span> {unit}</> : mode === "manual" ? "Quoted for your job" : "Live quote"}</p>
          <span className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-[var(--or-deep)]">{mode === "manual" ? "Request a quote" : "Price it"} <ArrowRight className="h-4 w-4" aria-hidden /></span>
        </div>
      </div>
    </Link>
  );
}

/** The quote process — a real sequence, so the steps are numbered. */
export function Process() {
  const steps = [
    { I: ShoppingCart, t: "Choose", d: "Pick a product or service." },
    { I: SlidersHorizontal, t: "Customise", d: "Size, material and finishing." },
    { I: CloudUpload, t: "Upload", d: "Add your artwork or 3D model." },
    { I: Calculator, t: "Quote", d: "See the price as you go." },
    { I: Check, t: "Submit", d: "Send it to our team to make." },
  ];
  return (
    <ol className="grid gap-4 sm:grid-cols-5">
      {steps.map((s, i) => (
        <li key={s.t} className="flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--or)] text-white"><s.I className="h-5 w-5" aria-hidden /></span>
          <div><p className="text-[0.9375rem] font-bold text-[var(--ink)]">{i + 1}. {s.t}</p><p className="text-[0.8125rem] text-[var(--muted)]">{s.d}</p></div>
        </li>
      ))}
    </ol>
  );
}

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[0.8125rem] text-white/70">
      <ol className="flex flex-wrap items-center gap-1.5">{items.map((c, i) => <li key={i} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden>/</span>}{c.href ? <Link href={c.href} className="hover:text-white">{c.label}</Link> : <span className="text-white">{c.label}</span>}</li>)}</ol>
    </nav>
  );
}
