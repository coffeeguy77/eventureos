"use client";

import { Coffee, Calendar, Flame, Megaphone } from "lucide-react";
import type { FeedKind } from "@/lib/screens/feeds";

type FeedCard = {
  kind: FeedKind;
  label: string;
  title: string;
  valueShort: string | null;
  valueLong: string | null;
  startsAt: string | null;
  endsAt: string | null;
};

export function FeedsEditor({
  items,
  upsertFeed,
}: {
  items: FeedCard[];
  upsertFeed: (fd: FormData) => Promise<void>;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {items.map((it) => (
        <FeedCardEditor key={it.kind} item={it} upsertFeed={upsertFeed} />
      ))}
    </div>
  );
}

function iconFor(kind: FeedKind): React.ReactNode {
  switch (kind) {
    case "coffee_of_the_day": return <Coffee className="h-4 w-4" />;
    case "next_event": return <Calendar className="h-4 w-4" />;
    case "roast_log": return <Flame className="h-4 w-4" />;
    case "custom_text": return <Megaphone className="h-4 w-4" />;
  }
}

function helperTextFor(kind: FeedKind): string {
  switch (kind) {
    case "coffee_of_the_day":
      return "Short line = the coffee name (e.g. Ethiopian Gedeb). Long line = the tasting notes.";
    case "next_event":
      return "Short line = the event name. Long line = when + where (e.g. Sat 2pm · The Burley).";
    case "roast_log":
      return "Short line = what's roasting right now (e.g. Colombian Supremo). Long line = optional stage.";
    case "custom_text":
      return "Anything — specials, announcements. Short = headline, long = detail.";
  }
}

function toLocal(s: string | null): string {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

function FeedCardEditor({
  item,
  upsertFeed,
}: {
  item: FeedCard;
  upsertFeed: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={upsertFeed} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="kind" value={item.kind} />
      <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        {iconFor(item.kind)}
        {item.label}
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">{helperTextFor(item.kind)}</p>

      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Banner title</span>
        <input
          name="title"
          defaultValue={item.title}
          maxLength={80}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Short line (headline)</span>
        <input
          name="value_short"
          defaultValue={item.valueShort ?? ""}
          maxLength={160}
          placeholder="e.g. Ethiopian Gedeb"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Long line (sub-text, optional)</span>
        <input
          name="value_long"
          defaultValue={item.valueLong ?? ""}
          maxLength={400}
          placeholder="e.g. Blueberry, jasmine, cold peach"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] italic text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </label>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Starts (optional)</span>
          <input
            name="starts_at"
            type="datetime-local"
            defaultValue={toLocal(item.startsAt)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Ends (optional)</span>
          <input
            name="ends_at"
            type="datetime-local"
            defaultValue={toLocal(item.endsAt)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <button
        type="submit"
        className="mt-4 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90"
      >
        Save
      </button>
    </form>
  );
}
