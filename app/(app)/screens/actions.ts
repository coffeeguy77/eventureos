"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/context";
import {
  defaultRotate,
  isOwnScreensUrl,
  QR_POSITIONS,
  ROTATIONS,
  type QrPosition,
  type Rotation,
  type ScreenMode,
} from "@/lib/screens/core";
import { parsePrice } from "@/lib/screens/menu";

const NAME_MAX = 60;
const NOTES_MAX = 400;
const HEADING_MAX = 120;
const FOOTER_MAX = 200;
const LABEL_MAX = 60;

function trimOrNull(v: FormDataEntryValue | null): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length ? s : null;
}

function boolFrom(v: FormDataEntryValue | null): boolean {
  if (typeof v !== "string") return false;
  return v === "on" || v === "true" || v === "1";
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Screen lifecycle
// ────────────────────────────────────────────────────────────────────────────────────────────────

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

/** Update basic fields on an existing screen (name, orientation, notes, rotation, mode, overlays, QR). */
export async function updateScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't manage screens.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing screen id.");

  const patch: Record<string, string | number | boolean | null> = {};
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
  const modeRaw = trimOrNull(fd.get("mode"));
  if (modeRaw === "image" || modeRaw === "menu") patch.mode = modeRaw as ScreenMode;

  // Clock + QR — only applied if the matching field is present in the form (so partial updates don't
  // blank out things the caller didn't touch).
  if (fd.has("show_clock")) patch.show_clock = boolFrom(fd.get("show_clock"));
  const tz = trimOrNull(fd.get("clock_timezone"));
  if (tz !== null) patch.clock_timezone = tz.slice(0, 64);

  if (fd.has("qr_url")) {
    const url = trimOrNull(fd.get("qr_url"));
    patch.qr_url = url ? url.slice(0, 2048) : null;
  }
  if (fd.has("qr_label")) {
    const lbl = trimOrNull(fd.get("qr_label"));
    patch.qr_label = lbl ? lbl.slice(0, LABEL_MAX) : null;
  }
  const qrPos = trimOrNull(fd.get("qr_position"));
  if (qrPos !== null && QR_POSITIONS.includes(qrPos as QrPosition)) patch.qr_position = qrPos;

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

/** Publish a new image URL (already uploaded to storage by the browser) to a screen. */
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

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");

  const { error } = await supabase
    .from("screens")
    .update({ token })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens");
  revalidatePath(`/screens/${id}`);
}

/** Delete a screen and all its history/menu/playlist (cascade). */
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

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Playlist (image mode, multi-image rotator)
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Add a slide to the screen's playlist. The image must already be uploaded to the screens bucket. */
export async function addPlaylistSlide(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const url = trimOrNull(fd.get("image_url"));
  const durRaw = trimOrNull(fd.get("duration_ms")) ?? "10000";
  if (!screenId || !url) throw new Error("Missing fields.");
  if (!isOwnScreensUrl(url)) throw new Error("That image URL isn't from our own storage.");
  const duration = Math.max(2000, Math.min(300000, Number(durRaw) || 10000));

  const { data: existing } = await supabase
    .from("screen_playlist")
    .select("id", { count: "exact", head: true })
    .eq("screen_id", screenId);
  const position = (existing as unknown as number) ?? 0;

  const { error } = await supabase.from("screen_playlist").insert({
    screen_id: screenId,
    organisation_id: org.id,
    image_url: url,
    duration_ms: duration,
    position,
  });
  if (error) throw new Error(`Couldn't add slide: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
}

/** Update a slide's duration. */
export async function updatePlaylistSlide(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  const durRaw = trimOrNull(fd.get("duration_ms"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const patch: Record<string, number> = {};
  if (durRaw !== null) {
    patch.duration_ms = Math.max(2000, Math.min(300000, Number(durRaw) || 10000));
  }
  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("screen_playlist")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(`Couldn't update slide: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
}

/** Remove a slide. */
export async function removePlaylistSlide(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const { error } = await supabase
    .from("screen_playlist")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
}

/** Reorder slides (positions sent as position_<id>=<n>). */
export async function reorderPlaylist(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");

  const updates: { id: string; position: number }[] = [];
  for (const [key, val] of fd.entries()) {
    if (!key.startsWith("position_") || typeof val !== "string") continue;
    const id = key.slice("position_".length);
    const pos = Number(val);
    if (Number.isFinite(pos)) updates.push({ id, position: Math.max(0, Math.floor(pos)) });
  }
  // Fire them in parallel — small set, fast.
  await Promise.all(
    updates.map((u) =>
      supabase
        .from("screen_playlist")
        .update({ position: u.position })
        .eq("organisation_id", org.id)
        .eq("id", u.id),
    ),
  );
  revalidatePath(`/screens/${screenId}`);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu CRUD
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Ensure the screen has a screen_menus row and return its id. Creates one lazily on first access. */
async function ensureMenu(
  supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"],
  orgId: string,
  screenId: string,
): Promise<string> {
  const { data: existing } = await supabase
    .from("screen_menus")
    .select("id")
    .eq("organisation_id", orgId)
    .eq("screen_id", screenId)
    .maybeSingle();
  if (existing) return (existing as { id: string }).id;

  const { data: row, error } = await supabase
    .from("screen_menus")
    .insert({
      screen_id: screenId,
      organisation_id: orgId,
      heading: null,
      footer_note: null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Couldn't create menu: ${error.message}`);
  return (row as { id: string }).id;
}

/** Update the menu's heading/footer/size options. */
export async function updateMenu(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const menuId = await ensureMenu(supabase, org.id, screenId);

  const patch: Record<string, string | boolean | string[] | null> = {};
  if (fd.has("heading")) {
    const h = trimOrNull(fd.get("heading"));
    patch.heading = h ? h.slice(0, HEADING_MAX) : null;
  }
  if (fd.has("footer_note")) {
    const f = trimOrNull(fd.get("footer_note"));
    patch.footer_note = f ? f.slice(0, FOOTER_MAX) : null;
  }
  if (fd.has("show_sizes")) patch.show_sizes = boolFrom(fd.get("show_sizes"));
  const s = trimOrNull(fd.get("size_label_s"));
  const r = trimOrNull(fd.get("size_label_r"));
  const l = trimOrNull(fd.get("size_label_l"));
  if (s !== null || r !== null || l !== null) {
    patch.size_labels = [(s ?? "S").slice(0, 8), (r ?? "R").slice(0, 8), (l ?? "L").slice(0, 8)];
  }

  if (Object.keys(patch).length === 0) return;
  const { error } = await supabase
    .from("screen_menus")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", menuId);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

/** Add a new section at the end of the given column. */
export async function addMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const title = (trimOrNull(fd.get("title")) ?? "New section").slice(0, 80);
  const colRaw = trimOrNull(fd.get("column_index")) ?? "0";
  const columnIndex = colRaw === "1" ? 1 : 0;
  if (!screenId) throw new Error("Missing screen id.");

  const menuId = await ensureMenu(supabase, org.id, screenId);

  const { data: existing } = await supabase
    .from("menu_sections")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId)
    .eq("column_index", columnIndex);
  const position = (existing as unknown as number) ?? 0;

  const { error } = await supabase.from("menu_sections").insert({
    menu_id: menuId,
    organisation_id: org.id,
    title,
    position,
    column_index: columnIndex,
  });
  if (error) throw new Error(`Couldn't add section: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

/** Update a section's title / subtitle / column. */
export async function updateMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const patch: Record<string, string | number | null> = {};
  const title = trimOrNull(fd.get("title"));
  if (title !== null) patch.title = title.slice(0, 80);
  if (fd.has("subtitle")) {
    const sub = trimOrNull(fd.get("subtitle"));
    patch.subtitle = sub ? sub.slice(0, 160) : null;
  }
  const colRaw = trimOrNull(fd.get("column_index"));
  if (colRaw === "0" || colRaw === "1") patch.column_index = Number(colRaw);
  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("menu_sections")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

/** Move a section up or down (relative position swap within its column). */
export async function moveMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  const dir = trimOrNull(fd.get("direction"));
  if (!id || !screenId || (dir !== "up" && dir !== "down")) throw new Error("Missing fields.");

  // Load this section + siblings in the same column + menu.
  const { data: self } = await supabase
    .from("menu_sections")
    .select("id, menu_id, column_index, position")
    .eq("id", id)
    .eq("organisation_id", org.id)
    .maybeSingle();
  if (!self) return;
  const me = self as { id: string; menu_id: string; column_index: 0 | 1; position: number };

  const { data: siblings } = await supabase
    .from("menu_sections")
    .select("id, position")
    .eq("menu_id", me.menu_id)
    .eq("column_index", me.column_index)
    .order("position", { ascending: true });
  const list = (siblings ?? []) as Array<{ id: string; position: number }>;
  const i = list.findIndex((s) => s.id === me.id);
  if (i < 0) return;
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return;

  const a = list[i];
  const b = list[j];
  await Promise.all([
    supabase.from("menu_sections").update({ position: b.position }).eq("id", a.id).eq("organisation_id", org.id),
    supabase.from("menu_sections").update({ position: a.position }).eq("id", b.id).eq("organisation_id", org.id),
  ]);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function deleteMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const { error } = await supabase
    .from("menu_sections")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function addMenuItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const sectionId = trimOrNull(fd.get("section_id"));
  const name = (trimOrNull(fd.get("name")) ?? "New item").slice(0, 120);
  if (!screenId || !sectionId) throw new Error("Missing fields.");

  const { data: existing } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("section_id", sectionId);
  const position = (existing as unknown as number) ?? 0;

  const { error } = await supabase.from("menu_items").insert({
    section_id: sectionId,
    organisation_id: org.id,
    name,
    position,
  });
  if (error) throw new Error(`Couldn't add item: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function updateMenuItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const patch: Record<string, string | number | boolean | null> = {};
  const name = trimOrNull(fd.get("name"));
  if (name !== null) patch.name = name.slice(0, 120);
  if (fd.has("subtitle")) {
    const sub = trimOrNull(fd.get("subtitle"));
    patch.subtitle = sub ? sub.slice(0, 160) : null;
  }
  if (fd.has("price_small")) patch.price_small = parsePrice(fd.get("price_small"));
  if (fd.has("price_regular")) patch.price_regular = parsePrice(fd.get("price_regular"));
  if (fd.has("price_large")) patch.price_large = parsePrice(fd.get("price_large"));
  if (fd.has("flat_price")) patch.flat_price = parsePrice(fd.get("flat_price"));
  if (fd.has("is_featured")) patch.is_featured = boolFrom(fd.get("is_featured"));
  if (fd.has("is_sold_out")) patch.is_sold_out = boolFrom(fd.get("is_sold_out"));

  if (Object.keys(patch).length === 0) return;
  const { error } = await supabase
    .from("menu_items")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function moveMenuItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  const dir = trimOrNull(fd.get("direction"));
  if (!id || !screenId || (dir !== "up" && dir !== "down")) throw new Error("Missing fields.");

  const { data: self } = await supabase
    .from("menu_items")
    .select("id, section_id, position")
    .eq("id", id)
    .eq("organisation_id", org.id)
    .maybeSingle();
  if (!self) return;
  const me = self as { id: string; section_id: string; position: number };

  const { data: siblings } = await supabase
    .from("menu_items")
    .select("id, position")
    .eq("section_id", me.section_id)
    .order("position", { ascending: true });
  const list = (siblings ?? []) as Array<{ id: string; position: number }>;
  const i = list.findIndex((s) => s.id === me.id);
  if (i < 0) return;
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return;

  const a = list[i];
  const b = list[j];
  await Promise.all([
    supabase.from("menu_items").update({ position: b.position }).eq("id", a.id).eq("organisation_id", org.id),
    supabase.from("menu_items").update({ position: a.position }).eq("id", b.id).eq("organisation_id", org.id),
  ]);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function deleteMenuItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}
