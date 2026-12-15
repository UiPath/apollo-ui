import { type FocusEvent, type KeyboardEvent, useCallback, useId, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import type { JsonTreeNavigateEdge, JsonTreeViewHandle } from '../JsonTree';
import type { NodeVariablesSection } from './NodeVariablesPanel.types';

// Arrow keys move a caret or pick a value in these, so the list leaves them alone.
const TEXT_ENTRY_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

/** The one element of the list in the Tab order: a section header, or a row of its tree. */
interface TabStop {
  kind: 'header' | 'tree';
  section: NodeVariablesSection;
}

/** A stop whose rows closed or emptied falls back to its header, and a hidden section's to the first header. */
function resolveTabStop(
  stop: TabStop | null,
  sections: NodeVariablesSection[],
  showsRows: (section: NodeVariablesSection) => boolean
): TabStop | null {
  if (!stop || !sections.includes(stop.section)) {
    const first = sections[0];
    return first ? { kind: 'header', section: first } : null;
  }
  return stop.kind === 'tree' && !showsRows(stop.section)
    ? { kind: 'header', section: stop.section }
    : stop;
}

export interface UseSectionsKeyboardOptions {
  /** The sections shown, in display order. */
  sections: NodeVariablesSection[];
  isOpen: (section: NodeVariablesSection) => boolean;
  setOpen: (section: NodeVariablesSection, open: boolean) => void;
  /** Whether a section is open with rows to show, so Down enters its tree. */
  showsRows: (section: NodeVariablesSection) => boolean;
  /** Takes focus when the list loses it with no section left (a search's last match deleted). */
  focusOutside?: () => void;
}

/**
 * The panel's keyboard model: its section headers and every section's tree rows form one list
 * with one Tab stop (the APG treegrid pattern), headers acting as its top-level rows. Up and
 * Down cross sections, Right and Left open and close a section and reach its +, Home and End
 * jump among headers, and Ctrl+Home and Ctrl+End span the list. Each tree keeps its own keys
 * within its rows and hands the edges back through `onNavigateOut`.
 *
 * Spread the returned props onto the list, each section, its header row, toggle, +, and tree.
 */
export function useSectionsKeyboard({
  sections,
  isOpen,
  setOpen,
  showsRows,
  focusOutside,
}: UseSectionsKeyboardOptions) {
  const baseId = useId();
  const headerId = (section: NodeVariablesSection) => `${baseId}-${section}-header`;
  const countId = (section: NodeVariablesSection) => `${baseId}-${section}-count`;
  const listRef = useRef<HTMLDivElement>(null);
  const trees = useRef<Partial<Record<NodeVariablesSection, JsonTreeViewHandle | null>>>({});
  const toggles = useRef<Partial<Record<NodeVariablesSection, HTMLElement | null>>>({});
  const adds = useRef<Partial<Record<NodeVariablesSection, HTMLElement | null>>>({});
  const [tabStop, setTabStop] = useState<TabStop | null>(null);
  const resolvedStop = resolveTabStop(tabStop, sections, showsRows);
  const isStop = (kind: TabStop['kind'], section: NodeVariablesSection) =>
    resolvedStop?.kind === kind && resolvedStop.section === section;

  const focusHeader = (section: NodeVariablesSection | undefined) => {
    if (section) toggles.current[section]?.focus();
  };
  /** A section's last row when it shows rows, else its header. */
  const focusSectionEnd = (section: NodeVariablesSection | undefined) => {
    if (!section) return;
    if (showsRows(section)) trees.current[section]?.focusLast();
    else focusHeader(section);
  };
  const neighbor = (section: NodeVariablesSection, step: 1 | -1) =>
    sections[sections.indexOf(section) + step];

  const onHeaderKeyDown =
    (section: NodeVariablesSection) => (event: KeyboardEvent<HTMLElement>) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const onToggle = event.target === toggles.current[section];
      const open = isOpen(section);
      switch (event.key) {
        case 'ArrowDown':
          if (showsRows(section)) trees.current[section]?.focusFirst();
          else focusHeader(neighbor(section, 1));
          break;
        case 'ArrowUp':
          focusSectionEnd(neighbor(section, -1));
          break;
        case 'ArrowRight':
          if (!onToggle) return;
          if (!open) setOpen(section, true);
          else adds.current[section]?.focus();
          break;
        case 'ArrowLeft':
          if (!onToggle) focusHeader(section);
          else if (open) setOpen(section, false);
          break;
        case 'Home':
          focusHeader(sections[0]);
          break;
        case 'End':
          focusHeader(sections[sections.length - 1]);
          break;
        default:
          return;
      }
      event.preventDefault();
    };

  // Ctrl+Home and Ctrl+End span the whole list, so they're taken before a tree handles them.
  const onKeyDownCapture = (event: KeyboardEvent<HTMLElement>) => {
    if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'Home' && event.key !== 'End') return;
    const { target, currentTarget } = event;
    // Portaled content (an open row menu) bubbles here through React but is not in the list.
    if (!(target instanceof HTMLElement) || !currentTarget.contains(target)) return;
    if (target.closest(TEXT_ENTRY_SELECTOR)) return;
    if (sections.length === 0) return;
    if (event.key === 'Home') focusHeader(sections[0]);
    else focusSectionEnd(sections[sections.length - 1]);
    event.preventDefault();
    event.stopPropagation();
  };

  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const { target } = event;
    // Recorded before the section check: a row's portaled menu sits outside the list, yet its
    // item (a Delete) can unmount the section's last row and drop focus with it.
    lastFocusedRef.current = target;
    const section = target.closest<HTMLElement>('[data-section]')?.dataset.section as
      | NodeVariablesSection
      | undefined;
    if (!section) return;
    const kind = target.closest('[role="treegrid"]') ? 'tree' : 'header';
    if (tabStop?.kind !== kind || tabStop.section !== section) setTabStop({ kind, section });
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) lastFocusedRef.current = null;
  };
  // A section that closes or empties under focus (its last variable deleted) unmounts its tree,
  // dropping focus to the page. A tree that stays recovers its own focus first.
  useIsomorphicLayoutEffect(() => {
    const lost = lastFocusedRef.current;
    if (!lost || lost.isConnected) return;
    lastFocusedRef.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    if (!resolvedStop) focusOutside?.();
    else if (resolvedStop.kind === 'tree') trees.current[resolvedStop.section]?.focusFirst();
    else focusHeader(resolvedStop.section);
  });

  /**
   * Makes a tree row the list's Tab stop, scrolls to and highlights it, and
   * focuses it when `focus` is set. Stable.
   */
  const revealRow = useCallback((section: NodeVariablesSection, path: string, focus: boolean) => {
    setTabStop({ kind: 'tree', section });
    trees.current[section]?.revealPath(path, { focus });
  }, []);

  const stopTabIndex = (section: NodeVariablesSection) => (isStop('header', section) ? 0 : -1);

  return {
    /** For the element around every section. */
    listProps: { ref: listRef, onKeyDownCapture, onFocus, onBlur },
    /** For a section's element, named by its header. */
    sectionProps: (section: NodeVariablesSection) => ({
      'data-section': section,
      'aria-labelledby': headerId(section),
    }),
    /** For a section's header row, around its toggle and +. */
    headerRowProps: (section: NodeVariablesSection) => ({ onKeyDown: onHeaderKeyDown(section) }),
    /** For the header's toggle, described by the element with `countId`. */
    toggleProps: (section: NodeVariablesSection) => ({
      ref: (element: HTMLElement | null) => {
        toggles.current[section] = element;
      },
      id: headerId(section),
      tabIndex: stopTabIndex(section),
      'aria-describedby': countId(section),
      'data-section-toggle': '',
    }),
    /** For the header's +, in the Tab order with its toggle: the two form one row of the list. */
    addProps: (section: NodeVariablesSection) => ({
      ref: (element: HTMLElement | null) => {
        adds.current[section] = element;
      },
      tabIndex: stopTabIndex(section),
    }),
    /** For a section's `JsonTreeView`. */
    treeProps: (section: NodeVariablesSection) => ({
      ref: (handle: JsonTreeViewHandle | null) => {
        trees.current[section] = handle;
      },
      tabbable: isStop('tree', section),
      onNavigateOut: (edge: JsonTreeNavigateEdge) =>
        focusHeader(edge === 'after' ? neighbor(section, 1) : section),
      'aria-labelledby': headerId(section),
    }),
    countId,
    focusFirstHeader: () => focusHeader(sections[0]),
    revealRow,
    hasFocus: () => !!listRef.current?.contains(document.activeElement),
  };
}
