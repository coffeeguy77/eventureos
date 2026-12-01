import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Is the person viewing signed in to EventureOS as someone in this business? (They can preview the portal while it's off.) */
export async function isBusinessStaff(orgId: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data } = await supabase.from("organisation_users").select("user_id").eq("user_id", user.id).eq("organisation_id", orgId).eq("status", "active").limit(1);
    return !!data?.length;
  } catch { return false; }
}

/** The signed-in business user's name when they're in this business (to record orders placed on a customer's behalf). */
export async function staffName(orgId: string): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase.from("organisation_users").select("user_id").eq("user_id", user.id).eq("organisation_id", orgId).eq("status", "active").limit(1);
    if (!data?.length) return null;
    const { data: p } = await supabase.from("users").select("full_name, email").eq("id", user.id).maybeSingle();
    return ((p?.full_name as string | null) || (p?.email as string | null) || user.email || "staff").slice(0, 80);
  } catch { return null; }
}
