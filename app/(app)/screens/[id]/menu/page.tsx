import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, viewerUrl } from "@/lib/screens/core";
import {
  getScreenMenuById,
  listScreenMenus,
  loadMenuForEditor,
} from "@/lib/screens/menu";
import { PageHeader } from "@/components/ui/page-header";
import { MenuEditor } from "@/components/screens/menu-editor";
import {
  addMenu,
  addMenuItem,
  addMenuSection,
  deleteMenu,
  deleteMenuItem,
  deleteMenuSection,
  importMenuFromImage,
  moveMenuItem,
  moveMenuSection,
  reorderMenuItems,
  reorderMenuSections,
  setMenuDefault,
  setMenuSchedule,
  updateMenu,
  updateMenuItem,
  updateMenuSection,
} from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Menu editor" };

export default async function ScreenMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ menu?: string }>;
}) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");
  const { id } = await params;
  const sp = await searchParams;

  const screen = await getScreen(supabase, org.id, id);
  if (!screen) notFound();

  const allMenus = await listScreenMenus(supabase, org.id, screen.id);

  // Pick the active menu: query-param preferred, else default, else create a default lazily on save.
  const activeMenu =
    (sp.menu ? allMenus.find((m) => m.id === sp.menu) : null) ??
    allMenus.find((m) => m.is_default) ??
    allMenus[0] ??
    null;

  // Also read the picked menu's details (sections + items). If no menu exists yet, send empty data —
  // the editor's "Save menu settings" call will create a default on first save.
  const detail =
    activeMenu && (await getScreenMenuById(supabase, org.id, activeMenu.id))
      ? await loadMenuForEditor(supabase, activeMenu.id)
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
        subtitle="Build one menu per time of day. The TV picks the right one by the clock."
      />

      <MenuEditor
        screenId={screen.id}
        orientation={screen.orientation}
        viewerUrl={viewerUrl(screen.token)}
        allMenus={allMenus}
        activeMenu={
          activeMenu ?? {
            id: "",
            screen_id: screen.id,
            organisation_id: org.id,
            heading: null,
            footer_note: null,
            show_sizes: true,
            size_labels: ["S", "R", "L"],
            name: "Default",
            is_default: true,
            active_start_min: null,
            active_end_min: null,
            active_days: null,
            respect_holidays: false,
            holidays_only: false,
            created_at: "",
            updated_at: "",
          }
        }
        sections={detail.sections}
        items={detail.items}
        actions={{
          addMenu,
          updateMenu,
          setMenuSchedule,
          setMenuDefault,
          deleteMenu,
          addMenuSection,
          updateMenuSection,
          moveMenuSection,
          deleteMenuSection,
          reorderMenuSections,
          addMenuItem,
          updateMenuItem,
          moveMenuItem,
          deleteMenuItem,
          reorderMenuItems,
          importMenuFromImage,
        }}
      />
    </>
  );
}
