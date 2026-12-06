"use client";
import { addAllStaff } from "@/app/(app)/santa/actions";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Dices,
  Edit3,
  Gift,
  Mail,
  Plus,
  RotateCcw,
  Send,
  Trash2,
} from "lucide-react";
import type { DrawResult, SendInviteResult } from "@/app/(app)/santa/actions";
import { participantUrl } from "@/lib/santa/core";

type EventShape = {
  id: string;
  name: string;
  budgetCents: number;
  currency: string;
  exchangeDate: string | null;
  rsvpDeadline: string | null;
  message: string | null;
  venue: string | null;
  drawnAt: string | null;
};

type Participant = {
  id: string;
  name: string;
  email: string;
  token: string;
  wishlist: string | null;
  assignedToId: string | null;
  invitedAt: string | null;
  rsvpAt: string | null;
  wishlistUpdatedAt: string | null;
};

type Actions = {
  updateSantaEvent: (fd: FormData) => Promise<void>;
  deleteSantaEvent: (fd: FormData) => Promise<void>;
  addParticipant: (fd: FormData) => Promise<void>;
  removeParticipant: (fd: FormData) => Promise<void>;
  sendInvites: (fd: FormData) => Promise<SendInviteResult>;
  drawNames: (fd: FormData) => Promise<DrawResult>;
  undoDraw: (fd: FormData) => Promise<void>;
};

export function SantaEventPanel({
  event,
  participants,
  actions,
}: {
  event: EventShape;
  participants: Participant[];
  actions: Actions;
}) {
  const drawn = !!event.drawnAt;
  const byId = new Map(participants.map((p) => [p.id, p]));

  return (
    <div className="grid gap-5">
      <EventSettings event={event} drawn={drawn} updateSantaEvent={actions.updateSantaEvent} />

      <InvitesAndDraw
        event={event}
        drawn={drawn}
        participants={participants}
        sendInvites={actions.sendInvites}
        drawNames={actions.drawNames}
        undoDraw={actions.undoDraw}
      />

      <AddParticipantForm eventId={event.id} drawn={drawn} addParticipant={actions.addParticipant} />

      <ParticipantsList
        eventId={event.id}
        participants={participants}
        byId={byId}
        drawn={drawn}
        removeParticipant={actions.removeParticipant}
      />

      <DangerZone eventId={event.id} deleteSantaEvent={actions.deleteSantaEvent} />
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Event settings
// ────────────────────────────────────────────────────────────────────────────────────────────────
function EventSettings({
  event,
  drawn,
  updateSantaEvent,
}: {
  event: EventShape;
  drawn: boolean;
  updateSantaEvent: (fd: FormData) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const localExchange = event.exchangeDate ?? "";
  const localDeadline = event.rsvpDeadline
    ? new Date(event.rsvpDeadline).toISOString().slice(0, 16)
    : "";
  const budgetDollars = (event.budgetCents / 100).toString();

  if (!editing) {
    return (
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Event</div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-ink-muted hover:text-ink"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[0.875rem]">
          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[0.75rem] font-semibold text-amber-700 dark:text-amber-400">
            Budget ${budgetDollars}
          </span>
          {event.exchangeDate && (
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <CalendarDays className="h-3.5 w-3.5" />
              Gift exchange {formatDate(event.exchangeDate)}
            </span>
          )}
          {event.venue && <span className="text-ink-muted">at {event.venue}</span>}
          {event.rsvpDeadline && (
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Clock className="h-3.5 w-3.5" />
              Ideas by {formatDateTime(event.rsvpDeadline)}
            </span>
          )}
        </div>
        {event.message && (
          <p className="mt-3 whitespace-pre-wrap rounded-lg border border-line bg-canvas p-3 text-[0.8125rem] text-ink-muted">
            {event.message}
          </p>
        )}
        {drawn && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-1 text-[0.75rem] font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Draw complete · everyone has their person
          </div>
        )}
      </div>
    );
  }

  return (
    <form
      action={async (fd) => {
        await updateSantaEvent(fd);
        setEditing(false);
      }}
      className="rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <input type="hidden" name="id" value={event.id} />
      <div className="mb-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Edit event</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
          <input
            name="name"
            defaultValue={event.name}
            maxLength={120}
            required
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
              defaultValue={budgetDollars}
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
            />
          </div>
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Exchange date</span>
          <input
            name="exchange_date"
            type="date"
            defaultValue={localExchange}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.75rem] font-medium text-ink-muted">Where the party is</span>
          <input
            name="venue"
            defaultValue={event.venue ?? ""}
            maxLength={160}
            placeholder="e.g. Brindabella Hills Winery"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.75rem] font-medium text-ink-muted">Share ideas by (deadline)</span>
          <input
            name="rsvp_deadline"
            type="datetime-local"
            defaultValue={localDeadline}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.75rem] font-medium text-ink-muted">“How it works” note — {"{budget}"}, {"{date}"} and {"{venue}"} fill themselves in</span>
          <textarea
            name="message"
            rows={9}
            maxLength={2000}
            defaultValue={event.message ?? ""}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="submit"
          className="rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-[0.75rem] text-ink-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Invites + Draw bar
// ────────────────────────────────────────────────────────────────────────────────────────────────
function InvitesAndDraw({
  event,
  drawn,
  participants,
  sendInvites,
  drawNames,
  undoDraw,
}: {
  event: EventShape;
  drawn: boolean;
  participants: Participant[];
  sendInvites: (fd: FormData) => Promise<SendInviteResult>;
  drawNames: (fd: FormData) => Promise<DrawResult>;
  undoDraw: (fd: FormData) => Promise<void>;
}) {
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [drawStatus, setDrawStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const uninvited = participants.filter((p) => !p.invitedAt).length;
  const ready = participants.length >= 2;

  async function onSendInvites(resendAll: boolean) {
    setInviteStatus(null);
    const fd = new FormData();
    fd.set("event_id", event.id);
    if (resendAll) fd.set("resend_all", "1");
    const r = await sendInvites(fd);
    if (r.error) setInviteStatus(`Error: ${r.error}`);
    else setInviteStatus(`Sent ${r.sent} · failed ${r.failed} · skipped already-sent ${r.skipped}`);
  }

  async function onDraw() {
    setDrawStatus(null);
    if (!confirm("Draw names now? Everyone gets an email with their assignment + wishlist.")) return;
    const fd = new FormData();
    fd.set("event_id", event.id);
    const r = await drawNames(fd);
    if (r.ok) setDrawStatus(`Done — assigned ${r.count} people, emailed ${r.emailed}.`);
    else setDrawStatus(`Error: ${r.error}`);
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Send className="h-3.5 w-3.5" />
        Invites &amp; draw
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!drawn && (
          <>
            <button
              type="button"
              disabled={isPending || uninvited === 0}
              onClick={() => startTransition(() => void onSendInvites(false))}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
              title={uninvited === 0 ? "Everyone already invited" : "Send to anyone not yet invited"}
            >
              <Mail className="h-4 w-4" />
              Send invites ({uninvited} pending)
            </button>
            <button
              type="button"
              disabled={isPending || participants.length === 0}
              onClick={() => startTransition(() => void onSendInvites(true))}
              className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-ink-muted hover:text-ink disabled:opacity-40"
            >
              Resend to all
            </button>
          </>
        )}

        {drawn ? (
          <form
            action={undoDraw}
            onSubmit={(e) => {
              if (!confirm("Undo the draw? Assignments will be wiped. Participants will NOT be emailed about the reset.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="event_id" value={event.id} />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-4 w-4" />
              Undo draw
            </button>
          </form>
        ) : (
          <button
            type="button"
            disabled={!ready || isPending}
            onClick={() => startTransition(() => void onDraw())}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-[0.9375rem] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            title={!ready ? "Need at least 2 participants" : "Draw now"}
          >
            <Dices className="h-4 w-4" />
            Draw names now
          </button>
        )}
      </div>

      {inviteStatus && <p className="mt-3 text-[0.8125rem] text-ink-muted">{inviteStatus}</p>}
      {drawStatus && <p className="mt-3 text-[0.8125rem] text-ink-muted">{drawStatus}</p>}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Add participant
// ────────────────────────────────────────────────────────────────────────────────────────────────
function AddParticipantForm({
  eventId,
  drawn,
  addParticipant,
}: {
  eventId: string;
  drawn: boolean;
  addParticipant: (fd: FormData) => Promise<void>;
}) {
  if (drawn) return null;
  return (
    <form action={addParticipant} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-2 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Plus className="h-3.5 w-3.5" />
        Add participant
      </div>
      <input type="hidden" name="event_id" value={eventId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
        <input
          name="name"
          required
          maxLength={120}
          placeholder="Name"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          placeholder="Email"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-lg bg-ink px-4 py-2.5 text-[0.9375rem] font-semibold text-canvas hover:opacity-90"
        >
          Add
        </button>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-ink-muted">
        Or add the whole team at once:
        <button type="submit" formAction={addAllStaff} formNoValidate className="font-semibold text-ink underline underline-offset-2 hover:opacity-80">
          Add all staff
        </button>
        <span className="text-ink-faint">(everyone active with an email who isn&apos;t on the list yet)</span>
      </p>
    </form>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Participants list
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ParticipantsList({
  eventId,
  participants,
  byId,
  drawn,
  removeParticipant,
}: {
  eventId: string;
  participants: Participant[];
  byId: Map<string, Participant>;
  drawn: boolean;
  removeParticipant: (fd: FormData) => Promise<void>;
}) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(token: string) {
    const url = participantUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(token);
      setTimeout(() => setCopied(null), 1400);
    } catch {
      /* user can still manually copy from the visible link */
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Gift className="h-3.5 w-3.5" />
        Participants · {participants.length}
      </div>
      {participants.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line/60 px-3 py-6 text-center text-[0.8125rem] text-ink-faint">
          No one added yet.
        </div>
      ) : (
        <ul className="grid gap-2">
          {participants.map((p) => {
            const recipient = p.assignedToId ? byId.get(p.assignedToId) : null;
            return (
              <li key={p.id} className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[0.9375rem] font-semibold text-ink">{p.name}</span>
                      {p.invitedAt && (
                        <span className="rounded-sm bg-brand-500/15 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                          Invited
                        </span>
                      )}
                      {p.rsvpAt && (
                        <span className="rounded-sm bg-emerald-500/15 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          RSVP’d
                        </span>
                      )}
                      {p.wishlist && p.wishlist.trim().length > 0 && (
                        <span className="rounded-sm bg-amber-500/15 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          Ideas shared
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[0.75rem] text-ink-faint">{p.email}</div>
                    {drawn && recipient && (
                      <div className="mt-1 text-[0.75rem] text-ink-muted">
                        Giving to <span className="font-semibold text-ink">{recipient.name}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => copy(p.token)}
                      title="Copy this person's Santa link"
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
                    >
                      {copied === p.token ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    {!drawn && (
                      <form
                        action={removeParticipant}
                        onSubmit={(e) => {
                          if (!confirm(`Remove ${p.name}?`)) e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="event_id" value={eventId} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-surface p-1.5 text-red-500/90 hover:bg-red-500/10"
                          title="Remove from the event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
                {p.wishlist && p.wishlist.trim().length > 0 && (
                  <div className="mt-2 whitespace-pre-wrap rounded-md border border-line bg-surface p-2 text-[0.8125rem] italic text-ink-muted">
                    {p.wishlist}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Danger zone
// ────────────────────────────────────────────────────────────────────────────────────────────────
function DangerZone({
  eventId,
  deleteSantaEvent,
}: {
  eventId: string;
  deleteSantaEvent: (fd: FormData) => Promise<void>;
}) {
  return (
    <form
      action={deleteSantaEvent}
      onSubmit={(e) => {
        if (!confirm("Delete this Secret Santa event? All participants and assignments go with it.")) e.preventDefault();
      }}
      className="rounded-xl border border-red-500/30 bg-surface p-4 sm:p-5"
    >
      <input type="hidden" name="id" value={eventId} />
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-red-500/90">Danger zone</div>
      <p className="text-[0.8125rem] text-ink-muted">Delete the whole event, participants and all.</p>
      <button
        type="submit"
        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-transparent px-3 py-2 text-[0.8125rem] font-semibold text-red-500 hover:bg-red-500/10"
      >
        <Trash2 className="h-4 w-4" />
        Delete event
      </button>
    </form>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Format helpers
// ────────────────────────────────────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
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
