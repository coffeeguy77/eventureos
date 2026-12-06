import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { FEED_KINDS, feedKindLabel, listActiveFeeds, type FeedKind } from "@/lib/screens/feeds";
import { PageHeader } from "@/components/ui/page-header";
import { FeedsEditor } from "@/components/screens/feeds-editor";
import { upsertFeed } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live feeds" };

export default async function FeedsPage() {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");

  const active = await listActiveFeeds(supabase, org.id);

  const items = FEED_KINDS.map((k) => {
    const row = active.get(k);
    return {
      kind: k as FeedKind,
      label: feedKindLabel(k as FeedKind),
      title: row?.title ?? defaultTitle(k as FeedKind),
      valueShort: row?.value_short ?? null,
      valueLong: row?.value_long ?? null,
      startsAt: row?.starts_at ?? null,
      endsAt: row?.ends_at ?? null,
    };
  });

  return (
    <>
      <div className="mb-3">
        <Link
          href="/screens"
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          All screens
        </Link>
      </div>
      <PageHeader
        eyebrow="Screens"
        title="Live feeds"
        subtitle="The values shown in the screen bottom banner. Set once here, any screen with that feed toggled on picks it up within ~7 seconds."
      />

      <FeedsEditor items={items} upsertFeed={upsertFeed} />
    </>
  );
}

function defaultTitle(kind: FeedKind): string {
  switch (kind) {
    case "coffee_of_the_day": return "Coffee of the day";
    case "next_event": return "Next event";
    case "roast_log": return "Roasting now";
    case "custom_text": return "Note";
  }
}
