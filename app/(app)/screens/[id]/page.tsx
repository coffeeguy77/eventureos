import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, listHistory, timeAgo, viewerUrl } from "@/lib/screens/core";
import { PageHeader } from "@/components/ui/page-header";
import { ScreenDetail } from "@/components/screens/screen-detail";
import { deleteScreen, publishImage, revertToHistory, rotateToken, updateScreen, clearScreen } from "../actions";

export const dynamic = "force-dynamic";

export default async function ScreenDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");
  const { id } = await params;

  const screen = await getScreen(supabase, org.id, id);
  if (!screen) notFound();

  const history = await listHistory(supabase, org.id, screen.id, 24);
  const canManage = role === "owner" || role === "admin" || role === "manager";

  return (
    <>
      <div className="mb-3">
        <Link
          href="/screens"
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          All screens
        </Link>
      </div>
      <PageHeader
        eyebrow={screen.orientation === "portrait" ? "Portrait screen" : "Landscape screen"}
        title={screen.name}
        subtitle={`Updated ${timeAgo(screen.current_uploaded_at)}`}
      />

      <ScreenDetail
        screen={{
          id: screen.id,
          name: screen.name,
          orientation: screen.orientation,
          rotate: (screen.rotate ?? 0) as 0 | 90 | 180 | 270,
          notes: screen.notes,
          token: screen.token,
          currentImageUrl: screen.current_image_url,
          currentUploadedAt: screen.current_uploaded_at,
        }}
        viewerUrl={viewerUrl(screen.token)}
        history={history.map((h) => ({
          id: h.id,
          imageUrl: h.image_url,
          uploadedAtLabel: timeAgo(h.uploaded_at),
          caption: h.caption,
        }))}
        canManage={canManage}
        actions={{
          publishImage,
          revertToHistory,
          rotateToken,
          updateScreen,
          clearScreen,
          deleteScreen,
        }}
      />
    </>
  );
}
