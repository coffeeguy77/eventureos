"use client";

import { useState, useTransition } from "react";
import { Megaphone, Zap } from "lucide-react";

type Screen = { id: string; name: string };

/**
 * A quick-fire pulse composer that lives on the screens list page. Staff can send a one-off
 * message (e.g. "Birthday party — lemon tart on the house!") to every screen with one click.
 */
export function FirePulseWidget({
  screens,
  fireScreenPulse,
}: {
  screens: Screen[];
  fireScreenPulse: (fd: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function onSubmit(fd: FormData) {
    await fireScreenPulse(fd);
    setSent(true);
    setTimeout(() => setSent(false), 2400);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-canvas"
      >
        <Zap className="h-4 w-4" />
        Fire a flash on every screen
      </button>
    );
  }

  return (
    <form
      action={(fd) => startTransition(() => void onSubmit(fd))}
      className="rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Megaphone className="h-3.5 w-3.5" />
        Fire a flash
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Message (big line)</span>
          <input
            name="message"
            required
            maxLength={160}
            placeholder="Happy Hour — $4 lattes!"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Detail (optional sub-line)</span>
          <input
            name="detail"
            maxLength={240}
            placeholder="For the next 15 minutes"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr]">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Kind</span>
          <select
            name="kind"
            defaultValue="announcement"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          >
            <option value="announcement">Announcement (blue)</option>
            <option value="order">Order (green)</option>
            <option value="roast">Roast (amber)</option>
            <option value="custom">Custom (theme accent)</option>
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Show for (seconds)</span>
          <input
            name="ttl_ms"
            type="number"
            min={2}
            max={30}
            defaultValue={8}
            onChange={(e) => {
              // Hidden field conversion: the server expects ms, this input takes seconds.
              e.target.value = e.target.value;
            }}
            className="w-28 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-3">
        <div className="mb-1 text-[0.75rem] font-medium text-ink-muted">Which screens? (leave none ticked = every screen)</div>
        <div className="flex flex-wrap gap-2">
          {screens.map((s) => (
            <label key={s.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.8125rem] text-ink">
              <input type="checkbox" name="screen_ids" value={s.id} className="h-3.5 w-3.5 accent-ink" />
              {s.name}
            </label>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          onClick={(e) => {
            // Convert the seconds input to ms right before submission.
            const form = (e.currentTarget as HTMLButtonElement).form;
            if (!form) return;
            const t = form.querySelector('input[name="ttl_ms"]') as HTMLInputElement | null;
            if (t) {
              const sec = Number(t.value);
              if (!Number.isNaN(sec)) t.value = String(Math.round(sec * 1000));
            }
          }}
          className="rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Firing…" : "Fire flash"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[0.75rem] font-medium text-ink-muted hover:text-ink"
        >
          Cancel
        </button>
        {sent && <span className="text-[0.75rem] font-medium text-green-600">Sent — screens will show it within 7s.</span>}
      </div>
    </form>
  );
}
