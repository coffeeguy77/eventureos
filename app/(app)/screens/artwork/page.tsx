import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { listArtwork } from "@/lib/screens/artwork";
import { PageHeader } from "@/components/ui/page-header";
import { ArtworkLibrary } from "@/components/screens/artwork-library";
import { addArtworkItem, deleteArtworkItem, updateArtworkItem } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Artwork library" };

export default async function ArtworkLibraryPage() {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");

  const items = await listArtwork(supabase, org.id, 500);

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
        eyebrow="Screens"
        title="Artwork library"
        subtitle="Upload a logo or a special once, use it on any screen without re-uploading."
      />

      <ArtworkLibrary
        orgId={org.id}
        items={items.map((a) => ({
          id: a.id,
          name: a.name,
          imageUrl: a.image_url,
          tags: a.tags ?? [],
          createdAt: a.created_at,
        }))}
        actions={{ addArtworkItem, updateArtworkItem, deleteArtworkItem }}
      />
    </>
  );
}
