import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getEvent, listParticipants } from "@/lib/santa/core";
import { PageHeader } from "@/components/ui/page-header";
import { SantaEventPanel } from "@/components/santa/santa-event-panel";
import {
  addParticipant,
  deleteSantaEvent,
  drawNames,
  removeParticipant,
  sendInvites,
  undoDraw,
  updateSantaEvent,
} from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secret Santa event" };

export default async function SantaEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") redirect("/dashboard");
  const { id } = await params;

  const event = await getEvent(supabase, org.id, id);
  if (!event) notFound();
  const participants = await listParticipants(supabase, event.id);

  return (
    <>
      <div className="mb-3">
        <Link
          href="/santa"
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          All Secret Santa events
        </Link>
      </div>
      <PageHeader eyebrow="Office fun" title={event.name} subtitle={event.drawn_at ? "Names drawn — participants have their assignments." : "Add everyone, let them share ideas, then draw names."} />

      <SantaEventPanel
        event={{
          id: event.id,
          name: event.name,
          budgetCents: event.budget_cents,
          currency: event.currency,
          exchangeDate: event.exchange_date,
          rsvpDeadline: event.rsvp_deadline,
          message: event.message,
          venue: event.venue ?? null,
          drawnAt: event.drawn_at,
        }}
        participants={participants.map((p) => ({
          id: p.id,
          name: p.name,
          email: p.email,
          token: p.token,
          wishlist: p.wishlist,
          assignedToId: p.assigned_to_id,
          invitedAt: p.invited_at,
          rsvpAt: p.rsvp_at,
          wishlistUpdatedAt: p.wishlist_updated_at,
        }))}
        actions={{
          updateSantaEvent,
          deleteSantaEvent,
          addParticipant,
          removeParticipant,
          sendInvites,
          drawNames,
          undoDraw,
        }}
      />
    </>
  );
}
