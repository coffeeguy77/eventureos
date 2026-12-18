import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { publicOrg } from "@/lib/bookings/server";
import { siteMeta } from "@/lib/site/meta";
import { agencyMode } from "@/lib/site/agency/server";
import { PROJECTS } from "@/lib/site/agency/projects";
import { AgencyFrame } from "@/components/site/agency/frame";
import { PageHero } from "@/components/site/agency/landing";
import { BTN, WRAP } from "@/components/site/agency/ui";
import { ProjectArt } from "@/components/site/projects/art";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ org: string }> };

async function load(p: P) {
  const { org: slug } = await p.params;
  if (!(await agencyMode(slug))) return null;
  return publicOrg(slug);
}

export async function generateMetadata(p: P): Promise<Metadata> {
  const org = await load(p);
  if (!org) return {};
  return siteMeta(org, `/site/${org.slug}/projects`, {
    title: { absolute: `Projects | ${org.name}` },
    description: "Live tools and apps we've built. Try them in your browser.",
  });
}

/** Web Culture → Projects: live work to try, not screenshots. */
export default async function ProjectsPage(p: P) {
  const org = await load(p);
  if (!org) notFound();
  const base = `/site/${org.slug}`;
  return (
    <AgencyFrame org={org}>
      <PageHero org={org} label="Projects" title="Things we've built. Try them." lede="Working tools and apps from our studio, live on this site. Open one, put in your own numbers and see what it does." />
      <section className="ag-light py-16 sm:py-20">
        <div className={`${WRAP} grid gap-6 md:grid-cols-2`}>
          {PROJECTS.map((x) => (
            <Link key={x.slug} href={`${base}/projects/${x.slug}`} className="group flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-white text-[var(--ink)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-30px_rgba(15,11,30,.45)]">
              <div className="bg-[var(--ink)] p-6"><ProjectArt slug={x.slug} /></div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">{x.name}</h2>
                  <span className="rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[0.75rem] font-semibold text-[var(--ink)]">{x.status}</span>
                </div>
                <p className="mt-2 text-[1rem] leading-relaxed text-[var(--muted)]">{x.blurb}</p>
                <ul className="mt-4 flex flex-wrap gap-2">{x.tags.map((t) => <li key={t} className="rounded-full border border-[var(--line)] px-3 py-1 text-[0.8125rem] text-[var(--muted)]">{t}</li>)}</ul>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold text-[var(--ac-ink)]">Open {x.name}<ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-1" /></span>
              </div>
            </Link>
          ))}
          <div className="flex flex-col justify-center rounded-[28px] bg-[var(--ink)] p-8 text-white sm:p-10">
            <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">Got a job that needs a tool like this?</h2>
            <p className="mt-3 text-[1rem] leading-relaxed text-white/70">We build calculators, quoting tools and small apps for trades and businesses. They live on your own website and work on a phone.</p>
            <div className="mt-6"><Link href={`${base}/quote?service=ai-and-custom-apps`} className={BTN.lime}>Talk to us about an app</Link></div>
          </div>
        </div>
      </section>
    </AgencyFrame>
  );
}
