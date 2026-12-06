"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/context";
import { defaultRotate, isOwnScreensUrl, ROTATIONS, type Rotation } from "@/lib/screens/core";

const NAME_MAX = 60;
const NOTES_MAX = 400;

function trimOrNull(v: FormDataEntryValue | null): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length ? s : null;
}

/** Create a new screen for this org. Returns the new screen id so the caller can jump to it. */
export async function createScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't manage screens.");

  const name = (trimOrNull(fd.get("name")) ?? "Untitled screen").slice(0, NAME_MAX);
  const raw = trimOrNull(fd.get("orientation")) ?? "landscape";
  const orientation = raw === "portrait" ? "portrait" : "landscape";
  const notes = trimOrNull(fd.get("notes"))?.slice(0, NOTES_MAX) ?? null;
  const rotate = defaultRotate(orientation);

  const { data: existingCount } = await supabase
    .from("screens")
    .select("id", { count: "exact", head: true })
    .eq("organisation_id", org.id);

  const position = (existingCount as unknown as number) ?? 0;

  const { data: row, error } = await supabase
    .from("screens")
    .insert({ organisation_id: org.id, name, orientation, notes, position, rotate })
    .select("id")
    .single();

  if (error) throw new Error(`Couldn't create screen: ${error.message}`);
  revalidatePath("/screens");
  redirect(`/screens/${(row as { id: string }).id}`);
}

/** Update basic fields on an existing screen. */
export async function updateScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't manage screens.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing screen id.");

  const patch: Record<string, string | number | null> = {};
  const name = trimOrNull(fd.get("name"));
  if (name !== null) patch.name = name.slice(0, NAME_MAX);
  const raw = trimOrNull(fd.get("orientation"));
  if (raw === "landscape" || raw === "portrait") patch.orientation = raw;
  const notes = fd.get("notes");
  if (notes !== null) patch.notes = typeof notes === "string" ? (notes.trim().slice(0, NOTES_MAX) || null) : null;
  const rotateRaw = trimOrNull(fd.get("rotate"));
  if (rotateRaw !== null) {
    const n = Number(rotateRaw);
    if (ROTATIONS.includes(n as Rotation)) patch.rotate = n;
  }

  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("screens")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);

  if (error) throw new Error(`Couldn't update screen: ${error.message}`);
  revalidatePath("/screens");
  revalidatePath(`/screens/${id}`);
}

/** Publish a new image URL (already uploaded to Cloudinary by the browser) to a screen. */
export async function publishImage(fd: FormData): Promise<void> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const id = trimOrNull(fd.get("id"));
  const url = trimOrNull(fd.get("image_url"));
  if (!id) throw new Error("Missing screen id.");
  if (!url) throw new Error("Missing image URL.");
  if (!isOwnScreensUrl(url)) {
    throw new Error("That image URL isn't from our own screens storage.");
  }

  const { error } = await supabase
    .from("screens")
    .update({
      current_image_url: url,
      current_uploaded_at: new Date().toISOString(),
      current_uploaded_by: realProfile.id,
    })
    .eq("organisation_id", org.id)
    .eq("id", id);

  if (error) throw new Error(`Couldn't publish image: ${error.message}`);
  revalidatePath("/screens");
  revalidatePath(`/screens/${id}`);
  revalidatePath(`/api/screens/current`);
}

/** Roll a screen back to an earlier image from its history. */
export async function revertToHistory(fd: FormData): Promise<void> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const id = trimOrNull(fd.get("screen_id"));
  const historyId = trimOrNull(fd.get("history_id"));
  if (!id || !historyId) throw new Error("Missing ids.");

  const { data: h, error: hErr } = await supabase
    .from("screen_history")
    .select("image_url, screen_id")
    .eq("organisation_id", org.id)
    .eq("id", historyId)
    .maybeSingle();
  if (hErr) throw new Error(hErr.message);
  if (!h || (h as { screen_id: string }).screen_id !== id) {
    throw new Error("That history row doesn't belong to this screen.");
  }

  const { error } = await supabase
    .from("screens")
    .update({
      current_image_url: (h as { image_url: string }).image_url,
      current_uploaded_at: new Date().toISOString(),
      current_uploaded_by: realProfile.id,
    })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${id}`);
}

/** Clear the current image on a screen (shows the "no image yet" placeholder). */
export async function clearScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing screen id.");

  const { error } = await supabase
    .from("screens")
    .update({ current_image_url: null, current_uploaded_at: null, current_uploaded_by: null })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens");
  revalidatePath(`/screens/${id}`);
}

/** Issue a new token (invalidates the old public URL — use if the old link leaked). */
export async function rotateToken(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") throw new Error("Only owners/managers can rotate tokens.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing screen id.");

  // Generate a 16-char random base64url-ish token using Web Crypto (available in Next.js runtime).
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const { error } = await supabase
    .from("screens")
    .update({ token })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens");
  revalidatePath(`/screens/${id}`);
}

/** Delete a screen and all its history. The Chromium box will just show "no image" until re-pointed. */
export async function deleteScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer" || role === "staff") throw new Error("Only owners/managers can delete screens.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing screen id.");

  const { error } = await supabase
    .from("screens")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens");
  redirect("/screens");
}
