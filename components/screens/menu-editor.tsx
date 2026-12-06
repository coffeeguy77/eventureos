"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import type { MenuItem, MenuSection, ScreenMenu } from "@/lib/screens/menu";
import { formatPrice } from "@/lib/screens/menu";

type Orientation = "landscape" | "portrait";

type Actions = {
  updateMenu: (fd: FormData) => Promise<void>;
  addMenuSection: (fd: FormData) => Promise<void>;
  updateMenuSection: (fd: FormData) => Promise<void>;
  moveMenuSection: (fd: FormData) => Promise<void>;
  deleteMenuSection: (fd: FormData) => Promise<void>;
  addMenuItem: (fd: FormData) => Promise<void>;
  updateMenuItem: (fd: FormData) => Promise<void>;
  moveMenuItem: (fd: FormData) => Promise<void>;
  deleteMenuItem: (fd: FormData) => Promise<void>;
};

/**
 * Menu editor UI. Phone-first: a top settings card (heading, footer note, size column labels), then
 * two column slots (left/right), each a stack of sections, each with its items. Everything saves on
 * blur / click. No modal dialogs — the whole thing is one long scroll.
 */
export function MenuEditor({
  screenId,
  orientation,
  viewerUrl,
  menu,
  sections,
  items,
  actions,
}: {
  screenId: string;
  orientation: Orientation;
  viewerUrl: string;
  menu: ScreenMenu;
  sections: MenuSection[];
  items: MenuItem[];
  actions: Actions;
}) {
  const leftSections = sections.filter((s) => s.column_index === 0);
  const rightSections = sections.filter((s) => s.column_index === 1);
  void orientation;

  return (
    <div className="grid gap-5">
      {/* Top-of-menu settings */}
      <form
        action={actions.updateMenu}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <input type="hidden" name="screen_id" value={screenId} />
        <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
          Menu settings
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
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Heading (optional)</span>
            <input
              name="heading"
              defaultValue={menu.heading ?? ""}
              maxLength={120}
              placeholder="e.g. Bean Culture Menu"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Footer note (optional)</span>
            <input
              name="footer_note"
              defaultValue={menu.footer_note ?? ""}
              maxLength={200}
              placeholder="e.g. Prices include GST · 10% surcharge on public holidays"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="checkbox"
              name="show_sizes"
              defaultChecked={menu.show_sizes}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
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
                defaultValue={menu.size_labels[0]}
                maxLength={8}
                className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Regular label</span>
              <input
                name="size_label_r"
                defaultValue={menu.size_labels[1]}
                maxLength={8}
                className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Large label</span>
              <input
                name="size_label_l"
                defaultValue={menu.size_labels[2]}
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

      {/* Column grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ColumnCard
          title="Left column"
          columnIndex={0}
          sections={leftSections}
          items={items}
          screenId={screenId}
          showSizes={menu.show_sizes}
          sizeLabels={menu.size_labels}
          actions={actions}
        />
        <ColumnCard
          title="Right column"
          columnIndex={1}
          sections={rightSections}
          items={items}
          screenId={screenId}
          showSizes={menu.show_sizes}
          sizeLabels={menu.size_labels}
          actions={actions}
        />
      </div>
    </div>
  );
}

function ColumnCard({
  title,
  columnIndex,
  sections,
  items,
  screenId,
  showSizes,
  sizeLabels,
  actions,
}: {
  title: string;
  columnIndex: 0 | 1;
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
        <div className="grid gap-3">
          {sections.map((section, idx) => (
            <SectionCard
              key={section.id}
              section={section}
              items={items.filter((i) => i.section_id === section.id)}
              screenId={screenId}
              isFirst={idx === 0}
              isLast={idx === sections.length - 1}
              showSizes={showSizes}
              sizeLabels={sizeLabels}
              actions={actions}
            />
          ))}
        </div>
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
}: {
  section: MenuSection;
  items: MenuItem[];
  screenId: string;
  isFirst: boolean;
  isLast: boolean;
  showSizes: boolean;
  sizeLabels: ScreenMenu["size_labels"];
  actions: Actions;
}) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      {/* Section header */}
      <form action={actions.updateMenuSection} className="grid gap-2">
        <input type="hidden" name="id" value={section.id} />
        <input type="hidden" name="screen_id" value={screenId} />
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            name="title"
            defaultValue={section.title}
            placeholder="Section title"
            maxLength={80}
            className="rounded-md border border-line bg-surface px-3 py-2 text-[0.9375rem] font-semibold text-ink focus:border-ink focus:outline-none"
          />
          <div className="flex items-center gap-1">
            <SectionMoveButton
              screenId={screenId}
              id={section.id}
              direction="up"
              disabled={isFirst}
              action={actions.moveMenuSection}
            />
            <SectionMoveButton
              screenId={screenId}
              id={section.id}
              direction="down"
              disabled={isLast}
              action={actions.moveMenuSection}
            />
            <button
              type="submit"
              className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[0.75rem] font-medium text-ink hover:bg-canvas"
            >
              Save
            </button>
            <DeleteSectionButton screenId={screenId} id={section.id} action={actions.deleteMenuSection} />
          </div>
        </div>
        <input
          name="subtitle"
          defaultValue={section.subtitle ?? ""}
          placeholder="Subtitle (optional, e.g. 'single origin filters')"
          maxLength={160}
          className="rounded-md border border-line bg-surface px-3 py-1.5 text-[0.8125rem] italic text-ink-muted placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </form>

      {/* Items */}
      <div className="mt-3 grid gap-2">
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed border-line/60 px-3 py-4 text-center text-[0.75rem] text-ink-faint">
            No items yet.
          </div>
        ) : (
          items.map((item, idx) => (
            <ItemRow
              key={item.id}
              item={item}
              screenId={screenId}
              isFirst={idx === 0}
              isLast={idx === items.length - 1}
              showSizes={showSizes}
              sizeLabels={sizeLabels}
              actions={actions}
            />
          ))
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
}: {
  item: MenuItem;
  screenId: string;
  isFirst: boolean;
  isLast: boolean;
  showSizes: boolean;
  sizeLabels: ScreenMenu["size_labels"];
  actions: Actions;
}) {
  const [isPending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(false);

  const flagsLabel: string[] = [];
  if (item.is_featured) flagsLabel.push("Featured");
  if (item.is_sold_out) flagsLabel.push("Sold out");

  return (
    <div className="rounded-md border border-line bg-surface p-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 text-left"
        >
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
          {item.subtitle && (
            <div className="text-[0.75rem] italic text-ink-faint">{item.subtitle}</div>
          )}
          <div className="mt-0.5 text-[0.75rem] text-ink-muted">
            {renderPriceSummary(item, showSizes, sizeLabels)}
          </div>
        </button>
        <div className="flex items-center gap-1">
          <SectionMoveButton
            screenId={screenId}
            id={item.id}
            direction="up"
            disabled={isFirst}
            action={actions.moveMenuItem}
          />
          <SectionMoveButton
            screenId={screenId}
            id={item.id}
            direction="down"
            disabled={isLast}
            action={actions.moveMenuItem}
          />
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
              <input
                type="checkbox"
                name="is_featured"
                defaultChecked={item.is_featured}
                className="h-4 w-4 accent-ink"
              />
              <span className="text-[0.8125rem] text-ink">Featured</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                name="is_sold_out"
                defaultChecked={item.is_sold_out}
                className="h-4 w-4 accent-ink"
              />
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
