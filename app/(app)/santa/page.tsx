import Link from "next/link";
import { redirect } from "next/navigation";
import { Gift, Plus } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { DEFAULT_SANTA_MESSAGE, listEvents, formatBudget } from "@/lib/santa/core";
import { PageHeader } from "@/components/ui/page-header";
import { createSantaEvent } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secret Santa" };

export default async function SantaIndexPage() {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") redirect("/dashboard");

  const events = await listEvents(supabase, org.id);

  return (
    <>
      <PageHeader
        eyebrow="Office fun"
        title="Secret Santa"
        subtitle="Create a gift swap, invite the team, let them share ideas, then draw names with one click."
      />

      {events.length > 0 && (
        <div className="mb-6 grid gap-3">
          {events.map((e) => (
            <Link
              key={e.id}
              href={`/santa/${e.id}`}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 text-ink hover:border-ink-muted sm:p-5"
            >
              <Gift className="h-5 w-5 text-brand-600" />
              <div className="flex-1 min-w-0">
                <div className="text-[0.9375rem] font-semibold">{e.name}</div>
                <div className="text-[0.75rem] text-ink-faint">
                  Budget {formatBudget(e.budget_cents, e.currency)}
                  {e.exchange_date && (
                    <>
                      {" · "}exchange {new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short" }).format(new Date(e.exchange_date))}
                    </>
                  )}
                  {e.drawn_at ? (
                    <span className="ml-2 rounded-sm bg-emerald-500/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Drawn
                    </span>
                  ) : (
                    <span className="ml-2 rounded-sm bg-amber-500/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Awaiting draw
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
          <Plus className="h-3.5 w-3.5" />
          New Secret Santa event
        </div>
        <form action={createSantaEvent} className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
            <input
              name="name"
              required
              maxLength={120}
              defaultValue="Bean Culture Secret Santa"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Budget per gift</span>
            <div className="flex items-center gap-2">
              <span className="text-ink-faint">$</span>
              <input
                name="budget"
                type="number"
                min={0}
                max={1000}
                step={1}
                defaultValue={50}
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
              />
            </div>
          </label>

          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Gift exchange date (optional)</span>
            <input
              name="exchange_date"
              type="date"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.75rem] font-medium text-ink-muted">Where the party is (optional)</span>
            <input
              name="venue"
              maxLength={160}
              placeholder="e.g. Brindabella Hills Winery"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.75rem] font-medium text-ink-muted">Share gift ideas by (optional)</span>
            <input
              name="rsvp_deadline"
              type="datetime-local"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.75rem] font-medium text-ink-muted">“How it works” note in the invite — {"{budget}"}, {"{date}"} and {"{venue}"} fill themselves in</span>
            <textarea
              name="message"
              rows={9}
              maxLength={2000}
              defaultValue={DEFAULT_SANTA_MESSAGE}
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-ink px-4 py-2.5 text-[0.9375rem] font-semibold text-canvas hover:opacity-90"
            >
              Create event
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
