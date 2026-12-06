"use client";

import { useState, useTransition } from "react";
import { CalendarDays, CheckCircle2, Clock, Gift, Save, Sparkles } from "lucide-react";

type EventShape = {
  name: string;
  budgetLabel: string;
  exchangeDate: string | null;
  rsvpDeadline: string | null;
  message: string | null;
  drawn: boolean;
};

type Me = {
  name: string;
  token: string;
  rsvpAt: string | null;
  wishlist: string | null;
};

type Recipient = {
  name: string;
  wishlist: string | null;
};

type Actions = {
  confirmRsvp: (fd: FormData) => Promise<void>;
  updateWishlist: (fd: FormData) => Promise<void>;
};

/**
 * Public participant view. Shows everything the invited person needs — budget, exchange date,
 * their wishlist, the host's note — and (post-draw) who they're buying for + that recipient's
 * current wishlist. Deliberately dark + warm to match the signage viewer vibe.
 */
export function SantaParticipantView({
  event,
  me,
  recipient,
  actions,
}: {
  event: EventShape;
  me: Me;
  recipient: Recipient | null;
  actions: Actions;
}) {
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [wishlistError, setWishlistError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [currentWishlist, setCurrentWishlist] = useState(me.wishlist ?? "");

  async function onSaveWishlist(fd: FormData) {
    setWishlistError(null);
    try {
      await actions.updateWishlist(fd);
      setSavedAt(new Date().toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", hour12: true }));
      setTimeout(() => setSavedAt(null), 2400);
    } catch (e) {
      setWishlistError(e instanceof Error ? e.message : "Couldn't save.");
    }
  }

  return (
    <div
      className="min-h-screen text-ink"
      style={{
        background: "linear-gradient(140deg, #1a1410 0%, #2a1f17 55%, #0f0b08 100%)",
      }}
    >
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <div className="text-center">
          <Gift className="mx-auto h-10 w-10 text-amber-300" />
          <h1 className="mt-3 text-[2rem] font-semibold leading-tight text-amber-200 sm:text-[2.6rem]" style={{ fontFamily: '"Fraunces", "Playfair Display", Georgia, serif' }}>
            {event.name}
          </h1>
          <p className="mt-2 text-[0.9375rem] text-amber-100/70">
            Hi {firstName(me.name)}, welcome to your Secret Santa page.
          </p>
        </div>

        {/* Event summary */}
        <div className="mt-8 grid gap-3 rounded-2xl border border-amber-300/20 bg-black/35 p-5 text-amber-50 backdrop-blur-sm sm:p-6">
          <div className="flex flex-wrap gap-4 text-[0.9375rem]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-300" />
              Budget: <strong>{event.budgetLabel}</strong>
            </span>
            {event.exchangeDate && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-amber-300" />
                Exchange: <strong>{formatDate(event.exchangeDate)}</strong>
              </span>
            )}
            {event.rsvpDeadline && !event.drawn && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-300" />
                Ideas by <strong>{formatDateTime(event.rsvpDeadline)}</strong>
              </span>
            )}
          </div>
          {event.message && (
            <p className="whitespace-pre-wrap text-[0.875rem] italic text-amber-100/80">
              {event.message}
            </p>
          )}
          {me.rsvpAt && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[0.75rem] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              You’re in — see you there!
            </div>
          )}
        </div>

        {/* Post-draw: your person */}
        {event.drawn && recipient && (
          <div className="mt-6 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-5 text-amber-100 sm:p-6">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-amber-300">
              You’re the Secret Santa for
            </div>
            <div className="mt-1 text-[1.75rem] font-semibold text-amber-200" style={{ fontFamily: '"Fraunces", "Playfair Display", Georgia, serif' }}>
              {recipient.name}
            </div>
            {recipient.wishlist ? (
              <>
                <div className="mt-4 text-[0.75rem] font-semibold uppercase tracking-wider text-amber-300/80">
                  Their gift ideas &amp; interests
                </div>
                <p className="mt-1 whitespace-pre-wrap rounded-lg border border-amber-300/20 bg-black/35 p-3 text-[0.9375rem] leading-relaxed">
                  {recipient.wishlist}
                </p>
              </>
            ) : (
              <p className="mt-3 text-[0.875rem] italic text-amber-100/70">
                {firstName(recipient.name)} hasn’t shared any ideas yet. Check back — this page updates automatically when they do.
              </p>
            )}
          </div>
        )}

        {/* Your wishlist form */}
        <form
          action={(fd) => startTransition(() => void onSaveWishlist(fd))}
          className="mt-6 rounded-2xl border border-amber-300/20 bg-black/35 p-5 sm:p-6"
        >
          <input type="hidden" name="token" value={me.token} />
          <div className="flex items-center justify-between">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-amber-300">
              Your gift ideas &amp; interests
            </div>
            {savedAt && (
              <span className="text-[0.75rem] font-medium text-emerald-300">Saved at {savedAt}</span>
            )}
          </div>
          <p className="mt-1 text-[0.8125rem] text-amber-100/70">
            Anything that would help your Secret Santa pick a great gift — hobbies, favourite drinks,
            colours, sizes, things to avoid, dietary needs. Keep it light; the budget’s{" "}
            <strong>{event.budgetLabel}</strong>.
          </p>
          <textarea
            name="wishlist"
            value={currentWishlist}
            onChange={(e) => setCurrentWishlist(e.target.value)}
            rows={6}
            maxLength={1600}
            placeholder="e.g. I’m into whisky and anything to do with cycling. Allergic to nuts. Love bold colours. Please no candles!"
            className="mt-3 w-full resize-y rounded-lg border border-amber-300/20 bg-black/40 px-3 py-2.5 text-[0.9375rem] leading-relaxed text-amber-50 placeholder:text-amber-100/40 focus:border-amber-300/50 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-4 py-2 text-[0.9375rem] font-semibold text-stone-900 hover:bg-amber-200 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              Save my ideas
            </button>
            {!me.rsvpAt && (
              <form action={actions.confirmRsvp}>
                <input type="hidden" name="token" value={me.token} />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300/40 bg-transparent px-3 py-2 text-[0.875rem] font-medium text-amber-200 hover:bg-amber-300/10"
                >
                  I’m in (without ideas yet)
                </button>
              </form>
            )}
          </div>
          {wishlistError && <p className="mt-2 text-[0.8125rem] text-red-300">{wishlistError}</p>}
        </form>

        <p className="mt-10 text-center text-[0.75rem] text-amber-100/40">
          This page is just for you. Don’t share the link — it’s how we keep the surprise.
        </p>
      </div>
    </div>
  );
}

function firstName(n: string): string {
  const s = (n ?? "").trim().split(/\s+/)[0] ?? "";
  return s || "there";
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-AU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
