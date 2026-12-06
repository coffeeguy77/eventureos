"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, CalendarClock, ExternalLink, Loader2, Plus, ScanLine, Star, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { MenuItem, MenuSection, ScreenMenu } from "@/lib/screens/menu";
import {
  DOW_LABELS,
  dowBitmapLabel,
  formatPrice,
  minuteToClock,
} from "@/lib/screens/menu";
import { SortableFormList, SortableHandle, type DragHandleProps } from "./sortable";
import type { ImportMenuResult } from "@/app/(app)/screens/actions";

type Orientation = "landscape" | "portrait";

type Actions = {
  addMenu: (fd: FormData) => Promise<void>;
  updateMenu: (fd: FormData) => Promise<void>;
  setMenuSchedule: (fd: FormData) => Promise<void>;
  setMenuDefault: (fd: FormData) => Promise<void>;
  deleteMenu: (fd: FormData) => Promise<void>;
  addMenuSection: (fd: FormData) => Promise<void>;
  updateMenuSection: (fd: FormData) => Promise<void>;
  moveMenuSection: (fd: FormData) => Promise<void>;
  deleteMenuSection: (fd: FormData) => Promise<void>;
  reorderMenuSections: (fd: FormData) => Promise<void>;
  addMenuItem: (fd: FormData) => Promise<void>;
  updateMenuItem: (fd: FormData) => Promise<void>;
  moveMenuItem: (fd: FormData) => Promise<void>;
  deleteMenuItem: (fd: FormData) => Promise<void>;
  reorderMenuItems: (fd: FormData) => Promise<void>;
  importMenuFromImage: (fd: FormData) => Promise<ImportMenuResult>;
};

/**
 * Menu editor with multi-menu (dayparting) support. Top of the page:
 *  • Tab bar — "Default" + each scheduled menu + "+ Add menu"
 *  • Schedule card — shown when editing a non-default menu; sets the time window + days-of-week
 *  • Menu settings — heading / footer / size labels
 *  • Left + right column of sections, each a stack of items
 */
export function MenuEditor({
  screenId,
  orientation,
  viewerUrl,
  allMenus,
  activeMenu,
  sections,
  items,
  actions,
}: {
  screenId: string;
  orientation: Orientation;
  viewerUrl: string;
  allMenus: ScreenMenu[];
  activeMenu: ScreenMenu;
  sections: MenuSection[];
  items: MenuItem[];
  actions: Actions;
}) {
  void orientation;
  const leftSections = sections.filter((s) => s.column_index === 0);
  const rightSections = sections.filter((s) => s.column_index === 1);

  return (
    <div className="grid gap-5">
      <MenuTabsBar
        screenId={screenId}
        allMenus={allMenus}
        activeId={activeMenu.id}
        viewerUrl={viewerUrl}
        actions={actions}
      />

      <ImportFromImageCard screenId={screenId} importMenuFromImage={actions.importMenuFromImage} />

      {activeMenu.id && !activeMenu.is_default && (
        <ScheduleCard screenId={screenId} menu={activeMenu} setMenuSchedule={actions.setMenuSchedule} />
      )}

      <form
        action={actions.updateMenu}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <input type="hidden" name="screen_id" value={screenId} />
        {activeMenu.id && <input type="hidden" name="menu_id" value={activeMenu.id} />}
        <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
          Menu settings
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr]">
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
            <input
              name="name"
              defaultValue={activeMenu.name}
              maxLength={40}
              placeholder="e.g. Default, Breakfast, Lunch"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Heading (shown on TV)</span>
            <input
              name="heading"
              defaultValue={activeMenu.heading ?? ""}
              maxLength={120}
              placeholder="e.g. Bean Culture Menu"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Footer note</span>
            <input
              name="footer_note"
              defaultValue={activeMenu.footer_note ?? ""}
              maxLength={200}
              placeholder="e.g. Prices include GST"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="checkbox"
              name="show_sizes"
              defaultChecked={activeMenu.show_sizes}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            {/* Hidden sibling so unchecking actually saves as false (checkboxes omit themselves when unchecked). */}
            <input type="hidden" name="show_sizes" value="off" />
            <div className="flex-1">
              <div className="text-[0.8125rem] font-semibold text-ink">Show size columns (S / R / L)</div>
              <p className="text-[0.75rem] text-ink-faint">
                Turn off if everything on this menu is a single flat price.
              </p>
            </div>
          </label>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Small label</span>
              <input
                name="size_label_s"
                defaultValue={activeMenu.size_labels[0]}
                maxLength={8}
                className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Regular label</span>
              <input
                name="size_label_r"
                defaultValue={activeMenu.size_labels[1]}
                maxLength={8}
                className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Large label</span>
              <input
                name="size_label_l"
                defaultValue={activeMenu.size_labels[2]}
                maxLength={8}
                className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="submit"
            className="rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
          >
            Save menu settings
          </button>
        </div>
      </form>

      {activeMenu.id && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ColumnCard
            title="Left column"
            columnIndex={0}
            menuId={activeMenu.id}
            sections={leftSections}
            items={items}
            screenId={screenId}
            showSizes={activeMenu.show_sizes}
            sizeLabels={activeMenu.size_labels}
            actions={actions}
          />
          <ColumnCard
            title="Right column"
            columnIndex={1}
            menuId={activeMenu.id}
            sections={rightSections}
            items={items}
            screenId={screenId}
            showSizes={activeMenu.show_sizes}
            sizeLabels={activeMenu.size_labels}
            actions={actions}
          />
        </div>
      )}

      {!activeMenu.id && (
        <div className="rounded-xl border border-dashed border-line/60 bg-surface p-6 text-center text-[0.875rem] text-ink-muted">
          Save menu settings above to create this menu, then sections and items will show up here.
          <div className="mt-3">
            <a
              href={viewerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-surface"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open viewer
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Import from image (AI) ──────────────────────────────────────────────────────────────────
function ImportFromImageCard({
  screenId,
  importMenuFromImage,
}: {
  screenId: string;
  importMenuFromImage: (fd: FormData) => Promise<ImportMenuResult>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ sections: number; items: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function onFile(file: File) {
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      // Phone photos are typically 3-10 MB and would hit Next's server-action body cap. Shrink to
      // 2048px on the longest side as JPEG q=0.9 before uploading — the AI doesn't need more detail
      // than that for menu OCR and the payload fits comfortably.
      let toUpload: Blob = file;
      try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
        if (scale < 1 || file.size > 1_200_000) {
          const w = Math.round(bmp.width * scale);
          const h = Math.round(bmp.height * scale);
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
          const out = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.9));
          if (out) toUpload = out;
        }
      } catch {
        // If the browser can't read the file we fall through and send the original.
      }

      const fd = new FormData();
      fd.set("screen_id", screenId);
      fd.set("image", toUpload, "menu.jpg");
      const result = await importMenuFromImage(fd);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(result.stats);
      router.replace(`/screens/${screenId}/menu?menu=${result.menu_id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (!open) {
    return (
      <div className="rounded-xl border border-dashed border-line/60 bg-surface px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 text-[0.8125rem] font-medium text-ink hover:opacity-80"
        >
          <ScanLine className="h-4 w-4" />
          Import a menu from a photo of a printed menu
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <ScanLine className="h-3.5 w-3.5" />
        Import from photo
      </div>
      <p className="mt-1 text-[0.8125rem] text-ink-muted">
        Snap or upload a photo of your printed menu. The AI reads the sections, items, prices and any
        size columns, then drops them into a new menu tab for you to review and edit. Nothing shows on
        the TV until you set the new menu as the fallback or give it a schedule.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
          {busy ? "Reading the menu…" : "Pick a photo"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={busy}
          className="text-[0.75rem] font-medium text-ink-muted hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
        {busy && (
          <span className="text-[0.75rem] text-ink-faint">
            This can take 20-40 seconds for a full menu — hang tight.
          </span>
        )}
      </div>
      {error && (
        <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[0.8125rem] font-medium text-red-500">
          {error}
        </p>
      )}
      {success && !busy && (
        <p className="mt-3 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-[0.8125rem] font-medium text-green-600 dark:text-green-400">
          Imported {success.sections} section{success.sections === 1 ? "" : "s"} with {success.items} item
          {success.items === 1 ? "" : "s"}. Review the tab now open and tweak anything that came out wrong.
        </p>
      )}
    </div>
  );
}

// ─── Tab bar + Add menu + Delete / Set default row ────────────────────────────────────────────
function MenuTabsBar({
  screenId,
  allMenus,
  activeId,
  viewerUrl,
  actions,
}: {
  screenId: string;
  allMenus: ScreenMenu[];
  activeId: string;
  viewerUrl: string;
  actions: Actions;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        Menus
        <a
          href={viewerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto inline-flex items-center gap-1 text-[0.75rem] font-medium text-ink-muted hover:text-ink"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open viewer
        </a>
      </div>
      <div className="flex flex-wrap gap-2">
        {allMenus.length === 0 && (
          <div className="rounded-lg border border-dashed border-line/60 px-3 py-2 text-[0.8125rem] text-ink-faint">
            No menus yet — save settings below to create the default.
          </div>
        )}
        {allMenus.map((m) => {
          const active = m.id === activeId;
          const schedLabel = scheduleSummary(m);
          return (
            <Link
              key={m.id}
              href={`/screens/${screenId}/menu?menu=${m.id}`}
              className={[
                "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[0.875rem] transition",
                active
                  ? "border-ink bg-canvas font-semibold text-ink shadow-sm"
                  : "border-line bg-canvas text-ink-muted hover:border-ink-muted hover:text-ink",
              ].join(" ")}
            >
              {m.is_default && <Star className="h-3.5 w-3.5" />}
              <span>{m.name}</span>
              {schedLabel && (
                <span className="text-[0.6875rem] text-ink-faint">{schedLabel}</span>
              )}
            </Link>
          );
        })}
        <form action={actions.addMenu}>
          <input type="hidden" name="screen_id" value={screenId} />
          <input type="hidden" name="name" value="New menu" />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line/60 bg-canvas px-3 py-2 text-[0.875rem] font-medium text-ink-muted hover:border-ink-muted hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" />
            Add menu
          </button>
        </form>
      </div>

      {activeId && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <SetDefaultButton
            screenId={screenId}
            menuId={activeId}
            isDefault={allMenus.find((m) => m.id === activeId)?.is_default ?? false}
            setMenuDefault={actions.setMenuDefault}
          />
          <DeleteMenuButton
            screenId={screenId}
            menuId={activeId}
            isDefault={allMenus.find((m) => m.id === activeId)?.is_default ?? false}
            deleteMenu={actions.deleteMenu}
          />
        </div>
      )}
    </div>
  );
}

function scheduleSummary(m: ScreenMenu): string {
  if (m.is_default) return "fallback";
  const parts: string[] = [];
  if (m.active_start_min !== null && m.active_end_min !== null) {
    parts.push(`${minuteToClock(m.active_start_min)}–${minuteToClock(m.active_end_min)}`);
  } else {
    parts.push("No time set");
  }
  if (m.active_days !== null) parts.push(dowBitmapLabel(m.active_days));
  return parts.join(" · ");
}

function SetDefaultButton({
  screenId,
  menuId,
  isDefault,
  setMenuDefault,
}: {
  screenId: string;
  menuId: string;
  isDefault: boolean;
  setMenuDefault: (fd: FormData) => Promise<void>;
}) {
  if (isDefault) {
    return (
      <span className="inline-flex items-center gap-1 text-[0.75rem] text-ink-faint">
        <Star className="h-3.5 w-3.5" />
        This is the fallback menu
      </span>
    );
  }
  return (
    <form action={setMenuDefault}>
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="menu_id" value={menuId} />
      <button
        type="submit"
        className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.75rem] font-medium text-ink hover:bg-surface"
      >
        <Star className="h-3.5 w-3.5" />
        Set as fallback
      </button>
    </form>
  );
}

function DeleteMenuButton({
  screenId,
  menuId,
  isDefault,
  deleteMenu,
}: {
  screenId: string;
  menuId: string;
  isDefault: boolean;
  deleteMenu: (fd: FormData) => Promise<void>;
}) {
  const warning = isDefault
    ? "Delete the FALLBACK menu and all its sections/items? If there are scheduled menus they'll keep working at their scheduled times, but nothing will show between them."
    : "Delete this menu and all its sections/items?";
  return (
    <form
      action={deleteMenu}
      onSubmit={(e) => {
        if (!confirm(warning)) e.preventDefault();
      }}
    >
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="menu_id" value={menuId} />
      <button
        type="submit"
        className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-canvas px-2.5 py-1.5 text-[0.75rem] font-medium text-red-500/90 hover:bg-red-500/10"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {isDefault ? "Delete fallback" : "Delete menu"}
      </button>
    </form>
  );
}

// ─── Schedule card ───────────────────────────────────────────────────────────────────────────────
function ScheduleCard({
  screenId,
  menu,
  setMenuSchedule,
}: {
  screenId: string;
  menu: ScreenMenu;
  setMenuSchedule: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={setMenuSchedule} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="menu_id" value={menu.id} />
      <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <CalendarClock className="h-3.5 w-3.5" />
        When should this menu show?
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        The TV picks this menu when the current time (in the screen's timezone) is in this window
        and today's day of the week is ticked. If nothing matches, the fallback menu shows.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Start time</span>
          <input
            name="start_clock"
            defaultValue={menu.active_start_min !== null ? minuteToClock(menu.active_start_min) : ""}
            placeholder="e.g. 7am or 07:00"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">End time</span>
          <input
            name="end_clock"
            defaultValue={menu.active_end_min !== null ? minuteToClock(menu.active_end_min) : ""}
            placeholder="e.g. 11am or 11:00"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
        </label>
      </div>
      <div className="mt-3">
        <div className="mb-1 text-[0.75rem] font-medium text-ink-muted">Days of the week</div>
        <div className="flex flex-wrap gap-2">
          {DOW_LABELS.map((lbl, i) => {
            const checked = (menu.active_days ?? 0) !== 0 ? !!((menu.active_days ?? 0) & (1 << i)) : true;
            return (
              <label
                key={i}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.8125rem] text-ink"
              >
                <input type="checkbox" name={`dow_${i}`} defaultChecked={checked} className="h-3.5 w-3.5 accent-ink" />
                {lbl}
              </label>
            );
          })}
        </div>
      </div>

      {/* Holiday rule — radio group so mutually exclusive by construction. */}
      <div className="mt-3">
        <div className="mb-1 text-[0.75rem] font-medium text-ink-muted">Public holidays</div>
        <div className="grid gap-2 sm:grid-cols-3">
          <HolidayRuleRadio
            value="normal"
            defaultChecked={!menu.respect_holidays && !menu.holidays_only}
            label="Normal — run same as any day"
          />
          <HolidayRuleRadio
            value="respect"
            defaultChecked={menu.respect_holidays}
            label="Skip on public holidays"
          />
          <HolidayRuleRadio
            value="only"
            defaultChecked={menu.holidays_only}
            label="Only show on public holidays"
          />
        </div>
        <p className="mt-2 text-[0.6875rem] text-ink-faint">
          Holiday dates come from the roster module's public holidays table — they'll be honoured automatically.
        </p>
      </div>

      <div className="mt-4">
        <button
          type="submit"
          className="rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90"
        >
          Save schedule
        </button>
      </div>
    </form>
  );
}

function HolidayRuleRadio({
  value,
  defaultChecked,
  label,
}: {
  value: "normal" | "respect" | "only";
  defaultChecked: boolean;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md border border-line bg-canvas px-3 py-2">
      <input
        type="radio"
        name="holiday_rule"
        value={value}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 accent-ink"
      />
      <span className="text-[0.8125rem] text-ink">{label}</span>
    </label>
  );
}

// ─── Section / item editing (unchanged shape from Phase 1 but menu_id-aware) ──────────────────
function ColumnCard({
  title,
  columnIndex,
  menuId,
  sections,
  items,
  screenId,
  showSizes,
  sizeLabels,
  actions,
}: {
  title: string;
  columnIndex: 0 | 1;
  menuId: string;
  sections: MenuSection[];
  items: MenuItem[];
  screenId: string;
  showSizes: boolean;
  sizeLabels: ScreenMenu["size_labels"];
  actions: Actions;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-ink-muted">
          {title}
        </div>
        <form action={actions.addMenuSection}>
          <input type="hidden" name="screen_id" value={screenId} />
          <input type="hidden" name="menu_id" value={menuId} />
          <input type="hidden" name="column_index" value={String(columnIndex)} />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.75rem] font-semibold text-ink hover:bg-surface"
          >
            <Plus className="h-3.5 w-3.5" />
            Add section
          </button>
        </form>
      </div>
      {sections.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line/60 px-3 py-6 text-center text-[0.8125rem] text-ink-faint">
          No sections yet. Add one — e.g. "Espresso", "Filter", "Food".
        </div>
      ) : (
        <SortableFormList
          items={sections}
          action={actions.reorderMenuSections}
          hiddenFields={{ screen_id: screenId }}
          className="grid gap-3"
        >
          {(section, idx, handle) => (
            <SectionCard
              section={section}
              items={items.filter((i) => i.section_id === section.id)}
              screenId={screenId}
              isFirst={idx === 0}
              isLast={idx === sections.length - 1}
              showSizes={showSizes}
              sizeLabels={sizeLabels}
              actions={actions}
              dragHandle={handle}
            />
          )}
        </SortableFormList>
      )}
    </div>
  );
}

function SectionCard({
  section,
  items,
  screenId,
  isFirst,
  isLast,
  showSizes,
  sizeLabels,
  actions,
  dragHandle,
}: {
  section: MenuSection;
  items: MenuItem[];
  screenId: string;
  isFirst: boolean;
  isLast: boolean;
  showSizes: boolean;
  sizeLabels: ScreenMenu["size_labels"];
  actions: Actions;
  dragHandle: DragHandleProps;
}) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      {/* Save form — just the title + subtitle + save button. Move/delete are separate forms below
          so we don't nest <form> elements (nested forms are invalid HTML — the browser strips the
          inner ones and every button ends up submitting the outer form, so delete did nothing). */}
      <form action={actions.updateMenuSection} className="grid gap-2">
        <input type="hidden" name="id" value={section.id} />
        <input type="hidden" name="screen_id" value={screenId} />
        <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto]">
          <SortableHandle dragHandleProps={dragHandle} />
          <input
            name="title"
            defaultValue={section.title}
            placeholder="Section title"
            maxLength={80}
            className="rounded-md border border-line bg-surface px-3 py-2 text-[0.9375rem] font-semibold text-ink focus:border-ink focus:outline-none"
          />
          <button type="submit" className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[0.75rem] font-medium text-ink hover:bg-canvas">
            Save
          </button>
        </div>
        <input
          name="subtitle"
          defaultValue={section.subtitle ?? ""}
          placeholder="Subtitle (optional, e.g. 'single origin filters')"
          maxLength={160}
          className="rounded-md border border-line bg-surface px-3 py-1.5 text-[0.8125rem] italic text-ink-muted placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </form>

      {/* Sibling action bar (separate forms, not nested) */}
      <div className="mt-2 flex items-center justify-end gap-1">
        <SectionMoveButton screenId={screenId} id={section.id} direction="up" disabled={isFirst} action={actions.moveMenuSection} />
        <SectionMoveButton screenId={screenId} id={section.id} direction="down" disabled={isLast} action={actions.moveMenuSection} />
        <DeleteSectionButton screenId={screenId} id={section.id} action={actions.deleteMenuSection} />
      </div>

      <div className="mt-3 grid gap-2">
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed border-line/60 px-3 py-4 text-center text-[0.75rem] text-ink-faint">
            No items yet.
          </div>
        ) : (
          <SortableFormList
            items={items}
            action={actions.reorderMenuItems}
            hiddenFields={{ screen_id: screenId }}
            className="grid gap-2"
          >
            {(item, idx, handle) => (
              <ItemRow
                item={item}
                screenId={screenId}
                isFirst={idx === 0}
                isLast={idx === items.length - 1}
                showSizes={showSizes}
                sizeLabels={sizeLabels}
                actions={actions}
                dragHandle={handle}
              />
            )}
          </SortableFormList>
        )}
        <form action={actions.addMenuItem}>
          <input type="hidden" name="screen_id" value={screenId} />
          <input type="hidden" name="section_id" value={section.id} />
          <button
            type="submit"
            className="mt-1 inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-[0.75rem] font-semibold text-ink hover:bg-canvas"
          >
            <Plus className="h-3.5 w-3.5" />
            Add item
          </button>
        </form>
      </div>
    </div>
  );
}

function SectionMoveButton({
  screenId,
  id,
  direction,
  disabled,
  action,
}: {
  screenId: string;
  id: string;
  direction: "up" | "down";
  disabled: boolean;
  action: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex items-center gap-1 rounded-md border border-line bg-surface p-1.5 text-ink-muted hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        title={`Move ${direction}`}
      >
        {direction === "up" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
      </button>
    </form>
  );
}

function DeleteSectionButton({
  screenId,
  id,
  action,
}: {
  screenId: string;
  id: string;
  action: (fd: FormData) => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Delete this section and all its items?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-surface p-1.5 text-red-500/90 hover:bg-red-500/10"
        title="Delete section"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}

function ItemRow({
  item,
  screenId,
  isFirst,
  isLast,
  showSizes,
  sizeLabels,
  actions,
  dragHandle,
}: {
  item: MenuItem;
  screenId: string;
  isFirst: boolean;
  isLast: boolean;
  showSizes: boolean;
  sizeLabels: ScreenMenu["size_labels"];
  actions: Actions;
  dragHandle: DragHandleProps;
}) {
  const [isPending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(false);

  const flagsLabel: string[] = [];
  if (item.is_featured) flagsLabel.push("Featured");
  if (item.is_sold_out) flagsLabel.push("Sold out");

  return (
    <div className="rounded-md border border-line bg-surface p-2.5">
      <div className="flex items-center gap-2">
        <SortableHandle dragHandleProps={dragHandle} />
        <button type="button" onClick={() => setExpanded((v) => !v)} className="flex-1 text-left">
          <div className="flex items-center gap-2">
            <span className="text-[0.9375rem] font-semibold text-ink">
              {item.name || <span className="italic text-ink-faint">Untitled item</span>}
            </span>
            {flagsLabel.map((f) => (
              <span
                key={f}
                className={
                  f === "Sold out"
                    ? "rounded-sm border border-red-500/40 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-red-500"
                    : "rounded-sm bg-amber-500/20 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400"
                }
              >
                {f}
              </span>
            ))}
          </div>
          {item.subtitle && <div className="text-[0.75rem] italic text-ink-faint">{item.subtitle}</div>}
          <div className="mt-0.5 text-[0.75rem] text-ink-muted">
            {renderPriceSummary(item, showSizes, sizeLabels)}
          </div>
        </button>
        <div className="flex items-center gap-1">
          <SectionMoveButton screenId={screenId} id={item.id} direction="up" disabled={isFirst} action={actions.moveMenuItem} />
          <SectionMoveButton screenId={screenId} id={item.id} direction="down" disabled={isLast} action={actions.moveMenuItem} />
          <DeleteItemButton screenId={screenId} id={item.id} action={actions.deleteMenuItem} />
        </div>
      </div>

      {expanded && (
        <form
          action={(fd) => startTransition(() => void actions.updateMenuItem(fd))}
          className="mt-3 grid gap-2 border-t border-line pt-3"
        >
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="screen_id" value={screenId} />

          <label className="grid gap-1">
            <span className="text-[0.6875rem] font-medium text-ink-faint">Name</span>
            <input
              name="name"
              defaultValue={item.name}
              maxLength={120}
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-[0.6875rem] font-medium text-ink-faint">Subtitle / notes</span>
            <input
              name="subtitle"
              defaultValue={item.subtitle ?? ""}
              maxLength={160}
              placeholder="e.g. 'with oat milk' or 'contains nuts'"
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.8125rem] italic text-ink focus:border-ink focus:outline-none"
            />
          </label>

          {showSizes ? (
            <div className="grid grid-cols-3 gap-2">
              <PriceInput name="price_small" label={sizeLabels[0]} defaultValue={item.price_small} />
              <PriceInput name="price_regular" label={sizeLabels[1]} defaultValue={item.price_regular} />
              <PriceInput name="price_large" label={sizeLabels[2]} defaultValue={item.price_large} />
            </div>
          ) : null}
          <PriceInput
            name="flat_price"
            label={showSizes ? "Flat price (overrides sizes if filled)" : "Price"}
            defaultValue={item.flat_price}
          />

          <div className="mt-1 flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" name="is_featured" defaultChecked={item.is_featured} className="h-4 w-4 accent-ink" />
              <input type="hidden" name="is_featured" value="off" />
              <span className="text-[0.8125rem] text-ink">Featured</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" name="is_sold_out" defaultChecked={item.is_sold_out} className="h-4 w-4 accent-ink" />
              <input type="hidden" name="is_sold_out" value="off" />
              <span className="text-[0.8125rem] text-ink">Sold out</span>
            </label>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-md bg-ink px-3 py-1.5 text-[0.8125rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
            >
              {isPending ? "Saving…" : "Save item"}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="text-[0.75rem] text-ink-muted hover:text-ink"
            >
              Collapse
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function PriceInput({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: number | null;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-[0.6875rem] font-medium text-ink-faint">{label}</span>
      <input
        name={name}
        type="text"
        inputMode="decimal"
        defaultValue={defaultValue === null ? "" : defaultValue.toString()}
        placeholder="—"
        className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
      />
    </label>
  );
}

function DeleteItemButton({
  screenId,
  id,
  action,
}: {
  screenId: string;
  id: string;
  action: (fd: FormData) => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Delete this item?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-surface p-1.5 text-red-500/90 hover:bg-red-500/10"
        title="Delete item"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}

function renderPriceSummary(
  item: MenuItem,
  showSizes: boolean,
  labels: ScreenMenu["size_labels"],
): string {
  const parts: string[] = [];
  if (item.flat_price !== null) parts.push(formatPrice(item.flat_price));
  if (showSizes) {
    const sizes: string[] = [];
    if (item.price_small !== null) sizes.push(`${labels[0]} ${formatPrice(item.price_small)}`);
    if (item.price_regular !== null) sizes.push(`${labels[1]} ${formatPrice(item.price_regular)}`);
    if (item.price_large !== null) sizes.push(`${labels[2]} ${formatPrice(item.price_large)}`);
    if (sizes.length > 0) parts.push(sizes.join(" · "));
  }
  return parts.length > 0 ? parts.join("  ·  ") : "No prices set";
}
