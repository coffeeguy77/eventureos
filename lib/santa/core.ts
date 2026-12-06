/**
 * Secret Santa core — types, loaders, and the draw algorithm.
 *
 * The draw uses the "random single-cycle" method: shuffle participants into one cycle and then
 * participant[i] gives to participant[(i+1) mod n]. This is always a valid derangement (no self-
 * assignment) and runs in O(n) with one shuffle — no retry loops, no biased outcomes.
 *
 * Security: each participant has an unguessable 32-char hex token. Admin never sees any other
 * participant's token; the public link is the token itself in the URL.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface SantaEvent {
  id: string;
  organisation_id: string;
  name: string;
  budget_cents: number;
  currency: string;
  exchange_date: string | null;
  rsvp_deadline: string | null;
  message: string | null;
  venue?: string | null;
  drawn_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SantaParticipant {
  id: string;
  event_id: string;
  organisation_id: string;
  name: string;
  email: string;
  token: string;
  wishlist: string | null;
  assigned_to_id: string | null;
  invited_at: string | null;
  rsvp_at: string | null;
  wishlist_updated_at: string | null;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Format helpers
// ────────────────────────────────────────────────────────────────────────────────────────────────

export function formatBudget(cents: number, currency = "AUD"): string {
  const dollars = Math.round(cents) / 100;
  const code = currency.toUpperCase();
  const symbol = code === "AUD" || code === "USD" || code === "NZD" || code === "CAD" ? "$" : "";
  return `${symbol}${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}

/** Public URL a participant uses to see their assignment / edit their wishlist. */
export function participantUrl(token: string, origin?: string): string {
  const base = (origin ?? process.env.APP_URL ?? "https://www.eventureos.com.au").replace(/\/+$/, "");
  return `${base}/santa-rsvp/${token}`;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Loaders
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function listEvents(supabase: SupabaseClient, orgId: string): Promise<SantaEvent[]> {
  const { data } = await supabase
    .from("secret_santa_events")
    .select("*")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as SantaEvent[];
}

export async function getEvent(
  supabase: SupabaseClient,
  orgId: string,
  id: string,
): Promise<SantaEvent | null> {
  const { data } = await supabase
    .from("secret_santa_events")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("id", id)
    .maybeSingle();
  return (data as SantaEvent) ?? null;
}

export async function listParticipants(
  supabase: SupabaseClient,
  eventId: string,
): Promise<SantaParticipant[]> {
  const { data } = await supabase
    .from("secret_santa_participants")
    .select("*")
    .eq("event_id", eventId)
    .is("removed_at", null)
    .order("created_at", { ascending: true });
  return (data ?? []) as SantaParticipant[];
}

/** For the public page — resolves the token to a participant + their event + their recipient (if drawn). */
export async function loadByToken(
  supabase: SupabaseClient,
  token: string,
): Promise<{
  participant: SantaParticipant;
  event: SantaEvent;
  recipient: SantaParticipant | null;
} | null> {
  if (!token || !/^[A-Za-z0-9_-]{6,64}$/.test(token)) return null;
  const { data: p } = await supabase
    .from("secret_santa_participants")
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (!p) return null;
  const participant = p as SantaParticipant;
  if (participant.removed_at) return null;

  const { data: e } = await supabase
    .from("secret_santa_events")
    .select("*")
    .eq("id", participant.event_id)
    .maybeSingle();
  if (!e) return null;
  const event = e as SantaEvent;

  let recipient: SantaParticipant | null = null;
  if (participant.assigned_to_id) {
    const { data: r } = await supabase
      .from("secret_santa_participants")
      .select("*")
      .eq("id", participant.assigned_to_id)
      .maybeSingle();
    recipient = (r as SantaParticipant) ?? null;
  }
  return { participant, event, recipient };
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Draw algorithm
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Cryptographically-random shuffle in place. Uses Web Crypto so the draw isn't predictable. */
function cryptoShuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const rand = new Uint32Array(1);
    crypto.getRandomValues(rand);
    const j = rand[0] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Assign giver -> recipient as a single cycle. Returns [giverId, recipientId] pairs covering all
 * participants with no self-assignment. Throws if fewer than 2 participants.
 */
export function assignSingleCycle<T extends { id: string }>(participants: T[]): Array<[string, string]> {
  if (participants.length < 2) {
    throw new Error("Need at least 2 participants to draw names.");
  }
  const shuffled = cryptoShuffle([...participants]);
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < shuffled.length; i += 1) {
    const giver = shuffled[i];
    const recipient = shuffled[(i + 1) % shuffled.length];
    pairs.push([giver.id, recipient.id]);
  }
  return pairs;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Email bodies — plain-ish HTML + plain text. Kept small so this file stays easy to scan.
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** The "How it works" note new events start with (from Bean Culture's 2024 invite). {budget}, {date} and {venue}
 *  are filled in from the event when the invite is sent. */
export const DEFAULT_SANTA_MESSAGE = `🎅 Secret Santa Time! 🎄

We're excited to bring some festive fun to this year's Christmas party at {venue}! Here's how it works:

How it works: Each person will be assigned a colleague to buy a gift for, but shh — it's a secret! Try to keep your identity hidden until the gift exchange.
Gift budget: Anything from $0 up to {budget} (even make your own gift if you like!)
Bring your gift: Don't forget to bring your wrapped gift with the recipient's name on it to the party on {date}.
Keep it a surprise: Remember, it's all about the mystery of Secret Santa! Please keep your gift a surprise until the big reveal.`;

/** {budget}, {date} and {venue} in the event's message → the event's details ("the party" / "the day" if not set). */
export function fillSantaMessage(message: string, event: Pick<SantaEvent, "budget_cents" | "currency" | "exchange_date" | "venue">): string {
  return message
    .replace(/\{budget\}/gi, formatBudget(event.budget_cents, event.currency))
    .replace(/\{date\}/gi, event.exchange_date ? formatDateAU(event.exchange_date) : "the day")
    .replace(/\{venue\}/gi, event.venue?.trim() || "the venue");
}

export function inviteEmail({
  event,
  participant,
  rsvpUrl,
  fromName,
}: {
  event: SantaEvent;
  participant: SantaParticipant;
  rsvpUrl: string;
  fromName: string;
}): { subject: string; html: string; text: string } {
  const first = participant.name.split(" ")[0];
  const budget = formatBudget(event.budget_cents, event.currency);
  const when = event.exchange_date ? formatDateAU(event.exchange_date) : null;
  const where = event.venue?.trim() || null;
  // "The Secret Santa party is planned 15 December 2026 and will take place at Brindabella Hills Winery."
  const party = when || where
    ? `The Secret Santa party is ${when ? `planned for ${when}` : "coming up"}${where ? ` and will take place at ${where}` : ""}. Be sure to bring your gift!`
    : "";
  const deadline = event.rsvp_deadline ? `Please add your gift ideas by ${formatDateTimeAU(event.rsvp_deadline)}.` : "";
  const note = event.message ? fillSantaMessage(event.message, event) : "";

  const subject = `🎅 ${fromName} has added you to ${event.name}`;
  const html = `
<p>Hi ${escapeHtml(first)},</p>
<p>${escapeHtml(fromName)} created a Secret Santa event and has listed you as a participant.</p>
<p>Join the Secret Santa fun and find out who your gift buddy is by clicking the button below.</p>
<p>You can spend up to <strong>${escapeHtml(budget)}</strong> on your gift.</p>
${party ? `<p>${escapeHtml(party)}</p>` : ""}
${deadline ? `<p>${escapeHtml(deadline)}</p>` : ""}
<p>
  <a href="${rsvpUrl}" style="display:inline-block;padding:12px 20px;background:#b8322a;color:#ffffff;font-weight:600;text-decoration:none;border-radius:8px">
    Join Secret Santa
  </a>
</p>
${note ? `<div style="margin:20px 0;padding:14px 16px;border-left:3px solid #b8322a;background:#faf6f1;color:#2a211b;white-space:pre-wrap">${escapeHtml(note)}</div>` : ""}
<p style="color:#6b6157;font-size:13px">This link is just for you — it's where you add your gift ideas and, once names are drawn, see who you're buying for. Please don't share it.</p>
`.trim();
  const text = `Hi ${first},

${fromName} created a Secret Santa event and has listed you as a participant.

Join the Secret Santa fun and find out who your gift buddy is: ${rsvpUrl}

You can spend up to ${budget} on your gift.
${party ? `${party}\n` : ""}${deadline ? `${deadline}\n` : ""}${note ? `\n${note}\n` : ""}
This link is just for you — it's where you add your gift ideas and, once names are drawn, see who you're buying for. Please don't share it.`;
  return { subject, html, text };
}

export function revealEmail({
  event,
  participant,
  recipient,
  rsvpUrl,
  fromName,
}: {
  event: SantaEvent;
  participant: SantaParticipant;
  recipient: SantaParticipant;
  rsvpUrl: string;
  fromName: string;
}): { subject: string; html: string; text: string } {
  const budget = formatBudget(event.budget_cents, event.currency);
  const exchangeDate = event.exchange_date ? formatDateAU(event.exchange_date) : null;
  const wishlistBlock = recipient.wishlist
    ? `<p><strong>${escapeHtml(recipient.name.split(" ")[0])}'s gift ideas &amp; interests:</strong></p>
<blockquote style="border-left:3px solid #d4a574;padding-left:12px;margin:0;white-space:pre-wrap">${escapeHtml(recipient.wishlist)}</blockquote>`
    : `<p>${escapeHtml(recipient.name.split(" ")[0])} hasn't added any gift ideas yet — check back on your Santa page, they might add some.</p>`;
  const wishlistText = recipient.wishlist
    ? `${recipient.name.split(" ")[0]}'s gift ideas & interests:\n${recipient.wishlist}\n`
    : `${recipient.name.split(" ")[0]} hasn't added any gift ideas yet — check your Santa page, they might add some.\n`;

  const subject = `🎁 Your Secret Santa: ${event.name}`;
  const html = `
<p>Hi ${escapeHtml(participant.name.split(" ")[0])},</p>
<p>The names have been drawn! You are the Secret Santa for:</p>
<p style="font-size:1.4em;font-weight:600;color:#8b4a2a">${escapeHtml(recipient.name)}</p>
${wishlistBlock}
<p>Budget: <strong>${escapeHtml(budget)}</strong>${exchangeDate ? ` &middot; exchange on <strong>${escapeHtml(exchangeDate)}</strong>` : ""}</p>
<p>
  <a href="${rsvpUrl}" style="display:inline-block;padding:10px 18px;background:#d4a574;color:#1a1410;font-weight:600;text-decoration:none;border-radius:6px">
    Open my Secret Santa page
  </a>
</p>
<p>Your page keeps the latest version of ${escapeHtml(recipient.name.split(" ")[0])}'s wishlist as they update it. Keep this email + link private — don't spoil the surprise!</p>
<p>— ${escapeHtml(fromName)}</p>
`.trim();
  const text = `Hi ${participant.name.split(" ")[0]},

The names have been drawn! You are the Secret Santa for: ${recipient.name}

${wishlistText}
Budget: ${budget}${exchangeDate ? ` · exchange on ${exchangeDate}` : ""}

Open your Secret Santa page: ${rsvpUrl}
(Your page keeps the latest version of their wishlist as they update it.)

Keep this email + link private — don't spoil the surprise!

— ${fromName}`;
  return { subject, html, text };
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Small helpers
// ────────────────────────────────────────────────────────────────────────────────────────────────

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateAU(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDateTimeAU(iso: string): string {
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
