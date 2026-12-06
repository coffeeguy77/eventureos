import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { ScreenViewer } from "@/components/screens/screen-viewer";

/**
 * Public viewer URL for a single screen. This is what the Chromium kiosk on each Linux mini-PC
 * loads at boot. No authentication — the unguessable token in the URL is the credential; rotate it
 * via the admin if a URL ever leaks.
 *
 * Server-renders the initial image so the TV shows something within milliseconds of loading, then
 * hands over to the client component which polls every few seconds for changes.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Screen", robots: "noindex, nofollow" };

export default async function KioskPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || !/^[A-Za-z0-9_-]{6,64}$/.test(token)) notFound();

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("screens")
    .select("id, name, orientation, rotate, current_image_url, current_uploaded_at, updated_at")
    .eq("token", token)
    .maybeSingle();

  if (!data) notFound();

  const row = data as {
    id: string;
    name: string;
    orientation: "landscape" | "portrait";
    rotate: 0 | 90 | 180 | 270 | null;
    current_image_url: string | null;
    current_uploaded_at: string | null;
    updated_at: string;
  };

  const build = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev").slice(0, 12);

  return (
    <ScreenViewer
      token={token}
      name={row.name}
      orientation={row.orientation}
      initialRotate={(row.rotate ?? 0) as 0 | 90 | 180 | 270}
      initialImageUrl={row.current_image_url}
      initialUpdatedAt={`${row.current_uploaded_at ?? row.updated_at}:${row.rotate ?? 0}`}
      initialBuild={build}
    />
  );
}
