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
