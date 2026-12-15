import { type FocusEvent, type KeyboardEvent, useCallback, useMemo, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import { type FlatJsonTreeRow, isPathCollapsed } from './buildJsonTree';

/**
 * The tree's keyboard model, the APG treegrid pattern: one Tab stop for the
 * whole tree, arrows between rows and across a row's controls.
 */

/** The cells every row renders, in reading order. Up/Down keeps focus in the same one. */
export type TreeGridCell = 'name' | 'value' | 'actions' | 'detail';

/** Marks an open editor, which owns its arrow keys. */
const EDITOR_ATTR = 'data-json-tree-editor';
/** Set on a control the tree took out of the Tab order, holding the tabindex to restore. */
const MANAGED_ATTR = 'data-json-tree-tabindex';

const ROW_SELECTOR = '[role="row"]';
const CONTROL_SELECTOR =
  'button, a[href], input, select, textarea, [contenteditable="true"], [tabindex]:not([role="gridcell"])';
// Arrow keys move a caret or pick a value in these, so the tree leaves them alone.
const TEXT_ENTRY_SELECTOR = `input, textarea, select, [contenteditable="true"], [${EDITOR_ATTR}]`;
const HANDLED_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'PageDown',
  'PageUp',
  'Home',
  'End',
  'Enter',
]);
const PAGE_SIZE = 10;

/** How long a revealed row stays highlighted, fading out over the end. */
const REVEAL_HIGHLIGHT_MS = 1500;
// The brand tint at 15%, held, then eased back to the row's own background (the implicit end frame).
const REVEAL_TINT = 'color-mix(in oklab, var(--brand) 15%, transparent)';
const REVEAL_KEYFRAMES: Keyframe[] = [
  { backgroundColor: REVEAL_TINT },
  { backgroundColor: REVEAL_TINT, offset: 0.6 },
];

/** Scrolls a row into view and briefly highlights it. */
function revealRow(row: HTMLElement) {
  row.scrollIntoView?.({ block: 'nearest' });
  row.animate?.(REVEAL_KEYFRAMES, { duration: REVEAL_HIGHLIGHT_MS, easing: 'ease-out' });
}

function isNavigable(element: HTMLElement): boolean {
  return (
    !element.hasAttribute('disabled') && !element.closest(`[${EDITOR_ATTR}], [aria-hidden="true"]`)
  );
}

function cellsOf(row: HTMLElement): HTMLElement[] {
  return Array.from(row.querySelectorAll<HTMLElement>('[role="gridcell"]'));
}

/** A cell's arrow-key stops: its controls, or the cell itself when it holds only text. */
function stopsOf(cell: HTMLElement): HTMLElement[] {
  const controls = Array.from(cell.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)).filter(
    isNavigable
  );
  if (controls.length > 0) return controls;
  return cell.textContent?.trim() ? [cell] : [];
}

function rowStops(row: HTMLElement): HTMLElement[] {
  return cellsOf(row).flatMap(stopsOf);
}

function cellNameOf(element: Element): TreeGridCell | undefined {
  return element.closest<HTMLElement>('[role="gridcell"]')?.dataset.cell as
    | TreeGridCell
    | undefined;
}

/** Focuses the first stop of `cell` in the row, or the row itself when the cell has none. */
function focusInRow(row: HTMLElement, cell: TreeGridCell | undefined) {
  const target = cell ? cellsOf(row).find((c) => c.dataset.cell === cell) : undefined;
  const stop = target ? stopsOf(target)[0] : undefined;
  (stop ?? row).focus();
}

/**
 * Puts a row's controls in or out of the Tab order: only the Tab stop row's are
 * tabbable, so Tab walks that row and then leaves the tree. Applied to the DOM
 * rather than through props because consumer cells and actions bring their own
 * controls. Each control's own tabindex is kept and restored.
 */
function syncRowTabOrder(row: HTMLElement, tabbable: boolean) {
  for (const control of row.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)) {
    const saved = control.getAttribute(MANAGED_ATTR);
    if (tabbable) {
      if (saved === null) continue;
      if (saved === '') control.removeAttribute('tabindex');
      else control.setAttribute('tabindex', saved);
      control.removeAttribute(MANAGED_ATTR);
    } else if (saved === null) {
      control.setAttribute(MANAGED_ATTR, control.getAttribute('tabindex') ?? '');
      control.setAttribute('tabindex', '-1');
    }
  }
}

/**
 * Paths of the ancestors of the row at `index`, nearest first, read from the rows above it so
 * they carry the tree's base path, which a node's segments leave out.
 */
function ancestorPathsAt(rows: FlatJsonTreeRow[], index: number): string[] {
  const paths: string[] = [];
  let depth = rows[index]?.depth ?? 0;
  for (let at = index - 1; at >= 0 && depth > 0; at -= 1) {
    const row = rows[at]!;
    if (row.depth >= depth) continue;
    paths.push(row.node.path);
    depth = row.depth;
  }
  return paths;
}

/** Where a row sits, for when it leaves the view. */
interface ActiveRow {
  path: string;
  /** Its ancestors' paths, nearest first. */
  ancestors: string[];
}

/** Rows that can expand: a container with at least one child row to show. */
export function isParentRow(row: FlatJsonTreeRow): boolean {
  return !!row.node.children?.length;
}

/** The leaf editors (inline and wrapped) and the JSON editor, which can be open at once. */
type EditorKind = 'leaf' | 'json';

interface PendingFocus {
  path: string;
  cell: TreeGridCell | undefined;
  /** Preferred over `cell` while it is still in the row. */
  opener?: Element | null;
}

/** Where Up, Down, or Left would take focus out of the tree. */
export type JsonTreeNavigateEdge = 'before' | 'after' | 'parent';

export interface UseTreeGridOptions {
  rows: FlatJsonTreeRow[];
  indexByPath: Map<string, number>;
  collapsed: Record<string, boolean>;
  /** Undefined when the host fixes expansion. */
  toggle?: (path: string) => void;
  /** False while a host's own roving Tab stop sits outside the tree. */
  tabbable?: boolean;
  onNavigateOut?: (edge: JsonTreeNavigateEdge) => void;
}

/**
 * Focus and keyboard state for the grid: which row holds the Tab stop, the Tab
 * order that follows it, arrow-key moves, and putting focus back when an editor
 * closes or the focused row leaves the view.
 */
export function useTreeGrid({
  rows,
  indexByPath,
  collapsed,
  toggle,
  tabbable = true,
  onNavigateOut,
}: UseTreeGridOptions) {
  // State, not a ref: the effects below subscribe to the element itself.
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  // Mounted row elements by path, registered by the rows themselves. Each tree keeps its own,
  // so a tree rendered in another tree's cell never has its rows or keys taken by the outer one.
  const rowElementsRef = useRef(new Map<string, HTMLElement>());
  const registerRow = useCallback((path: string, element: HTMLElement | null) => {
    if (element) rowElementsRef.current.set(path, element);
    else rowElementsRef.current.delete(path);
  }, []);
  const findRow = (path: string) => rowElementsRef.current.get(path);
  const isOwnRow = (row: HTMLElement) =>
    row.dataset.path !== undefined && rowElementsRef.current.get(row.dataset.path) === row;
  // The row last focused or made the Tab stop.
  const [active, setActive] = useState<ActiveRow | null>(null);
  const activeAt = (index: number): ActiveRow => ({
    path: rows[index]!.node.path,
    ancestors: ancestorPathsAt(rows, index),
  });
  // The row holding focus, which a virtualized tree keeps mounted while the Tab stop moves away.
  const [focusedPath, setFocusedPath] = useState<string | null>(null);

  // Where the active row last sat, for when it is removed.
  const activeIndexRef = useRef(0);
  // The row holding the Tab stop. When the focused row is collapsed away, the stop moves
  // to that collapsed ancestor. When it is removed or filtered away, the row now at its
  // position takes it (the next one, after a delete), else the last row.
  const activePath = useMemo(() => {
    if (active && indexByPath.has(active.path)) return active.path;
    const ancestor = active?.ancestors.find((path) => indexByPath.has(path));
    if (ancestor && isPathCollapsed(collapsed, ancestor)) return ancestor;
    const index = Math.min(activeIndexRef.current, rows.length - 1);
    return rows[index]?.node.path ?? null;
  }, [active, indexByPath, rows, collapsed]);
  const tabStopPath = tabbable ? activePath : null;

  // Focus to place after the next commit, once the row it targets is mounted.
  const pendingFocusRef = useRef<PendingFocus | null>(null);
  // A row to reveal after the next commit, once activating it has pinned it in a virtualized tree.
  const pendingRevealRef = useRef<string | null>(null);
  // Where each open editor came from, to put focus back when it closes.
  const openEditorsRef = useRef<Partial<Record<EditorKind, Required<PendingFocus>>>>({});
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const tabStopPathRef = useRef(tabStopPath);
  const syncedPathRef = useRef<string | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (activePath !== null) activeIndexRef.current = indexByPath.get(activePath)!;
  });

  // A Tab stop move touches only the two rows it moves between.
  useIsomorphicLayoutEffect(() => {
    tabStopPathRef.current = tabStopPath;
    const previous = syncedPathRef.current;
    syncedPathRef.current = tabStopPath;
    if (!grid || previous === tabStopPath) return;
    for (const path of [previous, tabStopPath]) {
      const row = path === null ? undefined : findRow(path);
      if (row) syncRowTabOrder(row, path === tabStopPath);
    }
  }, [grid, tabStopPath]);

  // Rows mounting (expanding, scrolling into the virtual window) and controls a
  // row gains on its own (an editor opening, a consumer cell's late button) are
  // caught as they land, so a re-render that changes nothing costs nothing.
  useIsomorphicLayoutEffect(() => {
    if (!grid) return;
    const sync = (row: HTMLElement) =>
      syncRowTabOrder(row, row.dataset.path === tabStopPathRef.current);
    for (const row of rowElementsRef.current.values()) sync(row);
    const observer = new MutationObserver((mutations) => {
      const touched = new Set<HTMLElement>();
      for (const mutation of mutations) {
        for (const added of mutation.addedNodes) {
          if (!(added instanceof Element)) continue;
          const row = added.closest<HTMLElement>(ROW_SELECTOR);
          if (row) touched.add(row);
          for (const inner of added.querySelectorAll<HTMLElement>(ROW_SELECTOR)) touched.add(inner);
        }
      }
      for (const row of touched) if (isOwnRow(row)) sync(row);
    });
    observer.observe(grid, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [grid]);

  // Every commit: reveal a pending row, then place pending focus, or recover focus a removed row dropped.
  useIsomorphicLayoutEffect(() => {
    const revealPath = pendingRevealRef.current;
    pendingRevealRef.current = null;
    const revealed = revealPath !== null ? findRow(revealPath) : undefined;
    if (revealed) revealRow(revealed);
    const pending = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (!grid) return;
    const row = pending && findRow(pending.path);
    if (pending && row) {
      const { opener } = pending;
      if (opener instanceof HTMLElement && opener.isConnected && row.contains(opener)) {
        opener.focus();
      } else {
        focusInRow(row, pending.cell);
      }
      return;
    }
    // The focused row (or a control in it) just left the DOM, which drops focus to the
    // body with no blur. Hand it to the row now holding the Tab stop.
    const lost = lastFocusedRef.current;
    const focusDropped = !document.activeElement || document.activeElement === document.body;
    if (lost && !lost.isConnected && focusDropped && activePath) {
      findRow(activePath)?.focus();
    }
  });

  /** Makes the row at `path` the Tab stop, and focuses it unless `focus` is false. */
  const activatePath = (path: string, focus: boolean): boolean => {
    const index = indexByPath.get(path);
    const row = index === undefined ? undefined : rows[index];
    if (index === undefined || !row) return false;
    if (focus) focusRow(index, undefined);
    else setActive(activeAt(index));
    return true;
  };

  /** `activatePath`, then scrolls the row into view and highlights it. */
  const revealPath = (path: string, focus: boolean): boolean => {
    if (!activatePath(path, focus)) return false;
    const element = findRow(path);
    // Outside the virtual window: being active pins it, and the commit effect reveals it.
    if (element) revealRow(element);
    else pendingRevealRef.current = path;
    return true;
  };

  const focusRow = (index: number, cell: TreeGridCell | undefined) => {
    const row = rows[index];
    if (!row) return;
    const { path } = row.node;
    // Set here too, not only on focus: a row that already holds focus fires no focus event.
    setActive((current) => (current?.path === path ? current : activeAt(index)));
    const element = findRow(path);
    if (element) {
      focusInRow(element, cell);
      return;
    }
    // Outside the virtual window: being active pins it, and the effect above focuses it.
    pendingFocusRef.current = { path, cell };
  };

  /**
   * Wraps an editor's open/close setter. Opening records what had focus; closing
   * puts focus back there (else on that control's cell) when the editor still
   * held it. A keyboard commit or cancel leaves focus in the editor about to
   * unmount, while a blur commit has already sent it elsewhere.
   */
  const trackEditor =
    (kind: EditorKind, set: (path: string | null) => void) => (path: string | null) => {
      if (path !== null) {
        const opener = document.activeElement;
        // A JSON edit opened from the overflow menu has no cell; its trigger sits in the actions.
        const cell = (opener && cellNameOf(opener)) ?? (kind === 'json' ? 'actions' : undefined);
        openEditorsRef.current[kind] = { path, cell, opener };
      } else {
        const open = openEditorsRef.current[kind];
        openEditorsRef.current[kind] = undefined;
        if (open && findRow(open.path)?.contains(document.activeElement)) {
          pendingFocusRef.current = open;
        }
      }
      set(path);
    };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!HANDLED_KEYS.has(event.key) || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.ctrlKey && event.key !== 'Home' && event.key !== 'End') return;
    const { target, currentTarget } = event;
    // Portaled content (an open row menu) bubbles here through React but is not in the grid.
    if (!(target instanceof HTMLElement) || !currentTarget.contains(target)) return;
    if (target.closest(TEXT_ENTRY_SELECTOR)) return;
    const row = target.closest<HTMLElement>(ROW_SELECTOR);
    if (!row || !isOwnRow(row)) return;
    const path = row.dataset.path;
    const index = path === undefined ? undefined : indexByPath.get(path);
    const flatRow = index === undefined ? undefined : rows[index];
    if (path === undefined || index === undefined || !flatRow) return;

    const isParent = isParentRow(flatRow);
    const expanded = isParent && !isPathCollapsed(collapsed, path);
    const onRow = target === row;
    const stops = onRow ? [] : rowStops(row);
    const at = stops.indexOf(target);
    const cell = onRow ? undefined : cellNameOf(target);
    const last = rows.length - 1;
    const moveTo = (next: number) => focusRow(Math.max(0, Math.min(last, next)), cell);

    switch (event.key) {
      case 'ArrowDown':
        if (index === last && onNavigateOut) onNavigateOut('after');
        else moveTo(index + 1);
        break;
      case 'ArrowUp':
        if (index === 0 && onNavigateOut) onNavigateOut('before');
        else moveTo(index - 1);
        break;
      case 'PageDown':
        moveTo(index + PAGE_SIZE);
        break;
      case 'PageUp':
        moveTo(index - PAGE_SIZE);
        break;
      case 'Home':
        if (onRow || event.ctrlKey) moveTo(0);
        else stops[0]?.focus();
        break;
      case 'End':
        if (onRow || event.ctrlKey) moveTo(last);
        else stops[stops.length - 1]?.focus();
        break;
      case 'ArrowRight':
        if (!onRow) stops[at + 1]?.focus();
        else if (isParent && !expanded && toggle) toggle(path);
        else rowStops(row)[0]?.focus();
        break;
      case 'ArrowLeft': {
        if (!onRow) (stops[at - 1] ?? row).focus();
        else if (expanded && toggle) toggle(path);
        else {
          const parentPath = ancestorPathsAt(rows, index)[0];
          const parent = parentPath === undefined ? undefined : indexByPath.get(parentPath);
          if (parent !== undefined) focusRow(parent, undefined);
          else if (flatRow.depth === 0) onNavigateOut?.('parent');
        }
        break;
      }
      case 'Enter':
        // On a control, Enter is the control's own (copy, edit, toggle).
        if (!onRow || !isParent || !toggle) return;
        toggle(path);
        break;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const { target } = event;
    if (!(target instanceof HTMLElement)) return;
    lastFocusedRef.current = target;
    const path = target.closest<HTMLElement>(ROW_SELECTOR)?.dataset.path;
    const index = path === undefined ? undefined : indexByPath.get(path);
    if (path === undefined || index === undefined) return;
    setFocusedPath(path);
    if (path !== active?.path) setActive(activeAt(index));
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    // Focus left the tree on purpose; nothing to hand back if the row then unmounts.
    if (event.currentTarget.contains(event.relatedTarget)) return;
    lastFocusedRef.current = null;
    setFocusedPath(null);
  };

  return {
    /** The row holding the Tab stop, kept mounted by a virtualized tree. */
    activePath,
    /** `activePath` while the tree is tabbable, else null. */
    tabStopPath,
    /** The row holding focus, kept mounted too: the Tab stop can move away without focus. */
    focusedPath,
    gridHandlers: { ref: setGrid, onFocus, onBlur, onKeyDownCapture: onKeyDown },
    /** Rows register their element here, as `ref={(el) => registerRow(path, el)}`. Stable. */
    registerRow,
    trackEditor,
    focusRow,
    activatePath,
    revealPath,
  };
}
