"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";

function trimOrNull(v: FormDataEntryValue | null): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length ? s : null;
}

/** Called by the participant from their own public link. Marks the row as RSVP'd. */
export async function confirmRsvp(fd: FormData): Promise<void> {
  const token = trimOrNull(fd.get("token"));
  if (!token) return;
  const supabase = createServiceClient();
  await supabase
    .from("secret_santa_participants")
    .update({ rsvp_at: new Date().toISOString() })
    .eq("token", token)
    .is("removed_at", null);
  revalidatePath(`/santa-rsvp/${token}`);
}

/** Updates the participant's own wishlist. Idempotent — overwrites with whatever they typed. */
export async function updateWishlist(fd: FormData): Promise<void> {
  const token = trimOrNull(fd.get("token"));
  if (!token) return;
  const raw = fd.get("wishlist");
  const wishlist = typeof raw === "string" ? raw.trim().slice(0, 1600) : "";
  const supabase = createServiceClient();
  await supabase
    .from("secret_santa_participants")
    .update({
      wishlist: wishlist.length ? wishlist : null,
      wishlist_updated_at: new Date().toISOString(),
      // Opening the link + saving the wishlist implies RSVP, so set that too if it isn't already.
      rsvp_at: new Date().toISOString(),
    })
    .eq("token", token)
    .is("removed_at", null);
  revalidatePath(`/santa-rsvp/${token}`);
}
