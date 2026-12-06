import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { formatBudget, loadByToken } from "@/lib/santa/core";
import { SantaParticipantView } from "@/components/santa/santa-participant-view";
import { confirmRsvp, updateWishlist } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secret Santa", robots: "noindex, nofollow" };

/**
 * Public page used by invited participants. Auth is the unguessable token in the URL — same pattern
 * as the Screens viewer. Service-role client bypasses RLS to load the rows.
 */
export default async function SantaParticipantPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = createServiceClient();
  const loaded = await loadByToken(supabase, token);
  if (!loaded) notFound();
  const { participant, event, recipient } = loaded;

  return (
    <SantaParticipantView
      event={{
        name: event.name,
        budgetLabel: formatBudget(event.budget_cents, event.currency),
        exchangeDate: event.exchange_date,
        rsvpDeadline: event.rsvp_deadline,
        message: event.message,
        drawn: !!event.drawn_at,
      }}
      me={{
        name: participant.name,
        token: participant.token,
        rsvpAt: participant.rsvp_at,
        wishlist: participant.wishlist,
      }}
      recipient={
        recipient
          ? {
              name: recipient.name,
              wishlist: recipient.wishlist,
            }
          : null
      }
      actions={{ confirmRsvp, updateWishlist }}
    />
  );
}
