"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { callConnector } from "@/lib/nerdherd/connector";
import { seoConnection } from "@/lib/nerdherd/seo";
import type { Notice } from "@/lib/nerdherd/notices";

/** Nerd Herd → Notices for one website. Owners, admins and managers only. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function ctx(websiteId: string) {
  const c = await requireOrg();
  if (!canManage(c.role)) throw new Error("Only owners, admins and managers can change site notices.");
  if (!UUID.test(websiteId)) throw new Error("Refresh and try again.");
  const { data: site } = await c.supabase.from("websites").select("id").eq("id", websiteId).eq("organisation_id", c.org.id).maybeSingle();
  if (!site) throw new Error("That website no longer exists.");
  return { ...c, db: createServiceClient() };
}

/** Save the full set of notices to the site (the connector stores the whole list each time). */
export async function saveNotices(websiteId: string, notices: Notice[]): Promise<R<{ notices: Notice[]; today: string }>> {
  try {
    if (!Array.isArray(notices) || notices.length > 50) throw new Error("Too many notices.");
    const { db } = await ctx(websiteId);
    const c = await seoConnection(db, websiteId);
    const r = await callConnector<{ notices: Notice[]; today: string }>(c.url, c.key, "POST", "/notices", { notices }, 30_000);
    revalidatePath(`/nerd-herd/notices/${websiteId}`);
    revalidatePath("/nerd-herd/notices");
    revalidatePath(`/nerd-herd/websites/${websiteId}`);
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
}
