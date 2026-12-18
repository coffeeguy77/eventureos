import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { publicOrg } from "@/lib/bookings/server";
import { createClient } from "@/lib/supabase/server";
import { siteMeta } from "@/lib/site/meta";
import { agencyMode } from "@/lib/site/agency/server";
import { projectBySlug } from "@/lib/site/agency/projects";
import { AgencyFrame } from "@/components/site/agency/frame";
import { PageHero } from "@/components/site/agency/landing";
import { BTN, WRAP } from "@/components/site/agency/ui";
import { MeasureKit } from "@/components/site/projects/measure-kit";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ org: string; project: string }> };

async function load(p: P) {
  const { org: slug, project } = await p.params;
  const x = projectBySlug(project);
  if (!x || !(await agencyMode(slug))) return null;
  const org = await publicOrg(slug);
  return org ? { org, x } : null;
}

export async function generateMetadata(p: P): Promise<Metadata> {
  const l = await load(p);
  if (!l) return {};
  return siteMeta(l.org, `/site/${l.org.slug}/projects/${l.x.slug}`, { title: { absolute: `${l.x.metaTitle} | ${l.org.name}` }, description: l.x.metaDescription });
}

/** One project: what it is, the live tool itself, and what's under the hood. */
export default async function ProjectPage(p: P) {
  const l = await load(p);
  if (!l) notFound();
  const { org, x } = l;
  const base = `/site/${org.slug}`;
  // Who's signed in to the tool (an emailed-code sign-in on this site), so saved jobs load straight away
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  return (
    <AgencyFrame org={org}>
      <PageHero org={org} label="Projects" title={x.title} lede={x.lede}>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a href="#kit" className={BTN.primary}>Open the tools</a>
          <Link href={`${base}/projects`} className={BTN.ghostDark}>All projects</Link>
        </div>
      </PageHero>

      <section className="ag-light py-10 sm:py-14" aria-label={x.name}>
        <div className={WRAP}>
          <div className="mx-auto max-w-[900px]">
            {x.slug === "measure-kit" ? <MeasureKit email={user?.email ?? null} org={org.slug} /> : null}
          </div>
        </div>
      </section>

      <section className="ag-light border-t border-[var(--line)] bg-white py-16 sm:py-20">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16`}>
          <div>
            <h2 className="text-[1.75rem] font-semibold tracking-[-0.02em]">What it does</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {x.features.map((f) => (
                <div key={f.title} className="rounded-[22px] border border-[var(--line)] p-6">
                  <h3 className="text-[1.0625rem] font-semibold">{f.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--muted)]">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[28px] bg-[var(--ink)] p-7 text-white sm:p-8">
            <h2 className="text-[1.25rem] font-semibold">How it&apos;s built</h2>
            <ul className="mt-5 space-y-3">
              {x.built.map((b) => <li key={b} className="flex gap-3 text-[0.9375rem] leading-relaxed text-white/75"><Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-[var(--lime)]" />{b}</li>)}
            </ul>
            <h2 className="mt-8 text-[1.25rem] font-semibold">Want one for your business?</h2>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/70">We build tools like this for trades and businesses, on your own website.</p>
            <Link href={`${base}/quote?service=ai-and-custom-apps`} className={`${BTN.lime} mt-5`}>Talk to us about an app</Link>
          </div>
        </div>
      </section>
    </AgencyFrame>
  );
}
