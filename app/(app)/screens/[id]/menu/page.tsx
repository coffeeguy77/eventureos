import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, viewerUrl } from "@/lib/screens/core";
import { getScreenMenuRow, loadMenuForEditor } from "@/lib/screens/menu";
import { PageHeader } from "@/components/ui/page-header";
import { MenuEditor } from "@/components/screens/menu-editor";
import {
  addMenuItem,
  addMenuSection,
  deleteMenuItem,
  deleteMenuSection,
  moveMenuItem,
  moveMenuSection,
  updateMenu,
  updateMenuItem,
  updateMenuSection,
} from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Menu editor" };

/**
 * Menu editor — edit the data-driven menu for a single screen. The TV picks up every save within
 * one poll (~7s) via the trigger-driven updated_at bump on the screens row.
 */
export default async function ScreenMenuPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");
  const { id } = await params;

  const screen = await getScreen(supabase, org.id, id);
  if (!screen) notFound();

  const menuRow = await getScreenMenuRow(supabase, org.id, screen.id);
  const menuId = menuRow?.id ?? null;
  const { sections, items } = menuId
    ? await loadMenuForEditor(supabase, menuId)
    : { sections: [], items: [] };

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
        eyebrow="Menu board"
        title={`${screen.name} menu`}
        subtitle="Changes appear on the TV within about 7 seconds. Prices pulse so you can see what updated."
      />

      <MenuEditor
        screenId={screen.id}
        orientation={screen.orientation}
        viewerUrl={viewerUrl(screen.token)}
        menu={
          menuRow ?? {
            id: "",
            screen_id: screen.id,
            organisation_id: org.id,
            heading: null,
            footer_note: null,
            show_sizes: true,
            size_labels: ["S", "R", "L"],
            created_at: "",
            updated_at: "",
          }
        }
        sections={sections}
        items={items}
        actions={{
          updateMenu,
          addMenuSection,
          updateMenuSection,
          moveMenuSection,
          deleteMenuSection,
          addMenuItem,
          updateMenuItem,
          moveMenuItem,
          deleteMenuItem,
        }}
      />
    </>
  );
}
