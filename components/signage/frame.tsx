import Link from "next/link";
import type { PublicOrg } from "@/lib/bookings/server";
import type { Catalogue } from "@/lib/signage/catalogue";
import { darkLogo } from "@/components/site/agency/brand";
import { SignageIcon } from "@/lib/signage/icons";
import { BasketButton, SignageMenu } from "./frame-client";

/**
 * The signage showroom's look: charcoal, orange and white, the business's own logo (never a made-up one), and
 * menus built from the catalogue — a category switched off in the admin disappears from the menus too.
 * Public pages always render light; every colour here is set explicitly so nothing ends up white-on-white.
 */
export const SG_CSS = `
.sg{--or:#F26B21;--or-deep:#D4561A;--or-soft:#FDEBDD;--char:#1C1D20;--char2:#2A2C31;--ink:#17181B;--muted:#585B63;--line:#E2E3E7;--mist:#F4F4F5;--paper:#FFFFFF;color:var(--ink);background:var(--paper);-webkit-font-smoothing:antialiased}
.sg ::selection{background:var(--or);color:#fff}
.sg a:focus-visible,.sg button:focus-visible,.sg input:focus-visible,.sg select:focus-visible,.sg textarea:focus-visible,.sg summary:focus-visible{outline:2px solid var(--or);outline-offset:2px}
.sg .sg-display{font-weight:800;letter-spacing:-0.035em;line-height:.98}
.sg .sg-cut{background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 14px)}
.sg .sg-card{transition:box-shadow .2s ease,transform .2s ease}
.sg .sg-card:hover{box-shadow:0 14px 30px -18px rgba(23,24,27,.45);transform:translateY(-2px)}
@media (prefers-reduced-motion:reduce){.sg .sg-card{transition:none}.sg .sg-card:hover{transform:none}}
`;

export function SignageFrame({ org, cat, base, preview, children }: { org: PublicOrg; cat: Catalogue; base: string; preview?: boolean; children: React.ReactNode }) {
  const logo = darkLogo(org);
  const three = cat.categories.find((c) => /3d/i.test(c.slug));
  const custom = cat.categories.find((c) => /custom/i.test(c.slug));
  const menu = cat.categories.map((c) => ({ href: `${base}/${c.slug}`, label: c.name, icon: c.icon }));
  return (
    <div className="sg min-h-screen font-sans">
      <style>{SG_CSS}</style>
      <a href="#main" className="sr-only z-[100] rounded-full bg-[var(--or)] px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      {preview && <div className="bg-[var(--or)] px-4 py-2 text-center text-[0.8125rem] font-semibold text-white">Preview — the signage showroom is switched off, so only your team can see this.</div>}
      <header className="sticky top-0 z-40 bg-[var(--char)] text-white">
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center gap-4 px-4 sm:px-6">
          <Link href={`/site/${org.slug}`} className="flex shrink-0 items-center" aria-label={`${org.name} home`}>
            {logo ? <img src={logo} alt={org.name} className="h-9 w-auto max-w-[200px] object-contain" /> : <span className="text-[1.25rem] font-extrabold tracking-tight text-white">{org.name}</span>}
          </Link>
          <nav aria-label="Signage" className="ml-4 hidden items-center gap-1 text-[0.9375rem] font-medium lg:flex">
            <Link href={base} className="rounded-md px-3 py-2 text-white/85 hover:text-white">Signage home</Link>
            <SignageMenu label="Products" items={menu} />
            {three && <Link href={`${base}/${three.slug}`} className="rounded-md px-3 py-2 text-white/85 hover:text-white">3D printing</Link>}
            {custom && <Link href={`${base}/${custom.slug}`} className="rounded-md px-3 py-2 text-white/85 hover:text-white">Custom projects</Link>}
            <Link href={`${base}#process`} className="rounded-md px-3 py-2 text-white/85 hover:text-white">How it works</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <BasketButton slug={org.slug} href={`${base}/quote`} />
            <div className="lg:hidden"><SignageMenu label="Menu" items={[{ href: base, label: "Signage home", icon: "building" }, ...menu]} mobile /></div>
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="bg-[var(--char)] text-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_2fr]">
          <div>
            {logo ? <img src={logo} alt={org.name} className="h-9 w-auto max-w-[220px] object-contain" /> : <p className="text-[1.25rem] font-extrabold">{org.name}</p>}
            <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-white/70">Signage, printing and 3D manufacturing in Canberra. Choose a product, see a live quote and send your project online.</p>
            <div className="mt-5 space-y-1.5 text-[0.9375rem] text-white/85">
              {org.contact_phone && <p><a className="hover:text-white" href={`tel:${org.contact_phone.replace(/\s+/g, "")}`}>{org.contact_phone}</a></p>}
              {org.contact_email && <p><a className="hover:text-white" href={`mailto:${org.contact_email}`}>{org.contact_email}</a></p>}
              {org.address && <p className="text-white/70">{org.address}</p>}
            </div>
          </div>
          <div>
            <p className="text-[0.8125rem] font-semibold text-white/60">Products</p>
            <ul className="mt-3 grid gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-3">
              {cat.categories.map((c) => <li key={c.id}><Link href={`${base}/${c.slug}`} className="inline-flex items-center gap-2 text-white/80 hover:text-white"><SignageIcon name={c.icon} className="h-4 w-4 text-[var(--or)]" />{c.name}</Link></li>)}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 px-4 py-5 text-[0.8125rem] text-white/55 sm:px-6"><span>© {new Date().getFullYear()} {org.name}</span><Link className="hover:text-white" href={`/site/${org.slug}`}>{org.name} website</Link></div>
        </div>
      </footer>
    </div>
  );
}
