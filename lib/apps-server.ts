import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { readAppAccess, type AppAccess } from "./apps";
import { readHireSettings } from "./hire/core";

/** A business's app access (null = all apps). Tolerates the column not existing yet (before migration 0068). */
export const orgAppAccess = cache(async (orgId: string): Promise<AppAccess> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("organisations").select("app_access").eq("id", orgId).maybeSingle();
  if (!error && !data) {
    // an outside advisor can't read the business record — the safe subset carries which apps it has
    const { data: adv } = await supabase.rpc("advisor_organisation", { p_org: orgId });
    if (adv) return readAppAccess((adv as { app_access?: unknown }).app_access);
  }
  if (error || !data) return null;
  return readAppAccess((data as { app_access: unknown }).app_access);
});

/**
 * Is Hire on? Given to the business by EventureOS (app access) — or, for businesses without app access set, switched
 * on by their own owner or manager (Settings → Modules).
 */
export function hireOn(access: AppAccess, settings: unknown) {
  return access ? access.has("rentals") : readHireSettings(settings).enabled;
}
