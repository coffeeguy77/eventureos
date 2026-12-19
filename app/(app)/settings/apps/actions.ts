"use server";

import { revalidatePath } from "next/cache";
import { isSuperAdmin, requireOrg } from "@/lib/context";
import { APP_KEYS, ON_REQUEST, appAllowed, appInfo, isAppKey, readAppAccess, readAppsOff, toggleAppOff } from "@/lib/apps";
import { actorName, logActivity } from "@/lib/activity";

/** A business asks EventureOS to add an app. It lands in Platform admin → Demo requests (and the alert email, if set). */
export async function requestApp(key: string, note: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!isAppKey(key)) throw new Error("Refresh and try again.");
    const { supabase, org, profile, role } = await requireOrg();
    if (role !== "owner" && role !== "admin") throw new Error("Ask an owner or admin to request apps.");
    const app = appInfo(key);
    const { error } = await supabase.rpc("submit_demo_request", {
      p_name: profile.full_name || profile.email, p_email: profile.email, p_company: org.name, p_phone: null, p_business_type: null, p_team_size: null,
      p_message: `Add-on request: ${app.name} for ${org.name} (/${org.slug}).${note.trim() ? `\n\n${note.trim().slice(0, 1500)}` : ""}`, p_source: "In-app: Settings → Apps",
    });
    if (error) throw new Error(error.message);
    const to = process.env.DEMO_REQUEST_EMAIL?.trim();
    if (to) {
      try {
        const { emailConfigured, sendEmail } = await import("@/lib/email/send");
        if (emailConfigured()) {
          const text = `${org.name} (/${org.slug}) asked to add ${app.name}.\nFrom: ${profile.full_name ?? ""} <${profile.email}>${note.trim() ? `\n\n${note.trim()}` : ""}`;
          await sendEmail({ to, subject: `App request: ${app.name} for ${org.name}`, text, html: `<pre style="font-family:inherit;white-space:pre-wrap">${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>`, replyTo: profile.email, fromName: "EventureOS" });
        }
      } catch (e) { console.error("app request email", e); }
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

/**
 * Switch an app on or off for this business (owners and admins). An app the business already has is hidden or shown
 * again with its own switch — nothing is deleted, the data is still there when it's switched back on. An app it
 * doesn't have yet can only be switched on by EventureOS's own platform admin.
 */
export async function setAppActive(key: string, on: boolean): Promise<{ ok: true; data: string } | { ok: false; error: string }> {
  try {
    if (!isAppKey(key)) throw new Error("Refresh and try again.");
    const { supabase, org, role, user, profile } = await requireOrg();
    if (role !== "owner" && role !== "admin") throw new Error("Only owners and admins can switch apps on and off.");
    const app = appInfo(key);
    // read first, and stop if that fails: never write settings back from a failed read
    const { data: cur, error: e1 } = await supabase.from("organisations").select("app_access, settings").eq("id", org.id).single();
    if (e1 || !cur) throw new Error(e1?.message ?? "Couldn't read this business's settings. Nothing was changed.");
    const given = readAppAccess(cur.app_access);
    const settings = (cur.settings ?? {}) as Record<string, unknown>;
    let off = readAppsOff(settings);
    if (!appAllowed(given, key)) {
      if (!on) return { ok: true, data: `${app.name} is already off.` };
      if (!(await isSuperAdmin())) throw new Error(`${app.name} isn't in this business's plan. Ask us to add it.`);
      const list = given ? [...given] : APP_KEYS.filter((k) => !ON_REQUEST.includes(k));
      const { setClientApps } = await import("@/app/admin/client-actions");
      const r = await setClientApps(org.id, [...list, key]);
      if (!r.ok) throw new Error(r.error);
    }
    const next = toggleAppOff(off, key, on);
    if (next.length !== off.length) {
      off = next;
      const { error } = await supabase.from("organisations").update({ settings: { ...settings, apps_off: off } }).eq("id", org.id);
      if (error) throw new Error(error.message);
    }
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: on ? "app.switched_on" : "app.switched_off", entityType: "organisation", entityId: org.id, summary: `${actorName(profile)} switched ${app.name} ${on ? "on" : "off"}` });
    revalidatePath("/", "layout");
    return { ok: true, data: `${app.name} is ${on ? "on" : "off"} for ${org.name}.` };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}
