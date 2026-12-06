"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/context";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import {
  assignSingleCycle,
  inviteEmail,
  participantUrl,
  revealEmail,
  type SantaEvent,
  type SantaParticipant,
} from "@/lib/santa/core";

function trimOrNull(v: FormDataEntryValue | null): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length ? s : null;
}

function parseBudgetCents(raw: FormDataEntryValue | null): number {
  if (typeof raw !== "string") return 5000;
  const n = Number(raw.replace(/^\$/, "").trim());
  if (!Number.isFinite(n) || n < 0 || n > 100000) return 5000;
  return Math.round(n * 100);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Event CRUD
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function createSantaEvent(fd: FormData): Promise<void> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    throw new Error("Only managers can create Secret Santa events.");
  }

  const name = (trimOrNull(fd.get("name")) ?? "Secret Santa").slice(0, 120);
  const budget_cents = parseBudgetCents(fd.get("budget"));
  const exchange_date = trimOrNull(fd.get("exchange_date"));
  const rsvp_deadline = trimOrNull(fd.get("rsvp_deadline"));
  const message = trimOrNull(fd.get("message"))?.slice(0, 2000) ?? null;
  const venue = trimOrNull(fd.get("venue"))?.slice(0, 160) ?? null;

  const { data: row, error } = await supabase
    .from("secret_santa_events")
    .insert({
      organisation_id: org.id,
      name,
      budget_cents,
      exchange_date: exchange_date || null,
      rsvp_deadline: rsvp_deadline ? new Date(rsvp_deadline).toISOString() : null,
      message,
      venue,
      created_by: realProfile.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Couldn't create event: ${error.message}`);
  revalidatePath("/santa");
  redirect(`/santa/${(row as { id: string }).id}`);
}

export async function updateSantaEvent(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    throw new Error("Only managers can edit Secret Santa events.");
  }

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing event id.");

  const patch: Record<string, string | number | null> = {};
  if (fd.has("name")) {
    const n = trimOrNull(fd.get("name"));
    patch.name = (n ?? "Secret Santa").slice(0, 120);
  }
  if (fd.has("budget")) patch.budget_cents = parseBudgetCents(fd.get("budget"));
  if (fd.has("exchange_date")) {
    const d = trimOrNull(fd.get("exchange_date"));
    patch.exchange_date = d ?? null;
  }
  if (fd.has("rsvp_deadline")) {
    const d = trimOrNull(fd.get("rsvp_deadline"));
    patch.rsvp_deadline = d ? new Date(d).toISOString() : null;
  }
  if (fd.has("message")) {
    const m = trimOrNull(fd.get("message"));
    patch.message = m ? m.slice(0, 2000) : null;
  }
  if (fd.has("venue")) {
    const v = trimOrNull(fd.get("venue"));
    patch.venue = v ? v.slice(0, 160) : null;
  }

  const { error } = await supabase
    .from("secret_santa_events")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/santa/${id}`);
}

export async function deleteSantaEvent(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role !== "owner" && role !== "admin" && role !== "manager") {
    throw new Error("Only owners/admins/managers can delete events.");
  }
  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing event id.");
  const { error } = await supabase
    .from("secret_santa_events")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/santa");
  redirect("/santa");
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Participants
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function addParticipant(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    throw new Error("Only managers can add participants.");
  }

  const eventId = trimOrNull(fd.get("event_id"));
  const name = trimOrNull(fd.get("name"));
  const email = trimOrNull(fd.get("email"));
  if (!eventId) throw new Error("Missing event id.");
  if (!name) throw new Error("Name is required.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid email is required for every participant.");
  }

  const { error } = await supabase
    .from("secret_santa_participants")
    .insert({
      event_id: eventId,
      organisation_id: org.id,
      name: name.slice(0, 120),
      email: email.toLowerCase().slice(0, 254),
    });
  if (error) {
    if (/duplicate|unique/i.test(error.message)) {
      throw new Error("That email is already on this event's list.");
    }
    throw new Error(error.message);
  }
  revalidatePath(`/santa/${eventId}`);
}

/** Everyone on the team (active, with an email) who isn't on the list yet. */
export async function addAllStaff(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") throw new Error("Only managers can add participants.");
  const eventId = trimOrNull(fd.get("event_id"));
  if (!eventId) throw new Error("Missing event id.");
  const { data: ev } = await supabase.from("secret_santa_events").select("id, drawn_at").eq("organisation_id", org.id).eq("id", eventId).maybeSingle();
  if (!ev) throw new Error("Event not found.");
  if (ev.drawn_at) throw new Error("Names have been drawn — undo the draw to add people.");
  const { data: crew } = await supabase.from("crew_members").select("name, email").eq("organisation_id", org.id).eq("active", true).not("email", "is", null).order("name");
  const { data: have } = await supabase.from("secret_santa_participants").select("email, removed_at").eq("event_id", eventId);
  const on = new Set(((have ?? []) as { email: string }[]).map((p) => p.email.toLowerCase()));
  const rows = ((crew ?? []) as { name: string; email: string }[])
    .filter((c) => c.name?.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email ?? "") && !on.has(c.email.toLowerCase()))
    .filter((c, i, a) => a.findIndex((x) => x.email.toLowerCase() === c.email.toLowerCase()) === i)
    .map((c) => ({ event_id: eventId, organisation_id: org.id, name: c.name.trim().slice(0, 120), email: c.email.toLowerCase().slice(0, 254) }));
  if (rows.length) {
    const { error } = await supabase.from("secret_santa_participants").insert(rows);
    if (error) throw new Error(error.message);
  }
  revalidatePath(`/santa/${eventId}`);
}

export async function removeParticipant(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    throw new Error("Only managers can remove participants.");
  }

  const id = trimOrNull(fd.get("id"));
  const eventId = trimOrNull(fd.get("event_id"));
  if (!id || !eventId) throw new Error("Missing ids.");

  // Soft-remove so already-drawn pairings aren't broken.
  const { error } = await supabase
    .from("secret_santa_participants")
    .update({ removed_at: new Date().toISOString() })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/santa/${eventId}`);
}

export type SendInviteResult = { sent: number; failed: number; skipped: number; error?: string };

/**
 * Email the invite to every active participant on this event who hasn't yet been invited (or who
 * has been — include a `resend_all` flag to force it). Returns a summary for the UI to display.
 */
export async function sendInvites(fd: FormData): Promise<SendInviteResult> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    return { sent: 0, failed: 0, skipped: 0, error: "Only managers can send invites." };
  }

  if (!emailConfigured()) {
    return { sent: 0, failed: 0, skipped: 0, error: "Email isn't set up on this account — add RESEND_API_KEY in Settings → Integrations." };
  }

  const eventId = trimOrNull(fd.get("event_id"));
  if (!eventId) return { sent: 0, failed: 0, skipped: 0, error: "Missing event id." };
  const resendAll = fd.get("resend_all") === "1" || fd.get("resend_all") === "true";

  const { data: evtRow } = await supabase
    .from("secret_santa_events")
    .select("*")
    .eq("organisation_id", org.id)
    .eq("id", eventId)
    .maybeSingle();
  if (!evtRow) return { sent: 0, failed: 0, skipped: 0, error: "Event not found." };
  const event = evtRow as SantaEvent;

  const { data: rows } = await supabase
    .from("secret_santa_participants")
    .select("*")
    .eq("event_id", eventId)
    .is("removed_at", null);
  const participants = (rows ?? []) as SantaParticipant[];
  const fromName = realProfile.full_name || "EventureOS";

  let sent = 0, failed = 0, skipped = 0;
  const now = new Date().toISOString();

  await Promise.all(
    participants.map(async (p) => {
      if (!resendAll && p.invited_at) {
        skipped += 1;
        return;
      }
      try {
        const { subject, html, text } = inviteEmail({
          event,
          participant: p,
          rsvpUrl: participantUrl(p.token),
          fromName,
        });
        await sendEmail({ to: p.email, subject, html, text, orgId: org.id });
        await supabase
          .from("secret_santa_participants")
          .update({ invited_at: now })
          .eq("id", p.id)
          .eq("organisation_id", org.id);
        sent += 1;
      } catch {
        failed += 1;
      }
    }),
  );

  revalidatePath(`/santa/${eventId}`);
  return { sent, failed, skipped };
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// The draw
// ────────────────────────────────────────────────────────────────────────────────────────────────

export type DrawResult = { ok: true; count: number; emailed: number } | { ok: false; error: string };

export async function drawNames(fd: FormData): Promise<DrawResult> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer" || role === "staff") {
    return { ok: false, error: "Only managers can run the draw." };
  }

  const eventId = trimOrNull(fd.get("event_id"));
  if (!eventId) return { ok: false, error: "Missing event id." };

  const { data: evtRow } = await supabase
    .from("secret_santa_events")
    .select("*")
    .eq("organisation_id", org.id)
    .eq("id", eventId)
    .maybeSingle();
  if (!evtRow) return { ok: false, error: "Event not found." };
  const event = evtRow as SantaEvent;

  const { data: rows } = await supabase
    .from("secret_santa_participants")
    .select("*")
    .eq("event_id", eventId)
    .is("removed_at", null);
  const participants = (rows ?? []) as SantaParticipant[];
  if (participants.length < 2) return { ok: false, error: "Need at least 2 participants to draw." };

  let pairs: Array<[string, string]>;
  try {
    pairs = assignSingleCycle(participants);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't run the draw." };
  }

  // Write all assignments — do in parallel for speed; on any failure we abort and ask the user to retry.
  const writeResults = await Promise.all(
    pairs.map(([giverId, recipientId]) =>
      supabase
        .from("secret_santa_participants")
        .update({ assigned_to_id: recipientId })
        .eq("id", giverId)
        .eq("organisation_id", org.id),
    ),
  );
  const writeFailed = writeResults.find((r) => r.error);
  if (writeFailed?.error) return { ok: false, error: writeFailed.error.message };

  const { error: evtErr } = await supabase
    .from("secret_santa_events")
    .update({ drawn_at: new Date().toISOString() })
    .eq("organisation_id", org.id)
    .eq("id", eventId);
  if (evtErr) return { ok: false, error: evtErr.message };

  // Reveal emails — best-effort; the page tells the admin the count of successes.
  let emailed = 0;
  if (emailConfigured()) {
    const byId = new Map(participants.map((p) => [p.id, p]));
    const fromName = realProfile.full_name || "EventureOS";
    await Promise.all(
      pairs.map(async ([giverId, recipientId]) => {
        const giver = byId.get(giverId);
        const recipient = byId.get(recipientId);
        if (!giver || !recipient) return;
        try {
          const { subject, html, text } = revealEmail({
            event,
            participant: giver,
            recipient,
            rsvpUrl: participantUrl(giver.token),
            fromName,
          });
          await sendEmail({ to: giver.email, subject, html, text, orgId: org.id });
          emailed += 1;
        } catch {
          /* leave the admin UI to flag per-row failures */
        }
      }),
    );
  }

  revalidatePath(`/santa/${eventId}`);
  return { ok: true, count: pairs.length, emailed };
}

export async function undoDraw(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role !== "owner" && role !== "admin" && role !== "manager") {
    throw new Error("Only owners/admins/managers can undo a draw.");
  }
  const eventId = trimOrNull(fd.get("event_id"));
  if (!eventId) throw new Error("Missing event id.");

  await supabase
    .from("secret_santa_participants")
    .update({ assigned_to_id: null })
    .eq("event_id", eventId)
    .eq("organisation_id", org.id);
  await supabase
    .from("secret_santa_events")
    .update({ drawn_at: null })
    .eq("id", eventId)
    .eq("organisation_id", org.id);
  revalidatePath(`/santa/${eventId}`);
}
