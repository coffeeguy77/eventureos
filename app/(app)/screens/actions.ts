"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/context";
import {
  COUNTDOWN_POSITIONS,
  defaultRotate,
  isOwnScreensUrl,
  QR_POSITIONS,
  ROTATIONS,
  type CountdownPosition,
  type QrPosition,
  type Rotation,
  type ScreenMode,
} from "@/lib/screens/core";
import { parsePrice, clockToMinute } from "@/lib/screens/menu";
import { THEME_KEYS, type ThemeKey } from "@/lib/screens/themes";
import { FEED_KINDS, type FeedKind } from "@/lib/screens/feeds";
import { insertPulse, type PulseKind } from "@/lib/screens/pulses";
import { generateApiKey } from "@/lib/screens/api-keys";
import { callClaudeVision, parseJSONObject } from "@/lib/ai/claude";
import { orgAiKey } from "@/lib/ai/key";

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

function numOrNull(v: FormDataEntryValue | null): number | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Screen lifecycle
// ────────────────────────────────────────────────────────────────────────────────────────────────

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
  if (modeRaw === "image" || modeRaw === "menu" || modeRaw === "directory") {
    patch.mode = modeRaw as ScreenMode;
  }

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

  // Weather
  if (fd.has("show_weather")) patch.show_weather = boolFrom(fd.get("show_weather"));
  if (fd.has("weather_lat")) patch.weather_lat = numOrNull(fd.get("weather_lat"));
  if (fd.has("weather_lon")) patch.weather_lon = numOrNull(fd.get("weather_lon"));
  if (fd.has("weather_label")) {
    const w = trimOrNull(fd.get("weather_label"));
    patch.weather_label = w ? w.slice(0, LABEL_MAX) : null;
  }

  // Theme
  const theme = trimOrNull(fd.get("theme"));
  if (theme !== null && THEME_KEYS.includes(theme as ThemeKey)) patch.theme = theme;

  // Countdown
  if (fd.has("countdown_label")) {
    const c = trimOrNull(fd.get("countdown_label"));
    patch.countdown_label = c ? c.slice(0, LABEL_MAX) : null;
  }
  if (fd.has("countdown_target_at")) {
    const raw = trimOrNull(fd.get("countdown_target_at"));
    // Accept datetime-local ("2026-12-07T14:30") or ISO. Null clears.
    if (!raw) {
      patch.countdown_target_at = null;
    } else {
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) patch.countdown_target_at = d.toISOString();
    }
  }
  const cdPos = trimOrNull(fd.get("countdown_position"));
  if (cdPos !== null && COUNTDOWN_POSITIONS.includes(cdPos as CountdownPosition)) {
    patch.countdown_position = cdPos;
  }

  // Bottom band (weather + local news ticker)
  if (fd.has("band_enabled")) patch.band_enabled = boolFrom(fd.get("band_enabled"));
  if (fd.has("band_height_pct")) {
    const n = numOrNull(fd.get("band_height_pct"));
    if (n !== null) patch.band_height_pct = Math.max(4, Math.min(14, Math.round(n)));
  }
  if (fd.has("band_show_weather")) patch.band_show_weather = boolFrom(fd.get("band_show_weather"));
  if (fd.has("band_show_clock")) patch.band_show_clock = boolFrom(fd.get("band_show_clock"));
  if (fd.has("band_news_source")) {
    const s = trimOrNull(fd.get("band_news_source"));
    // Whitelist the presets + 'custom' + null. Everything else gets ignored.
    const allowed = new Set([
      "abc_canberra", "abc_national", "abc_business", "riotact", "bom_act", "custom",
    ]);
    patch.band_news_source = s && allowed.has(s) ? s : null;
  }
  if (fd.has("band_news_logo_url")) {
    const u = trimOrNull(fd.get("band_news_logo_url"));
    if (u && !isOwnScreensUrl(u)) throw new Error("That logo isn't from our own storage.");
    patch.band_news_logo_url = u;
  }
  if (fd.has("band_news_custom_url")) {
    const u = trimOrNull(fd.get("band_news_custom_url"));
    patch.band_news_custom_url = u && /^https?:\/\//i.test(u) ? u.slice(0, 2048) : null;
  }
  if (fd.has("band_safe_bottom_pct")) {
    const n = numOrNull(fd.get("band_safe_bottom_pct"));
    if (n !== null) patch.band_safe_bottom_pct = Math.max(0, Math.min(10, Math.round(n)));
  }
  if (fd.has("band_ticker_pace")) {
    const n = numOrNull(fd.get("band_ticker_pace"));
    if (n !== null) patch.band_ticker_pace = Math.max(1, Math.min(10, Math.round(n)));
  }
  if (fd.has("band_ticker_speed_s")) {
    const n = numOrNull(fd.get("band_ticker_speed_s"));
    if (n !== null) patch.band_ticker_speed_s = Math.max(20, Math.min(120, Math.round(n)));
  }

  // Directory config
  if (fd.has("directory_entries_per_page")) {
    const n = numOrNull(fd.get("directory_entries_per_page"));
    if (n !== null) patch.directory_entries_per_page = Math.max(1, Math.min(12, Math.round(n)));
  }
  if (fd.has("directory_page_duration_ms")) {
    const n = numOrNull(fd.get("directory_page_duration_ms"));
    if (n !== null) patch.directory_page_duration_ms = Math.max(3000, Math.min(120000, Math.round(n)));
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
// Playlist
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function addPlaylistSlide(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const url = trimOrNull(fd.get("image_url"));
  const durRaw = trimOrNull(fd.get("duration_ms")) ?? "10000";
  const typeRaw = trimOrNull(fd.get("media_type")) ?? "image";
  const mediaType = typeRaw === "video" ? "video" : "image";
  if (!screenId || !url) throw new Error("Missing fields.");
  if (!isOwnScreensUrl(url)) throw new Error("That URL isn't from our own storage.");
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
    media_type: mediaType,
    position,
  });
  if (error) throw new Error(`Couldn't add slide: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
}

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

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu CRUD (dayparting-aware)
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Ensure the screen has at least one (default) menu. Returns its id. */
async function ensureDefaultMenu(
  supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"],
  orgId: string,
  screenId: string,
): Promise<string> {
  const { data: existing } = await supabase
    .from("screen_menus")
    .select("id")
    .eq("organisation_id", orgId)
    .eq("screen_id", screenId)
    .eq("is_default", true)
    .maybeSingle();
  if (existing) return (existing as { id: string }).id;

  const { data: row, error } = await supabase
    .from("screen_menus")
    .insert({
      screen_id: screenId,
      organisation_id: orgId,
      name: "Default",
      is_default: true,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Couldn't create default menu: ${error.message}`);
  return (row as { id: string }).id;
}

/** Add a new non-default (scheduled) menu — e.g. "Breakfast". */
export async function addMenu(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const name = (trimOrNull(fd.get("name")) ?? "New menu").slice(0, 40);
  if (!screenId) throw new Error("Missing screen id.");

  await ensureDefaultMenu(supabase, org.id, screenId);

  const { error } = await supabase.from("screen_menus").insert({
    screen_id: screenId,
    organisation_id: org.id,
    name,
    is_default: false,
  });
  if (error) throw new Error(`Couldn't add menu: ${error.message}`);
  revalidatePath(`/screens/${screenId}`);
  revalidatePath(`/screens/${screenId}/menu`);
}

/** Rename a menu + save its header/footer/size options (menu-level settings). */
export async function updateMenu(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const menuIdIn = trimOrNull(fd.get("menu_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const menuId = menuIdIn ?? (await ensureDefaultMenu(supabase, org.id, screenId));

  const patch: Record<string, string | boolean | string[] | null> = {};
  if (fd.has("name")) {
    const n = trimOrNull(fd.get("name"));
    patch.name = (n ?? "Menu").slice(0, 40);
  }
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

/** Set the schedule for a scheduled menu. Pass clock strings ("8am", "11:30") + day-of-week bits. */
export async function setMenuSchedule(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const menuId = trimOrNull(fd.get("menu_id"));
  if (!screenId || !menuId) throw new Error("Missing fields.");

  const start = clockToMinute(trimOrNull(fd.get("start_clock")));
  const end = clockToMinute(trimOrNull(fd.get("end_clock")));

  // Days of week — form sends dow_0..dow_6 as checkboxes.
  let bits = 0;
  for (let i = 0; i < 7; i += 1) {
    if (boolFrom(fd.get(`dow_${i}`))) bits |= 1 << i;
  }
  const activeDays: number | null = bits === 0 ? null : bits;

  // Holiday rule picker — one of three values from a radio group so we never try to save the
  // nonsense combination of (respect_holidays && holidays_only).
  const hr = trimOrNull(fd.get("holiday_rule"));
  const respectHolidays = hr === "respect";
  const holidaysOnly = hr === "only";

  const { error } = await supabase
    .from("screen_menus")
    .update({
      active_start_min: start,
      active_end_min: end,
      active_days: activeDays,
      respect_holidays: respectHolidays,
      holidays_only: holidaysOnly,
    })
    .eq("organisation_id", org.id)
    .eq("id", menuId);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}/menu`);
}

/** Make a menu the default — any previously default is demoted first (partial unique index). */
export async function setMenuDefault(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const menuId = trimOrNull(fd.get("menu_id"));
  if (!screenId || !menuId) throw new Error("Missing fields.");

  // First demote all others.
  await supabase
    .from("screen_menus")
    .update({ is_default: false })
    .eq("organisation_id", org.id)
    .eq("screen_id", screenId)
    .neq("id", menuId);

  const { error } = await supabase
    .from("screen_menus")
    .update({ is_default: true })
    .eq("organisation_id", org.id)
    .eq("id", menuId);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function deleteMenu(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const menuId = trimOrNull(fd.get("menu_id"));
  if (!screenId || !menuId) throw new Error("Missing fields.");

  const { error } = await supabase
    .from("screen_menus")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", menuId);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}/menu`);
}

// ─── Section + item CRUD — menu_id-scoped ─────────────────────────────────────────────────────

export async function addMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const menuIdIn = trimOrNull(fd.get("menu_id"));
  const title = (trimOrNull(fd.get("title")) ?? "New section").slice(0, 80);
  const colRaw = trimOrNull(fd.get("column_index")) ?? "0";
  const columnIndex = colRaw === "1" ? 1 : 0;
  if (!screenId) throw new Error("Missing screen id.");

  const menuId = menuIdIn ?? (await ensureDefaultMenu(supabase, org.id, screenId));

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

export async function moveMenuSection(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  const dir = trimOrNull(fd.get("direction"));
  if (!id || !screenId || (dir !== "up" && dir !== "down")) throw new Error("Missing fields.");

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

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Directory
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function addDirectoryEntry(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit directory.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const name = (trimOrNull(fd.get("name")) ?? "New entry").slice(0, 120);
  if (!screenId) throw new Error("Missing screen id.");

  const { data: existing } = await supabase
    .from("directory_entries")
    .select("id", { count: "exact", head: true })
    .eq("screen_id", screenId);
  const position = (existing as unknown as number) ?? 0;

  const { error } = await supabase.from("directory_entries").insert({
    screen_id: screenId,
    organisation_id: org.id,
    name,
    position,
  });
  if (error) throw new Error(`Couldn't add entry: ${error.message}`);
  revalidatePath(`/screens/${screenId}/directory`);
}

export async function updateDirectoryEntry(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit directory.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const patch: Record<string, string | null> = {};
  const map: Record<string, number> = {
    name: 120,
    subtitle: 160,
    description: 400,
    logo_url: 2048,
    qr_url: 2048,
    qr_label: 60,
    hours_line: 80,
    badge: 24,
    accent_color: 16,
  };
  for (const [k, max] of Object.entries(map)) {
    if (!fd.has(k)) continue;
    const v = trimOrNull(fd.get(k));
    patch[k] = v ? v.slice(0, max) : null;
  }
  // Allow the logo to be removed via a "clear_logo" sentinel.
  if (boolFrom(fd.get("clear_logo"))) patch.logo_url = null;

  if (Object.keys(patch).length === 0) return;
  const { error } = await supabase
    .from("directory_entries")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}/directory`);
}

export async function moveDirectoryEntry(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit directory.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  const dir = trimOrNull(fd.get("direction"));
  if (!id || !screenId || (dir !== "up" && dir !== "down")) throw new Error("Missing fields.");

  const { data: siblings } = await supabase
    .from("directory_entries")
    .select("id, position")
    .eq("screen_id", screenId)
    .eq("organisation_id", org.id)
    .order("position", { ascending: true });
  const list = (siblings ?? []) as Array<{ id: string; position: number }>;
  const i = list.findIndex((s) => s.id === id);
  if (i < 0) return;
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return;

  const a = list[i];
  const b = list[j];
  await Promise.all([
    supabase.from("directory_entries").update({ position: b.position }).eq("id", a.id).eq("organisation_id", org.id),
    supabase.from("directory_entries").update({ position: a.position }).eq("id", b.id).eq("organisation_id", org.id),
  ]);
  revalidatePath(`/screens/${screenId}/directory`);
}

export async function deleteDirectoryEntry(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit directory.");

  const id = trimOrNull(fd.get("id"));
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!id || !screenId) throw new Error("Missing fields.");

  const { error } = await supabase
    .from("directory_entries")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}/directory`);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Artwork library
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function addArtworkItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit the library.");

  const name = (trimOrNull(fd.get("name")) ?? "Untitled").slice(0, 120);
  const url = trimOrNull(fd.get("image_url"));
  if (!url) throw new Error("Missing image URL.");
  if (!isOwnScreensUrl(url)) throw new Error("That URL isn't from our own storage.");
  const tagsRaw = trimOrNull(fd.get("tags")) ?? "";
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 30)
    .slice(0, 12);

  const { error } = await supabase.from("screen_artwork").insert({
    organisation_id: org.id,
    name,
    image_url: url,
    tags: tags.length ? tags : null,
  });
  if (error) throw new Error(`Couldn't save artwork: ${error.message}`);
  revalidatePath("/screens/artwork");
}

export async function updateArtworkItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit the library.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing id.");

  const patch: Record<string, string | string[] | null> = {};
  if (fd.has("name")) {
    const n = trimOrNull(fd.get("name"));
    patch.name = (n ?? "Untitled").slice(0, 120);
  }
  if (fd.has("tags")) {
    const tagsRaw = trimOrNull(fd.get("tags")) ?? "";
    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 30)
      .slice(0, 12);
    patch.tags = tags.length ? tags : null;
  }

  if (Object.keys(patch).length === 0) return;
  const { error } = await supabase
    .from("screen_artwork")
    .update(patch)
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens/artwork");
}

export async function deleteArtworkItem(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit the library.");

  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing id.");
  const { error } = await supabase
    .from("screen_artwork")
    .delete()
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens/artwork");
}

/** Use an artwork library item as the current image for a screen. */
export async function publishArtworkToScreen(fd: FormData): Promise<void> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't update screens.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const url = trimOrNull(fd.get("image_url"));
  if (!screenId || !url) throw new Error("Missing fields.");
  if (!isOwnScreensUrl(url)) throw new Error("That URL isn't from our own storage.");

  const { error } = await supabase
    .from("screens")
    .update({
      current_image_url: url,
      current_uploaded_at: new Date().toISOString(),
      current_uploaded_by: realProfile.id,
    })
    .eq("organisation_id", org.id)
    .eq("id", screenId);
  if (error) throw new Error(error.message);
  revalidatePath(`/screens/${screenId}`);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Live-data feeds
// ────────────────────────────────────────────────────────────────────────────────────────────────

export async function upsertFeed(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit live feeds.");

  const kind = trimOrNull(fd.get("kind")) ?? "";
  if (!FEED_KINDS.includes(kind as FeedKind)) throw new Error("Bad feed kind.");
  const title = (trimOrNull(fd.get("title")) ?? "").slice(0, 80) || "Untitled";
  const vs = trimOrNull(fd.get("value_short"));
  const vl = trimOrNull(fd.get("value_long"));
  const startsAt = trimOrNull(fd.get("starts_at"));
  const endsAt = trimOrNull(fd.get("ends_at"));

  // One row per (org, kind). If an existing row exists for this kind, overwrite it; else insert.
  const { data: existing } = await supabase
    .from("screen_feeds")
    .select("id")
    .eq("organisation_id", org.id)
    .eq("kind", kind)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const payload = {
    organisation_id: org.id,
    kind,
    title,
    value_short: vs ? vs.slice(0, 160) : null,
    value_long: vl ? vl.slice(0, 400) : null,
    starts_at: startsAt ? new Date(startsAt).toISOString() : null,
    ends_at: endsAt ? new Date(endsAt).toISOString() : null,
  };

  if (existing) {
    const { error } = await supabase
      .from("screen_feeds")
      .update(payload)
      .eq("organisation_id", org.id)
      .eq("id", (existing as { id: string }).id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("screen_feeds").insert(payload);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/screens/feeds");
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Pulses — admin "Fire a pulse" form on the screens list.
// ────────────────────────────────────────────────────────────────────────────────────────────────
export async function fireScreenPulse(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't fire pulses.");

  const kindRaw = trimOrNull(fd.get("kind")) ?? "announcement";
  const kind = (["order", "roast", "announcement", "custom"] as PulseKind[]).includes(kindRaw as PulseKind)
    ? (kindRaw as PulseKind)
    : "announcement";
  const message = (trimOrNull(fd.get("message")) ?? "").slice(0, 160);
  if (!message) throw new Error("Message is required.");
  const detail = trimOrNull(fd.get("detail"))?.slice(0, 240) ?? null;
  const accentColor = trimOrNull(fd.get("accent_color"))?.slice(0, 16) ?? null;
  const ttlRaw = trimOrNull(fd.get("ttl_ms"));
  const ttl = ttlRaw ? Number(ttlRaw) : 8000;

  // Form sends one `screen_ids` entry per target checkbox. Empty list => all screens.
  const screenIds = fd.getAll("screen_ids").filter((v): v is string => typeof v === "string");

  await insertPulse(supabase, {
    organisation_id: org.id,
    kind,
    source: "eventureos",
    message,
    detail,
    accent_color: accentColor,
    screen_ids: screenIds,
    ttl_ms: Number.isFinite(ttl) ? ttl : 8000,
  });
  revalidatePath("/screens");
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Bulk reorder — used by the drag-and-drop lists for sections, items, directory entries, playlist.
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Accept `ordered_ids` as repeated form values; write each row's position to its index. */
async function reorderByIds(
  supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"],
  orgId: string,
  table: "menu_sections" | "menu_items" | "directory_entries" | "screen_playlist",
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  // Fire the position updates in parallel — small sets, keeps the roundtrip fast.
  await Promise.all(
    ids.map((id, i) =>
      supabase.from(table).update({ position: i }).eq("organisation_id", orgId).eq("id", id),
    ),
  );
}

export async function reorderMenuSections(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const ids = fd.getAll("ordered_ids").filter((v): v is string => typeof v === "string");
  await reorderByIds(supabase, org.id, "menu_sections", ids);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function reorderMenuItems(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit menus.");
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const ids = fd.getAll("ordered_ids").filter((v): v is string => typeof v === "string");
  await reorderByIds(supabase, org.id, "menu_items", ids);
  revalidatePath(`/screens/${screenId}/menu`);
}

export async function reorderDirectoryEntries(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit directory.");
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const ids = fd.getAll("ordered_ids").filter((v): v is string => typeof v === "string");
  await reorderByIds(supabase, org.id, "directory_entries", ids);
  revalidatePath(`/screens/${screenId}/directory`);
}

export async function reorderPlaylistSlides(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit playlists.");
  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) throw new Error("Missing screen id.");
  const ids = fd.getAll("ordered_ids").filter((v): v is string => typeof v === "string");
  await reorderByIds(supabase, org.id, "screen_playlist", ids);
  revalidatePath(`/screens/${screenId}`);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// API keys for the external ingest endpoint
// ────────────────────────────────────────────────────────────────────────────────────────────────

export type CreateApiKeyResult = { ok: true; full_key: string; label: string; prefix: string } | { ok: false; error: string };

/** Create a new API key and return the plaintext ONCE. The caller is responsible for showing it to
 *  the user and never storing it anywhere else. Afterwards only the sha256 hash + prefix stay. */
export async function createApiKey(fd: FormData): Promise<CreateApiKeyResult> {
  const { supabase, org, realProfile, role } = await requireOrg();
  if (role !== "owner" && role !== "admin" && role !== "manager") {
    return { ok: false, error: "Only owners, admins and managers can create API keys." };
  }
  const label = (trimOrNull(fd.get("label")) ?? "New key").slice(0, 60);
  const { full, prefix, hash } = generateApiKey();
  const { error } = await supabase.from("screen_feed_api_keys").insert({
    organisation_id: org.id,
    label,
    key_prefix: prefix,
    key_hash: hash,
    scopes: ["feeds:write", "pulses:write"],
    created_by: realProfile.id,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/screens/api-keys");
  return { ok: true, full_key: full, label, prefix };
}

export async function revokeApiKey(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role !== "owner" && role !== "admin" && role !== "manager") {
    throw new Error("Only owners, admins and managers can revoke keys.");
  }
  const id = trimOrNull(fd.get("id"));
  if (!id) throw new Error("Missing id.");
  const { error } = await supabase
    .from("screen_feed_api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("organisation_id", org.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/screens/api-keys");
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// AI — import a menu from a photo of a printed menu.
// ────────────────────────────────────────────────────────────────────────────────────────────────

const AI_MENU_SYSTEM = `You read a photo of a café / restaurant menu and return a structured, editable menu.

Return ONLY a JSON object, no prose, exactly this shape:
{
  "name": "short tab label — e.g. 'Imported', 'Breakfast'",
  "heading": "optional top-of-board title the TV shows",
  "footer_note": "optional small print at the bottom (e.g. 'Prices include GST')",
  "show_sizes": true | false,
  "size_labels": ["S", "R", "L"],
  "sections": [
    {
      "title": "Section title (e.g. 'Espresso', 'Food', 'Smoothies')",
      "subtitle": "optional one-liner below the title",
      "column_index": 0 | 1,
      "items": [
        {
          "name": "item name",
          "subtitle": "optional sub-line (dietary tags, roast origin, etc.)",
          "flat_price": 4.50 | null,
          "price_small": 4.50 | null,
          "price_regular": 5.50 | null,
          "price_large": 6.50 | null,
          "is_featured": true | false,
          "is_sold_out": false
        }
      ]
    }
  ]
}

Rules:
- Set show_sizes: true ONLY if the menu photo shows clearly different prices per size (S/R/L or similar).
  If every item has a single price, set show_sizes: false and fill flat_price. Never guess a size column.
- When sizes exist, size_labels mirror whatever the printed menu calls them (e.g. ["In","Take"], ["Reg","Large"]).
- column_index: 0 = left column, 1 = right column. Balance sections so no column is more than ~60% of the total.
  If the photo is a single-column menu, put everything in column 0.
- Prices: numbers only (4.50, not "$4.50" or "4.50 AUD"). Null when a price isn't shown.
- Names: use the printed wording. Keep subtitles short — if an item has a long description, use the first line.
- is_featured: only when clearly marked special (star, "chef's pick" callout) in the photo.
- Never invent items, prices or sections that aren't visible. If a section is partly cut off, include only
  the items you can read fully.
- heading / footer_note: only when the photo actually shows these. Null otherwise.`;

const AI_MENU_USER = `Extract the editable menu from this photo and return ONLY the JSON object specified in the system message. No commentary. No markdown fences.`;

export type ImportMenuResult =
  | {
      ok: true;
      menu_id: string;
      stats: { sections: number; items: number };
    }
  | { ok: false; error: string };

/**
 * Import a menu from a photo. Saves a new non-default menu named by the AI (default "Imported") on
 * the given screen, filled with sections/items the AI extracted. Returns the new menu's id so the
 * caller can jump to its tab for review — nothing is ever shown on the TV until the user picks it
 * as the fallback or sets a schedule.
 */
export async function importMenuFromImage(fd: FormData): Promise<ImportMenuResult> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") return { ok: false, error: "Customers can't import menus." };

  const screenId = trimOrNull(fd.get("screen_id"));
  if (!screenId) return { ok: false, error: "Missing screen id." };

  const file = fd.get("image");
  if (!(file instanceof File)) return { ok: false, error: "Upload an image to continue." };
  if (file.size === 0) return { ok: false, error: "That file looks empty." };
  if (file.size > 10 * 1024 * 1024) return { ok: false, error: "Keep the image under 10 MB." };
  const mediaType = file.type || "image/jpeg";
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(mediaType)) {
    return { ok: false, error: "Use JPG, PNG, WebP or GIF." };
  }

  // Base64 the file so we can send it to the Messages API as an image block.
  const buf = Buffer.from(await file.arrayBuffer());
  const b64 = buf.toString("base64");

  // Use this org's own AI key if they've added one in Settings → Integrations → AI; otherwise
  // fall back to the platform key (ANTHROPIC_API_KEY on Vercel). This mirrors how the email
  // classifier picks its key, so adding one in integrations fixes AI across the whole app.
  const key = await orgAiKey(org.id);
  if (!key) {
    return {
      ok: false,
      error:
        "No AI key is set. Add your Anthropic API key in Settings → Integrations → AI, or ask whoever manages Vercel to update the platform ANTHROPIC_API_KEY.",
    };
  }

  let aiReply: string;
  try {
    aiReply = await callClaudeVision(b64, mediaType, AI_MENU_SYSTEM, AI_MENU_USER, {
      maxTokens: 3500,
      timeoutMs: 60_000,
      key,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "The AI call failed.";
    if (/401|invalid x-api-key|authentication_error/i.test(msg)) {
      return {
        ok: false,
        error:
          "Anthropic didn't accept the AI key. Update it in Settings → Integrations → AI, or ask whoever manages Vercel to fix the platform ANTHROPIC_API_KEY.",
      };
    }
    return { ok: false, error: msg };
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = parseJSONObject(aiReply);
  } catch {
    return { ok: false, error: "AI replied with something we couldn't parse. Try another photo." };
  }

  // Shape-check the response and clamp everything to safe bounds.
  const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 40) : "Imported";
  const heading = typeof parsed.heading === "string" && parsed.heading.trim() ? parsed.heading.trim().slice(0, HEADING_MAX) : null;
  const footer = typeof parsed.footer_note === "string" && parsed.footer_note.trim() ? parsed.footer_note.trim().slice(0, FOOTER_MAX) : null;
  const showSizes = !!parsed.show_sizes;
  const sizeLabelsRaw = Array.isArray(parsed.size_labels) ? (parsed.size_labels as unknown[]) : [];
  const sizeLabels: [string, string, string] = [
    typeof sizeLabelsRaw[0] === "string" ? String(sizeLabelsRaw[0]).slice(0, 8) : "S",
    typeof sizeLabelsRaw[1] === "string" ? String(sizeLabelsRaw[1]).slice(0, 8) : "R",
    typeof sizeLabelsRaw[2] === "string" ? String(sizeLabelsRaw[2]).slice(0, 8) : "L",
  ];
  const sectionsRaw = Array.isArray(parsed.sections) ? (parsed.sections as Array<Record<string, unknown>>) : [];
  if (sectionsRaw.length === 0) {
    return { ok: false, error: "The AI didn't find any sections on that menu. Try a sharper photo." };
  }

  // Create a non-default menu on the screen.
  const { data: menuRow, error: menuErr } = await supabase
    .from("screen_menus")
    .insert({
      screen_id: screenId,
      organisation_id: org.id,
      name,
      heading,
      footer_note: footer,
      show_sizes: showSizes,
      size_labels: sizeLabels,
      is_default: false,
    })
    .select("id")
    .single();
  if (menuErr) return { ok: false, error: `Couldn't create menu: ${menuErr.message}` };
  const menuId = (menuRow as { id: string }).id;

  // Create sections and items in order.
  let sectionsInserted = 0;
  let itemsInserted = 0;
  for (let si = 0; si < Math.min(20, sectionsRaw.length); si += 1) {
    const sec = sectionsRaw[si];
    const title = typeof sec.title === "string" && sec.title.trim() ? sec.title.trim().slice(0, 80) : `Section ${si + 1}`;
    const subtitle = typeof sec.subtitle === "string" && sec.subtitle.trim() ? sec.subtitle.trim().slice(0, 160) : null;
    const columnIndex: 0 | 1 = sec.column_index === 1 ? 1 : 0;

    const { data: insertedSection, error: secErr } = await supabase
      .from("menu_sections")
      .insert({
        menu_id: menuId,
        organisation_id: org.id,
        title,
        subtitle,
        position: si,
        column_index: columnIndex,
      })
      .select("id")
      .single();
    if (secErr || !insertedSection) continue;
    const sectionId = (insertedSection as { id: string }).id;
    sectionsInserted += 1;

    const itemsRaw = Array.isArray(sec.items) ? (sec.items as Array<Record<string, unknown>>) : [];
    const rowsToInsert = itemsRaw.slice(0, 40).map((it, ii) => ({
      section_id: sectionId,
      organisation_id: org.id,
      name: typeof it.name === "string" && it.name.trim() ? it.name.trim().slice(0, 120) : `Item ${ii + 1}`,
      subtitle: typeof it.subtitle === "string" && it.subtitle.trim() ? it.subtitle.trim().slice(0, 160) : null,
      price_small: typeof it.price_small === "number" && Number.isFinite(it.price_small) ? Math.round(it.price_small * 100) / 100 : null,
      price_regular: typeof it.price_regular === "number" && Number.isFinite(it.price_regular) ? Math.round(it.price_regular * 100) / 100 : null,
      price_large: typeof it.price_large === "number" && Number.isFinite(it.price_large) ? Math.round(it.price_large * 100) / 100 : null,
      flat_price: typeof it.flat_price === "number" && Number.isFinite(it.flat_price) ? Math.round(it.flat_price * 100) / 100 : null,
      is_featured: !!it.is_featured,
      is_sold_out: !!it.is_sold_out,
      position: ii,
    }));
    if (rowsToInsert.length > 0) {
      const { error: itemErr } = await supabase.from("menu_items").insert(rowsToInsert);
      if (!itemErr) itemsInserted += rowsToInsert.length;
    }
  }

  revalidatePath(`/screens/${screenId}/menu`);
  return { ok: true, menu_id: menuId, stats: { sections: sectionsInserted, items: itemsInserted } };
}

export async function toggleFeedOnScreen(fd: FormData): Promise<void> {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") throw new Error("Customers can't edit screens.");

  const screenId = trimOrNull(fd.get("screen_id"));
  const kind = trimOrNull(fd.get("feed_kind")) ?? "";
  if (!screenId || !FEED_KINDS.includes(kind as FeedKind)) throw new Error("Bad input.");

  // Either add or remove the binding.
  const { data: existing } = await supabase
    .from("screen_feed_bindings")
    .select("id")
    .eq("screen_id", screenId)
    .eq("feed_kind", kind)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from("screen_feed_bindings")
      .delete()
      .eq("organisation_id", org.id)
      .eq("id", (existing as { id: string }).id);
    if (error) throw new Error(error.message);
  } else {
    const { data: siblings } = await supabase
      .from("screen_feed_bindings")
      .select("id", { count: "exact", head: true })
      .eq("screen_id", screenId);
    const position = (siblings as unknown as number) ?? 0;
    const { error } = await supabase.from("screen_feed_bindings").insert({
      screen_id: screenId,
      organisation_id: org.id,
      feed_kind: kind,
      position,
    });
    if (error) throw new Error(error.message);
  }
  revalidatePath(`/screens/${screenId}`);
}
