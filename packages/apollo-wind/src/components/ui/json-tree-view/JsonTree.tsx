import {
  measureElement as measureRowElement,
  useVirtualizer,
  type VirtualItem,
  type Virtualizer,
} from '@tanstack/react-virtual';
import {
  type ComponentPropsWithRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn, composeRefs } from '@/lib';
import { copyTextToClipboard } from '@/lib/clipboard';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import { useStableCallback } from '@/lib/use-stable-callback';
import { type FlatJsonTreeRow, flattenJsonTree } from './buildJsonTree';
import type {
  CanCopyPath,
  CopyEvent,
  DeriveTypeIcon,
  DeriveTypeLabel,
  JsonTreeNode,
  JsonTreeRowWrapper,
  JsonValue,
  NodeActionsResolver,
  NodeDecoration,
  PathForCopy,
  RenderCodeEditor,
  RenderValueCell,
} from './JsonTree.types';
import {
  type JsonTreeCopyState,
  JsonTreeRow,
  JsonTreeRowContextProvider,
  type JsonTreeRowContextValue,
  ROW_MIN_HEIGHT_PX,
} from './JsonTreeRow';
import { JsonTreeTooltipProvider } from './JsonTreeTooltip';
import { JsonTreeViewProvider, type JsonTreeViewStrings, useJsonTreeViewStrings } from './strings';
import { type JsonTreeNavigateEdge, useTreeGrid } from './treeGrid';

export type { JsonTreeNavigateEdge } from './treeGrid';

/** Moves focus in a tree from outside it, through `JsonTreeView`'s `ref`. */
export interface JsonTreeViewHandle {
  /** Focuses the first row. */
  focusFirst: () => void;
  /** Focuses the last row. */
  focusLast: () => void;
  /**
   * Makes the row at `path` the tree's Tab stop and focuses it, or with
   * `{ focus: false }` only makes it the Tab stop. Returns false when no
   * visible row has that path.
   */
  focusPath: (path: string, options?: { focus?: boolean }) => boolean;
  /**
   * Like `focusPath`, then scrolls the row into view, mounting it first in a
   * virtualized tree, and briefly highlights it. Doesn't focus it unless
   * `{ focus: true }`.
   */
  revealPath: (path: string, options?: { focus?: boolean }) => boolean;
}

export interface JsonTreeViewProps {
  /** Tree built with `buildJsonTree`. */
  nodes: JsonTreeNode[];
  /** Collapsed container paths. */
  collapsed?: Record<string, boolean>;
  onToggleCollapsed?: (path: string) => void;
  /** Search query matched against keys and scalar values. */
  query?: string;
  /**
   * Rows are kept when the node (or any descendant) matches; a node that
   * matches directly shows its whole subtree.
   */
  filterPredicate?: (node: JsonTreeNode) => boolean;
  /** Hides all editing affordances. */
  readOnly?: boolean;
  /** Marks fields the schema lists as `required`. Default true. */
  showRequired?: boolean;
  /** Called with the node and its new value after an inline edit. Undefined removes the value. */
  onEdit?: (node: JsonTreeNode, value: JsonValue | undefined) => void;
  /**
   * Custom row container (e.g. to make rows drag sources). Renders `children`
   * inside a single element applying `className`/`style`. Must be a stable
   * component reference (module scope or memoized), not an inline arrow.
   */
  rowWrapper?: JsonTreeRowWrapper;
  /** Per-node visual annotations (labels, chips, badge overrides). None by default. */
  decorateNode?: (node: JsonTreeNode) => NodeDecoration | undefined;
  /** Custom type-badge icons per node. Return undefined to keep the default type icon. */
  deriveTypeIcon?: DeriveTypeIcon;
  /** Custom type names for badge tooltips. Return undefined to keep the JSON type name. */
  deriveTypeLabel?: DeriveTypeLabel;
  /** Custom value cell renderer; return undefined to keep the default cell. */
  renderValue?: RenderValueCell;
  /**
   * Customizes the trailing row actions per node: compose with the built-ins
   * via `ctx.defaultActions`, return `[]` to omit them, or `undefined` to keep
   * the defaults.
   */
  nodeActions?: NodeActionsResolver;
  /**
   * Maximum row actions shown inline before the surplus collapses into an
   * overflow menu. Default 3.
   */
  maxInlineActions?: number;
  /** Renders the object/array editing surface as a code editor (defaults to a textarea). */
  renderCodeEditor?: RenderCodeEditor;
  /** Builds the text copied when a field name is clicked. Defaults to the path itself. */
  pathForCopy?: PathForCopy;
  /**
   * Whether clicking a node's field name copies its path. Return false to show
   * the name as plain text (e.g. a reference that no longer resolves). Default: every node.
   */
  canCopyPath?: CanCopyPath;
  /** Called after something is copied to the clipboard. */
  onCopy?: (event: CopyEvent) => void;
  /**
   * Mounts only the rows in view (plus a small overscan) instead of every row,
   * for values with thousands of fields. Rows are measured, so wrapped values
   * and inline editors keep their height. The tree scrolls inside its own box,
   * capped at the viewport height, unless `scrollElement` names the scroller.
   * Off by default.
   */
  virtualized?: boolean;
  /**
   * With `virtualized`, the ancestor that scrolls the tree. The tree then grows
   * to its content and windows its rows by that element's scroll position, so
   * the panel keeps its single scrollbar. The element must be height-bound: one
   * that grows with its content never scrolls, and every row would count as in
   * view.
   */
  scrollElement?: HTMLElement | null;
  emptyMessage?: string;
  /**
   * Overrides for the tree's user-facing strings. Omitted keys fall back to an outer
   * `JsonTreeViewProvider`, then to `DEFAULT_JSON_TREE_VIEW_STRINGS` (English).
   */
  strings?: Partial<JsonTreeViewStrings>;
  /** Extra classes for every tooltip panel (e.g. a z-index above a host's overlays). */
  tooltipContentClassName?: string;
  /**
   * False keeps every row out of the Tab order, for a host whose own roving Tab
   * stop (e.g. across several trees) is elsewhere. Default true.
   */
  tabbable?: boolean;
  /**
   * Called when Up on the first row, Down on the last, or Left on a top-level
   * row with nothing to collapse would leave the tree, so a host can move focus
   * to what sits around it. Omit to keep focus in the tree.
   */
  onNavigateOut?: (edge: JsonTreeNavigateEdge) => void;
  /** Accessible name of the tree grid. Defaults to the `treeLabel` string. */
  'aria-label'?: string;
  /** Id of a visible heading naming the tree grid; takes precedence over `aria-label`. */
  'aria-labelledby'?: string;
  className?: string;
}

type FlatRows = ReturnType<typeof flattenJsonTree>;
type GridProps = ComponentPropsWithRef<'div'>;

const VIRTUAL_OVERSCAN = 10;
/** The `collapsed` default, shared so the row context doesn't change on every render. */
const NONE_COLLAPSED: Record<string, boolean> = {};

/**
 * A hidden tree (`display: none`, or a host moving it out of the document) reads 0 for every row.
 * No row is really 0 tall, so keep the last real size: a 0 would draw the next row over this one
 * until it is measured again, which a row that stays mounted may never be.
 */
function measureRow(
  element: Element,
  entry: ResizeObserverEntry | undefined,
  instance: Virtualizer<HTMLElement, Element>
): number {
  const size = measureRowElement(element, entry, instance);
  if (size > 0) return size;
  const index = instance.indexFromElement(element);
  return (
    instance.itemSizeCache.get(instance.options.getItemKey(index)) ??
    instance.options.estimateSize(index)
  );
}

/** Where the tree's top sits in the scroll element's content, so row offsets stay relative to the tree. */
function scrollMarginOf(element: HTMLElement, scrollElement: HTMLElement): number {
  // Whole pixels: sub-pixel drift between renders would otherwise update state every frame.
  return Math.round(
    element.getBoundingClientRect().top -
      scrollElement.getBoundingClientRect().top +
      scrollElement.scrollTop
  );
}

/**
 * Scrolls against the consumer's `scrollElement` when given, else the tree's own
 * container. Either must be height-bound: an overflow box that grows with its
 * content never scrolls, so every row would count as "in view" and mount —
 * which is why the own container is capped at the viewport height.
 */
function VirtualRows({
  rows,
  indexByPath,
  container,
  scrollElement,
  pinnedPaths,
  gridProps,
  renderRow,
}: {
  rows: FlatRows;
  indexByPath: Map<string, number>;
  /**
   * The tree's own scroll box, held as state rather than read from a ref: the
   * virtualizer resolves its scroll element in a layout effect, and a parent's
   * ref is assigned only after its children's effects have run, so a ref would
   * still be null on the mount pass. Subscribing only happens when the element
   * changed, so it would then never observe anything and window no rows.
   */
  container: HTMLDivElement | null;
  scrollElement?: HTMLElement | null;
  /** Rows that must stay mounted wherever the window is (see `pinnedItems`). */
  pinnedPaths: readonly string[];
  /** Makes the sized row box the tree grid itself. */
  gridProps: GridProps;
  renderRow: (row: FlatJsonTreeRow, index: number) => ReactNode;
}) {
  const [scrollMargin, setScrollMargin] = useState(0);
  const getItemKey = useCallback((index: number) => rows[index]?.node.path ?? index, [rows]);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollElement ?? container,
    estimateSize: () => ROW_MIN_HEIGHT_PX,
    measureElement: measureRow,
    getItemKey,
    overscan: VIRTUAL_OVERSCAN,
    scrollMargin,
  });

  // Content above the tree in a shared scroller can grow or shrink (a sibling section
  // collapsing), so the offset is re-read after every render but never mid-scroll: the two
  // rect reads would force layout on each tick, and the offset cannot change while scrolling
  // anyway (the tree's top moves up by exactly the scroll delta).
  useIsomorphicLayoutEffect(() => {
    // The scroller can go away while this stays mounted (a panel collapsing, a tab switching).
    // A margin left over from it would shift every measurement while the offset restarts at 0,
    // and the row transform and total size both subtract it, so only scrolling would look wrong.
    if (!container || !scrollElement) {
      if (scrollMargin !== 0) setScrollMargin(0);
      return;
    }
    // A hidden tree (`display: none`, or out of the document) has no box, so its rect reads 0 and
    // the offset would be wrong. Keep the last one: showing the tree again need not re-render.
    if (virtualizer.isScrolling || container.getClientRects().length === 0) return;
    const next = scrollMarginOf(container, scrollElement);
    if (next !== scrollMargin) setScrollMargin(next);
  });

  // The virtualizer stops observing a row it finds out of the document when another row
  // unmounts, and only a row's ref puts it back. A host that moves the tree out and back in one
  // commit (a portal kept alive across a layout remount) leaves mounted rows unobserved, so
  // their size never updates again. Observe every rendered row the virtualizer has let go of.
  const gridRef = useRef<HTMLDivElement>(null);
  const setGridRef = useMemo(() => composeRefs(gridRef, gridProps.ref), [gridProps.ref]);
  useIsomorphicLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const observeDroppedRows = () => {
      if (!grid.isConnected) return;
      for (const row of grid.children) {
        const key = virtualizer.options.getItemKey(virtualizer.indexFromElement(row));
        if (virtualizer.elementsCache.get(key) !== row) virtualizer.measureElement(row);
      }
    };
    // A host that puts the tree back from an ancestor's layout effect does so after this one runs,
    // so a detached grid is checked again once the commit's layout effects are done.
    if (grid.isConnected) observeDroppedRows();
    else queueMicrotask(observeDroppedRows);
  });

  const items = virtualizer.getVirtualItems();
  // The window is one ascending, contiguous range, so "is this row already rendered" is a bounds
  // check rather than a lookup table rebuilt on every scroll frame. Empty window: nothing is in it.
  const firstWindowed = items[0]?.index ?? -1;
  const lastWindowed = items[items.length - 1]?.index ?? -2;

  // An open editor holds its draft in local state and commits on blur, but React dispatches no
  // focusout for a focused node that is removed, so unmounting the row being edited would throw
  // away what was typed. The rows holding the Tab stop and focus stay too, or scrolling them away
  // would leave nothing to Tab into and drop focus. Keep those rows mounted wherever the window is.
  const pinnedItems: VirtualItem[] = [];
  for (const path of pinnedPaths) {
    const index = indexByPath.get(path);
    if (index === undefined || (index >= firstWindowed && index <= lastWindowed)) continue;
    // Measured offsets for every index, so a row outside the window still lands where it belongs.
    const measurement = virtualizer.measurementsCache[index];
    if (measurement) pinnedItems.push(measurement);
  }
  // In row order, as is the window. Order matters: out of sequence, rows would tab and read out
  // of order, and would move in the DOM once the window reached them.
  pinnedItems.sort((a, b) => a.index - b.index);

  // Pinned rows lie outside the window, so each slots in before or after it.
  const rendered =
    pinnedItems.length === 0
      ? items
      : [
          ...pinnedItems.filter((item) => item.index < firstWindowed),
          ...items,
          ...pinnedItems.filter((item) => item.index > lastWindowed),
        ];

  return (
    <div
      {...gridProps}
      ref={setGridRef}
      className="relative"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {rendered.map((item) => {
        const row = rows[item.index];
        if (!row) return null;
        return (
          <div
            key={item.key}
            data-index={item.index}
            ref={virtualizer.measureElement}
            className="absolute top-0 left-0 w-full"
            style={{ transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)` }}
          >
            {renderRow(row, item.index)}
          </div>
        );
      })}
    </div>
  );
}

function valueAsText(node: JsonTreeNode): string {
  if (typeof node.value === 'string') return node.value;
  if (node.value === undefined) return 'null';
  return JSON.stringify(node.value, null, 2);
}

const DefaultRowWrapper: JsonTreeRowWrapper = ({ className, style, children }) => (
  <div className={className} style={style}>
    {children}
  </div>
);

/**
 * Interactive tree of a JSON value merged with its schema. Containers
 * collapse, leaves edit inline (all JSON types), field names copy their
 * path, and the row actions copy the value or wrap long scalars
 * into a full-width block with a multiline editor.
 */
export const JsonTreeView = forwardRef(function JsonTreeView(
  { strings, tooltipContentClassName, ...props }: JsonTreeViewProps,
  ref: ForwardedRef<JsonTreeViewHandle>
) {
  return (
    <JsonTreeViewProvider strings={strings} tooltipContentClassName={tooltipContentClassName}>
      <JsonTreeViewContent {...props} handleRef={ref} />
    </JsonTreeViewProvider>
  );
});

/** The tree body; reads its strings from the provider `JsonTreeView` sets up. */
function JsonTreeViewContent({
  nodes,
  collapsed = NONE_COLLAPSED,
  onToggleCollapsed,
  query,
  filterPredicate,
  readOnly = false,
  showRequired = true,
  onEdit,
  rowWrapper,
  decorateNode,
  deriveTypeIcon,
  deriveTypeLabel,
  renderValue,
  nodeActions,
  maxInlineActions = 3,
  renderCodeEditor,
  pathForCopy,
  canCopyPath,
  onCopy,
  virtualized = false,
  scrollElement,
  emptyMessage,
  tabbable,
  onNavigateOut,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className,
  handleRef,
}: Omit<JsonTreeViewProps, 'strings' | 'tooltipContentClassName'> & {
  handleRef: ForwardedRef<JsonTreeViewHandle>;
}) {
  const strings = useJsonTreeViewStrings();
  // State, not a ref — see `VirtualRows`' `container` prop.
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const usesAncestorScroller = virtualized && !!scrollElement;
  const RowWrapper = rowWrapper ?? DefaultRowWrapper;
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [jsonEditingPath, setJsonEditingPath] = useState<string | null>(null);
  const [wrappedPaths, setWrappedPaths] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<JsonTreeCopyState | null>(null);

  // The clipboard write is async: a pointer exit before it ends is recorded here, so the
  // confirmation does not appear on a row the user already left.
  const pendingCopyRef = useRef<{ path: string; left: boolean } | null>(null);

  // No timer (WCAG 2.2.1): the confirmation stays until focus or the pointer leaves its row.
  // The menu and tooltips are portals outside the row, so their events find no row and are ignored.
  const dismissCopied = (event: {
    type: string;
    target: EventTarget;
    relatedTarget: EventTarget | null;
  }) => {
    const row = (event.target as Element).closest<HTMLElement>('[role="row"]');
    if (!row || row.contains(event.relatedTarget as Node | null)) return;
    const pending = pendingCopyRef.current;
    // Pointer exits only: the clipboard fallback moves focus to a hidden textarea and back.
    if (pending && event.type === 'mouseout' && pending.path === row.dataset.path) {
      pending.left = true;
    }
    if (copied?.path === row.dataset.path) setCopied(null);
  };

  const copy = (node: JsonTreeNode, kind: CopyEvent['kind'], text: string) => {
    const pending = { path: node.path, left: false };
    pendingCopyRef.current = pending;
    void copyTextToClipboard(text).then((ok) => {
      if (pendingCopyRef.current === pending) pendingCopyRef.current = null;
      // Both fallback paths failed: nothing reached the clipboard, so neither
      // the inline confirmation nor the consumer callback should fire.
      if (!ok) return;
      if (!pending.left) {
        // After a dismissal the announcement remounts, so restarting at 1 is still heard.
        setCopied((prev) => ({ path: node.path, kind, id: (prev?.id ?? 0) + 1 }));
      }
      onCopy?.({ kind, path: node.path, text });
    });
  };

  // Stable, as are the editor setters below: rows are memoized, and a handler changing every
  // render would re-render all of them.
  const copyPath = useStableCallback((node: JsonTreeNode) =>
    copy(node, 'path', pathForCopy?.(node.path, node.segments) ?? node.path)
  );
  const copyValue = useStableCallback((node: JsonTreeNode) =>
    copy(node, 'value', valueAsText(node))
  );

  const toggleWrapped = useStableCallback((node: JsonTreeNode) => {
    setWrappedPaths((prev) => ({ ...prev, [node.path]: !prev[node.path] }));
    if (editingPath === node.path) setEditingPath(null);
  });

  const commitEdit = useStableCallback((node: JsonTreeNode, value: JsonValue | undefined) =>
    onEdit?.(node, value)
  );

  // Editability is row-invariant (props only), so resolve it once.
  const canEdit = !readOnly && !!onEdit;

  // Flattening walks the whole tree (and search re-checks descendants per
  // node), so gate it on its actual inputs instead of re-running on every
  // hover/copy/edit state tick.
  const rows = useMemo(
    () =>
      flattenJsonTree(nodes, {
        collapsed,
        query,
        filterPredicate,
        displayTexts: decorateNode,
      }),
    [nodes, collapsed, query, filterPredicate, decorateNode]
  );
  const indexByPath = useMemo(
    () => new Map(rows.map((row, index) => [row.node.path, index])),
    [rows]
  );

  // A removed row sends no blur or mouseout, so its confirmation is cleared here.
  useIsomorphicLayoutEffect(() => {
    if (copied && !indexByPath.has(copied.path)) setCopied(null);
  }, [copied, indexByPath]);

  const {
    activePath,
    tabStopPath,
    focusedPath,
    gridHandlers,
    trackEditor,
    focusRow,
    activatePath,
    revealPath,
    registerRow,
  } = useTreeGrid({
    rows,
    indexByPath,
    collapsed,
    toggle: onToggleCollapsed,
    tabbable,
    onNavigateOut,
  });
  const setTrackedEditingPath = useStableCallback(trackEditor('leaf', setEditingPath));
  const setTrackedJsonEditingPath = useStableCallback(trackEditor('json', setJsonEditingPath));
  useImperativeHandle(handleRef, () => ({
    focusFirst: () => focusRow(0, undefined),
    focusLast: () => focusRow(rows.length - 1, undefined),
    focusPath: (path, options) => activatePath(path, options?.focus ?? true),
    revealPath: (path, options) => revealPath(path, options?.focus ?? false),
  }));

  // Unmounting a row mid-edit loses the draft, unmounting the active row loses the tree's Tab
  // stop, and unmounting the focused row drops focus, so a virtualized tree keeps these mounted.
  const pinnedPaths = useMemo(
    () => [
      ...new Set(
        [editingPath, jsonEditingPath, activePath, focusedPath].filter(
          (path): path is string => path !== null
        )
      ),
    ],
    [editingPath, jsonEditingPath, activePath, focusedPath]
  );

  const gridProps: GridProps = {
    ...gridHandlers,
    role: 'treegrid',
    'aria-label': ariaLabelledBy ? undefined : (ariaLabel ?? strings.treeLabel),
    'aria-labelledby': ariaLabelledBy,
    'aria-readonly': !canEdit || undefined,
    'aria-rowcount': rows.length,
  };
  // Label for the synthesized array-item preview row (shown instead of an
  // index, since it is not a real element).
  const templateItemLabel = strings.arrayItem;
  const filtering = !!query?.trim() || !!filterPredicate;
  const resolvedEmptyMessage = filtering
    ? strings.emptySearch
    : (emptyMessage ?? strings.emptyDefault);

  // Every row shares this config and these handlers. Memoized on props and stable handlers
  // only, so focus, edit, and copy state changes reach just the rows they concern.
  const rowContext = useMemo<JsonTreeRowContextValue>(
    () => ({
      collapsed,
      onToggleCollapsed,
      readOnly,
      showRequired,
      decorateNode,
      deriveTypeIcon,
      deriveTypeLabel,
      renderValue,
      nodeActions,
      maxInlineActions,
      renderCodeEditor,
      pathForCopy,
      canCopyPath,
      canEdit,
      RowWrapper,
      templateItemLabel,
      registerRow,
      setEditingPath: setTrackedEditingPath,
      setJsonEditingPath: setTrackedJsonEditingPath,
      copyPath,
      copyValue,
      toggleWrapped,
      commitEdit,
    }),
    [
      collapsed,
      onToggleCollapsed,
      readOnly,
      showRequired,
      decorateNode,
      deriveTypeIcon,
      deriveTypeLabel,
      renderValue,
      nodeActions,
      maxInlineActions,
      renderCodeEditor,
      pathForCopy,
      canCopyPath,
      canEdit,
      RowWrapper,
      templateItemLabel,
      registerRow,
      setTrackedEditingPath,
      setTrackedJsonEditingPath,
      copyPath,
      copyValue,
      toggleWrapped,
      commitEdit,
    ]
  );

  const renderRow = (row: FlatJsonTreeRow, index: number) => {
    const { path } = row.node;
    return (
      <JsonTreeRow
        key={path}
        row={row}
        index={index}
        isTabStop={tabStopPath === path}
        editing={editingPath === path}
        jsonEditing={jsonEditingPath === path}
        wrapped={!!wrappedPaths[path]}
        copied={copied?.path === path ? copied.kind : undefined}
      />
    );
  };

  return (
    // One shared tooltip provider for every row tooltip, so each
    // JsonTreeTooltip skips mounting its own fallback provider.
    <JsonTreeTooltipProvider>
      <JsonTreeRowContextProvider value={rowContext}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Delegated from the rows; nothing here is interactive. */}
        <div
          ref={setContainer}
          onBlur={dismissCopied}
          onMouseOut={dismissCopied}
          className={cn(
            // Scrolled by an ancestor: grow to content and scroll nothing here. `clip`, not
            // `hidden`: per CSS Overflow 3, `hidden` on one axis makes a `visible` other axis
            // compute to `auto`, which would silently make this a scroll container again.
            usesAncestorScroller ? 'overflow-x-clip' : 'h-full overflow-y-auto overflow-x-hidden',
            // Nothing taller than the viewport is on screen at once, and an unbounded scroll box
            // would put every row "in view" and mount all of them.
            virtualized && !usesAncestorScroller && 'max-h-screen',
            // Rows mounting and unmounting as the window moves would otherwise read as content shifting.
            virtualized && '[overflow-anchor:none]',
            className
          )}
        >
          {/* Always mounted: a live region inserted along with its text is often not read. */}
          {/* biome-ignore lint/a11y/useSemanticElements: Screen readers announce <output> less reliably than role="status". */}
          <span role="status" className="sr-only">
            {copied && (
              <span key={copied.id}>
                {copied.kind === 'path' ? strings.pathCopied : strings.valueCopied}
              </span>
            )}
          </span>
          {rows.length > 0 &&
            (virtualized ? (
              <VirtualRows
                rows={rows}
                indexByPath={indexByPath}
                container={container}
                scrollElement={scrollElement}
                pinnedPaths={pinnedPaths}
                gridProps={gridProps}
                renderRow={renderRow}
              />
            ) : (
              <div {...gridProps}>{rows.map(renderRow)}</div>
            ))}
          {rows.length === 0 && (
            <span className="p-4 text-center text-xs text-foreground-muted">
              {resolvedEmptyMessage}
            </span>
          )}
        </div>
      </JsonTreeRowContextProvider>
    </JsonTreeTooltipProvider>
  );
}
