import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, viewerUrl } from "@/lib/screens/core";
import { loadDirectory } from "@/lib/screens/directory";
import { listArtwork } from "@/lib/screens/artwork";
import { PageHeader } from "@/components/ui/page-header";
import { DirectoryEditor } from "@/components/screens/directory-editor";
import {
  addDirectoryEntry,
  deleteDirectoryEntry,
  moveDirectoryEntry,
  reorderDirectoryEntries,
  updateDirectoryEntry,
} from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Directory editor" };

export default async function ScreenDirectoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");
  const { id } = await params;

  const screen = await getScreen(supabase, org.id, id);
  if (!screen) notFound();

  const [entries, artwork] = await Promise.all([
    loadDirectory(supabase, screen.id),
    listArtwork(supabase, org.id, 100),
  ]);

  return (
    <>
      <div className="mb-3">
        <Link
          href={`/screens/${screen.id}`}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to {screen.name}
        </Link>
      </div>
      <PageHeader
        eyebrow="Directory"
        title={`${screen.name} entries`}
        subtitle="Each entry shows as a card. The TV paginates them with crossfades."
      />
      <DirectoryEditor
        screenId={screen.id}
        viewerUrl={viewerUrl(screen.token)}
        entries={entries.map((e) => ({
          id: e.id,
          name: e.name,
          subtitle: e.subtitle,
          description: e.description,
          logoUrl: e.logo_url,
          qrUrl: e.qr_url,
          qrLabel: e.qr_label,
          hoursLine: e.hours_line,
          badge: e.badge,
          accentColor: e.accent_color,
        }))}
        artwork={artwork.map((a) => ({ id: a.id, name: a.name, imageUrl: a.image_url }))}
        actions={{
          addDirectoryEntry,
          updateDirectoryEntry,
          moveDirectoryEntry,
          deleteDirectoryEntry,
          reorderDirectoryEntries,
        }}
      />
    </>
  );
}
