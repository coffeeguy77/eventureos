import Link from "next/link";
import { ChevronRight, Monitor, Smartphone } from "lucide-react";

type Card = {
  id: string;
  name: string;
  orientation: "landscape" | "portrait";
  imageUrl: string | null;
  updatedLabel: string;
  viewerUrl: string;
  notes: string | null;
};

/**
 * Grid of screen cards. Mobile stacks; tablet 2-up; ultrawide desktop 3-up to use the extra width
 * Shaun's 49" monitor has to offer.
 */
export function ScreensGrid({ cards }: { cards: Card[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {cards.map((c) => (
        <li key={c.id}>
          <Link
            href={`/screens/${c.id}`}
            className="group block overflow-hidden rounded-xl border border-line bg-surface transition hover:border-ink-muted"
          >
            <div
              className="relative bg-ink/90"
              style={{ aspectRatio: c.orientation === "portrait" ? "9 / 16" : "16 / 9" }}
            >
              {c.imageUrl ? (
                <img
                  src={c.imageUrl}
                  alt=""
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-faint">
                  <div className="text-center">
                    {c.orientation === "portrait" ? (
                      <Smartphone className="mx-auto h-8 w-8 opacity-60" />
                    ) : (
                      <Monitor className="mx-auto h-8 w-8 opacity-60" />
                    )}
                    <div className="mt-2 text-[0.75rem] font-mono">no image yet</div>
                  </div>
                </div>
              )}
              <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[0.6875rem] font-medium uppercase tracking-wider text-white backdrop-blur-sm">
                {c.orientation}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 p-3.5 sm:p-4">
              <div className="min-w-0">
                <div className="truncate text-[0.9375rem] font-semibold text-ink">{c.name}</div>
                <div className="mt-0.5 text-[0.75rem] text-ink-muted">
                  Updated {c.updatedLabel}
                </div>
                {c.notes && (
                  <div className="mt-1 line-clamp-1 text-[0.75rem] text-ink-faint">{c.notes}</div>
                )}
              </div>
              <ChevronRight className="mt-0.5 h-5 w-5 flex-none text-ink-faint transition group-hover:text-ink" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
