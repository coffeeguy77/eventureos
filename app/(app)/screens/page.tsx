import Link from "next/link";
import { redirect } from "next/navigation";
import { Key, Library, Zap } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { listScreens, timeAgo, viewerUrl } from "@/lib/screens/core";
import { PageHeader } from "@/components/ui/page-header";
import { ScreensGrid } from "@/components/screens/screens-grid";
import { FirePulseWidget } from "@/components/screens/fire-pulse-widget";
import { createScreen, fireScreenPulse } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Screens" };

/**
 * Screens — list of this business's TVs. Phone-first grid of cards: thumbnail, name, when it was last
 * updated, a button to push a new image. Managers/staff only.
 */
export default async function ScreensPage() {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");

  const screens = await listScreens(supabase, org.id);
  const now = new Date();
  const cards = screens.map((s) => ({
    id: s.id,
    name: s.name,
    orientation: s.orientation,
    imageUrl: s.current_image_url,
    updatedLabel: timeAgo(s.current_uploaded_at, now),
    viewerUrl: viewerUrl(s.token),
    notes: s.notes,
  }));

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Screens"
        subtitle="One card per TV in your venue. Upload an image from your phone; the screen updates within seconds."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Link
          href="/screens/artwork"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-canvas"
        >
          <Library className="h-4 w-4" />
          Artwork library
        </Link>
        <Link
          href="/screens/feeds"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-canvas"
        >
          <Zap className="h-4 w-4" />
          Live feeds
        </Link>
        <Link
          href="/screens/api-keys"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-canvas"
        >
          <Key className="h-4 w-4" />
          API keys
        </Link>
      </div>

      {cards.length > 0 && (
        <div className="mb-5">
          <FirePulseWidget
            screens={cards.map((c) => ({ id: c.id, name: c.name }))}
            fireScreenPulse={fireScreenPulse}
          />
        </div>
      )}

      {cards.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-[1.0625rem] font-semibold text-ink">Add your first screen</h2>
          <p className="mt-1 text-[0.875rem] text-ink-muted">
            Each TV needs one screen entry. Name it something staff will recognise — the real TV it points at.
          </p>
          <form action={createScreen} className="mt-4 grid gap-3 sm:max-w-xl">
            <label className="grid gap-1.5">
              <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
              <input
                name="name"
                required
                maxLength={60}
                placeholder="e.g. Front Counter Menu Board"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[0.75rem] font-medium text-ink-muted">Orientation</span>
              <select
                name="orientation"
                defaultValue="landscape"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
              >
                <option value="landscape">Landscape (horizontal TV)</option>
                <option value="portrait">Portrait (vertical TV)</option>
              </select>
            </label>
            <div>
              <button
                type="submit"
                className="rounded-lg bg-ink px-4 py-2.5 text-[0.9375rem] font-semibold text-canvas hover:opacity-90"
              >
                Add screen
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <ScreensGrid cards={cards} />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <form action={createScreen} className="flex flex-wrap items-center gap-2">
              <input
                name="name"
                required
                maxLength={60}
                placeholder="New screen name"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none sm:w-64"
              />
              <select
                name="orientation"
                defaultValue="landscape"
                className="rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              >
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
              </select>
              <button
                type="submit"
                className="rounded-lg border border-line bg-surface px-4 py-2 text-[0.875rem] font-semibold text-ink hover:bg-canvas"
              >
                Add another
              </button>
            </form>
            <span className="text-[0.75rem] font-mono text-ink-faint">
              Each TV's Chromium kiosk loads /k/&lt;token&gt; — find the URL on a screen's detail page.
            </span>
          </div>
        </>
      )}
    </>
  );
}
