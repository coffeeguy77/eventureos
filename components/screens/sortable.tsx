"use client";

import {
  cloneElement,
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { GripVertical } from "lucide-react";

/**
 * A pointer-events-based sortable list. Wraps a list of children (each keyed by a stable id) and
 * provides drag reorder on both desktop (mouse) and phone (touch). On drop, calls `onReorder` with
 * the new id order; the parent then submits a server action.
 *
 * Design notes:
 *  • Uses Pointer Events so desktop + touch are one code path.
 *  • The drag handle is a <SortableHandle /> button inside each child — picking up a card only works
 *    when the pointer starts on the handle (so clicking into a text input still works normally).
 *  • Visual: the dragged item moves with the pointer as a ghost; the list items shift up/down via
 *    CSS transforms to open a slot where the drag will drop. No layout thrashing.
 *  • Works inside a scrollable parent — scroll-snap not implemented (not needed for short lists).
 */

type Item = { id: string };

export function SortableList<T extends Item>({
  items,
  onReorder,
  children,
  className,
}: {
  items: T[];
  onReorder: (orderedIds: string[]) => void;
  children: (item: T, index: number, dragHandleProps: DragHandleProps) => React.ReactNode;
  className?: string;
}) {
  // Stable dnd state, not routed through React — we only re-render when hoverIndex or dragId changes.
  const dragIdRef = useRef<string | null>(null);
  const startYRef = useRef(0);
  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const [offset, setOffset] = useState(0);

  const dragIndex = dragId ? items.findIndex((it) => it.id === dragId) : -1;

  const onPointerMove = useCallback(
    (ev: PointerEvent) => {
      if (!dragIdRef.current) return;
      const dy = ev.clientY - startYRef.current;
      setOffset(dy);

      // Figure out which index the pointer is currently hovering by measuring each item's midpoint.
      let newHover: number | null = null;
      for (const [id, el] of itemRefs.current.entries()) {
        if (id === dragIdRef.current) continue;
        const rect = el.getBoundingClientRect();
        if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
          newHover = items.findIndex((it) => it.id === id);
          break;
        }
      }
      setHoverIndex(newHover);
    },
    [items],
  );

  const onPointerUp = useCallback(() => {
    const id = dragIdRef.current;
    if (!id) return;
    const from = items.findIndex((it) => it.id === id);
    const to = hoverIndex ?? from;
    dragIdRef.current = null;
    setDragId(null);
    setHoverIndex(null);
    setOffset(0);

    if (from >= 0 && to >= 0 && from !== to) {
      const next = items.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorder(next.map((it) => it.id));
    }
  }, [hoverIndex, items, onReorder]);

  useEffect(() => {
    if (!dragId) return;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [dragId, onPointerMove, onPointerUp]);

  function beginDrag(id: string, clientY: number) {
    dragIdRef.current = id;
    startYRef.current = clientY;
    setDragId(id);
    setHoverIndex(items.findIndex((it) => it.id === id));
    setOffset(0);
  }

  return (
    <ul className={className} style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {items.map((item, idx) => {
        const isDragging = item.id === dragId;
        // Items above the drag position shift down; below shifts up — to open the slot.
        let shift = 0;
        if (dragId && !isDragging && hoverIndex !== null && dragIndex !== -1) {
          if (hoverIndex > dragIndex && idx > dragIndex && idx <= hoverIndex) shift = -1;
          if (hoverIndex < dragIndex && idx < dragIndex && idx >= hoverIndex) shift = 1;
        }
        return (
          <li
            key={item.id}
            ref={(el) => {
              if (el) itemRefs.current.set(item.id, el);
              else itemRefs.current.delete(item.id);
            }}
            style={{
              position: "relative",
              transform: isDragging
                ? `translateY(${offset}px)`
                : shift !== 0
                  ? `translateY(${shift * 100}%)`
                  : undefined,
              transition: isDragging ? "none" : "transform 220ms cubic-bezier(.2,.8,.2,1)",
              zIndex: isDragging ? 2 : 0,
              opacity: isDragging ? 0.92 : 1,
              touchAction: "pan-y",
              marginBottom: 8,
            }}
          >
            {children(item, idx, {
              onPointerDown: (ev) => {
                // Only begin drag on primary button (or any touch/pen).
                if (ev.button !== undefined && ev.button !== 0) return;
                ev.preventDefault();
                // Capture so the pointer keeps firing events to window, not the handle button.
                try {
                  (ev.currentTarget as HTMLElement).releasePointerCapture?.(ev.pointerId);
                } catch {
                  /* ignore */
                }
                beginDrag(item.id, ev.clientY);
              },
              "aria-grabbed": isDragging,
              title: "Drag to reorder",
            })}
          </li>
        );
      })}
    </ul>
  );
}

export type DragHandleProps = {
  onPointerDown: (ev: React.PointerEvent<HTMLElement>) => void;
  "aria-grabbed"?: boolean;
  title?: string;
};

/** Visual handle — paired with `{...dragHandleProps}` on a button to make it the drag grab point. */
export function SortableHandle({
  dragHandleProps,
  className,
}: {
  dragHandleProps: DragHandleProps;
  className?: string;
}) {
  return (
    <button
      type="button"
      {...dragHandleProps}
      className={
        className ??
        "inline-flex cursor-grab touch-none items-center justify-center rounded-md border border-line bg-canvas p-1.5 text-ink-faint hover:text-ink active:cursor-grabbing"
      }
    >
      <GripVertical className="h-3.5 w-3.5" />
    </button>
  );
}

/**
 * A minimal wrapper that submits a hidden <form> with `ordered_ids` entries whenever a reorder
 * fires. Children render the list body; pass the parent-level hidden fields (screen_id, menu_id).
 */
export function SortableFormList<T extends Item>({
  items,
  action,
  hiddenFields,
  children,
  className,
}: {
  items: T[];
  action: (fd: FormData) => Promise<void>;
  hiddenFields: Record<string, string>;
  children: (item: T, index: number, dragHandleProps: DragHandleProps) => React.ReactNode;
  className?: string;
}) {
  const onReorder = (orderedIds: string[]) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(hiddenFields)) fd.append(k, v);
    for (const id of orderedIds) fd.append("ordered_ids", id);
    void action(fd);
  };
  return (
    <SortableList items={items} onReorder={onReorder} className={className}>
      {children}
    </SortableList>
  );
}

/** Sometimes handy — an invisible helper for keeping ts strict happy on omitted children. */
export function _unused(el: ReactElement) {
  return Children.toArray([cloneElement(el)]);
}
