import type { Edge, Node, XYPosition } from '@uipath/apollo-react/canvas/xyflow/react';
import type { CSSProperties } from 'react';
import { NODE_ROW_HEIGHT, PREVIEW_NODE_ID } from '../../constants';

/** Measurements of the collapsed list, matching StageNode's card. */
export const COLLAPSED_CONTAINER_LAYOUT = {
  border: 2,
  headerHeight: 56,
  paddingTop: 15,
  paddingX: 14,
  paddingBottom: 12,
  rowHeight: NODE_ROW_HEIGHT,
  rowGap: 12,
  /** A section's title line, as StageNode draws "Sequential tasks". */
  sectionHeaderHeight: 36,
  /** How far a parallel group's rows sit right of the other rows, to leave room for the bracket. */
  groupIndent: 26,
  /** The bracket's left edge and width, from the rows' left edge. */
  bracketOffset: 6,
  bracketWidth: 8,
  /** Collapsed width, whatever the expanded width: a case stage's width in the case editor. */
  width: 304,
} as const;

/** Where a collapsed container's side handles sit: the middle of its header. */
export const COLLAPSED_HEADER_CENTER_Y =
  COLLAPSED_CONTAINER_LAYOUT.border + COLLAPSED_CONTAINER_LAYOUT.headerHeight / 2;

/** What a child looked like before its container collapsed. */
export interface CollapsedChildSnapshot {
  position: XYPosition;
  width?: number;
  height?: number;
  style?: CSSProperties;
  draggable?: boolean;
  layout?: unknown;
}

/** Saved in the container's `data.expandedLayout` while collapsed, so expanding restores it. */
export interface ContainerExpandedLayout {
  width?: number;
  height?: number;
  style?: CSSProperties;
  children: Record<string, CollapsedChildSnapshot>;
  /** Descendants below the direct children that collapsing hid. */
  hidden: string[];
  /** Edges to or from those descendants that collapsing hid. */
  hiddenEdges: string[];
  /** Of those nodes and edges, the ones that had an explicit `hidden: false`, restored as written. */
  explicitlyShown?: { nodes: string[]; edges: string[] };
  /** The container had an explicit `collapsed: false`, restored as written. */
  collapsedFalse?: true;
}

/** A titled section of the collapsed list, in the order the sections appear. */
export interface CollapsedSection {
  id: string;
  label: string;
}

/** How `collapseContainer` sorts children into sections and parallel groups. All optional. */
export interface CollapseContainerOptions {
  /** Sections in display order. Children with no listed section come first, under no title. */
  sections?: CollapsedSection[];
  /** The section id of a child. */
  sectionOf?: (node: Node) => string | undefined;
  /** Children of one section that return the same key form a group, drawn with a bracket. */
  groupOf?: (node: Node) => string | undefined;
  /** Text on each group's bracket, such as "Parallel". */
  groupLabel?: string;
}

/** Section titles and group brackets that a collapsed container draws, in node coordinates. */
export interface CollapsedDecorations {
  sections: { id: string; label: string; top: number }[];
  groups: { top: number; height: number; label?: string }[];
}

/** One child, already in list order, as `layoutCollapsedRows` reads it. */
export interface CollapsedRowItem {
  id: string;
  section?: string;
  group?: string;
}

/** Where `layoutCollapsedRows` puts each row, and what the card draws around them. */
export interface CollapsedRowsLayout {
  rows: Record<string, { position: XYPosition; width: number }>;
  decorations: CollapsedDecorations;
  height: number;
}

/** The nodes and edges that `collapseContainer` and `expandContainer` read and return. */
export interface ContainerGraph {
  nodes: Node[];
  edges: Edge[];
}

type NodeData = Record<string, unknown>;

const numeric = (value: unknown): number | undefined =>
  typeof value === 'number' ? value : undefined;

/** Height of a collapsed container that lists `rowCount` children. */
export function getCollapsedContainerHeight(rowCount: number): number {
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const frame = l.border * 2 + l.headerHeight;
  if (rowCount === 0) return frame;
  return (
    frame + l.paddingTop + rowCount * l.rowHeight + (rowCount - 1) * l.rowGap + l.paddingBottom
  );
}

/**
 * Lays out a collapsed container's rows: untitled rows first, then each section under its title,
 * with each run of rows that share a group indented beside a bracket. Group members are pulled
 * together where the first of them sits. Pure: positions are relative to the container.
 */
export function layoutCollapsedRows(
  items: CollapsedRowItem[],
  options: Pick<CollapseContainerOptions, 'sections' | 'groupLabel'> = {}
): CollapsedRowsLayout {
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const sections = options.sections ?? [];
  const known = new Set(sections.map((section) => section.id));
  const buckets: { section?: CollapsedSection; items: CollapsedRowItem[] }[] = [
    { items: items.filter((item) => item.section === undefined || !known.has(item.section)) },
    ...sections.map((section) => ({
      section,
      items: items.filter((item) => item.section === section.id),
    })),
  ];

  const left = l.border + l.paddingX;
  const rowWidth = l.width - left * 2;
  // No prototype, so ids like `__proto__` or `constructor` are plain keys.
  const rows: CollapsedRowsLayout['rows'] = Object.create(null);
  const decorations: CollapsedDecorations = { sections: [], groups: [] };
  let cursor = l.border + l.headerHeight + l.paddingTop;
  let placed = false;

  for (const bucket of buckets) {
    if (bucket.items.length === 0) continue;
    if (bucket.section) {
      decorations.sections.push({ ...bucket.section, top: cursor });
      cursor += l.sectionHeaderHeight + l.rowGap;
    }
    // Runs: a lone row, or every row of one group, in the order each run first appears.
    const runs: CollapsedRowItem[][] = [];
    const runOfGroup = new Map<string, CollapsedRowItem[]>();
    for (const item of bucket.items) {
      // Keyed by section too: the untitled bucket holds rows of several unlisted sections, and
      // a group never spans sections.
      const groupKey =
        item.group === undefined ? undefined : JSON.stringify([item.section ?? null, item.group]);
      const run = groupKey === undefined ? undefined : runOfGroup.get(groupKey);
      if (run) {
        run.push(item);
        continue;
      }
      const next = [item];
      runs.push(next);
      if (groupKey !== undefined) runOfGroup.set(groupKey, next);
    }
    for (const run of runs) {
      const isGroup = run.length > 1;
      const top = cursor;
      for (const item of run) {
        rows[item.id] = {
          position: { x: isGroup ? left + l.groupIndent : left, y: cursor },
          width: isGroup ? rowWidth - l.groupIndent : rowWidth,
        };
        cursor += l.rowHeight + l.rowGap;
      }
      if (isGroup) {
        decorations.groups.push({
          top,
          height: cursor - l.rowGap - top,
          ...(options.groupLabel !== undefined && { label: options.groupLabel }),
        });
      }
      placed = true;
    }
  }

  const height = placed
    ? cursor - l.rowGap + l.paddingBottom + l.border
    : l.border * 2 + l.headerHeight;
  return { rows, decorations, height };
}

function collectDescendants(nodes: Node[], rootIds: Set<string>): Set<string> {
  const result = new Set<string>();
  let frontier = rootIds;
  while (frontier.size > 0) {
    const next = new Set<string>();
    for (const node of nodes) {
      if (node.parentId && frontier.has(node.parentId) && !result.has(node.id)) {
        result.add(node.id);
        next.add(node.id);
      }
    }
    frontier = next;
  }
  return result;
}

/**
 * Collapses a container: its direct children become a column of rows (top to bottom, then left
 * to right, as they sat), and the expanded layout is saved in the container's
 * `data.expandedLayout`. Deeper descendants and their edges are hidden, as are edges between a
 * row and the container itself (its inner handles); edges between rows, or to other nodes, stay.
 * Rows use BaseNode's `data.layout: 'row'` look, so children should be BaseNode types. With
 * `options`, rows are sorted into titled sections and bracketed groups (see `layoutCollapsedRows`),
 * saved for the card to draw in `data.collapsedDecorations`. Returns a new graph; the input is not
 * changed.
 */
export function collapseContainer(
  graph: ContainerGraph,
  containerId: string,
  options: CollapseContainerOptions = {}
): ContainerGraph {
  const { nodes, edges } = graph;
  const container = nodes.find((node) => node.id === containerId);
  if (!container || (container.data as NodeData).collapsed === true) return graph;

  const l = COLLAPSED_CONTAINER_LAYOUT;
  const allChildIds = new Set(
    nodes.filter((node) => node.parentId === containerId).map((node) => node.id)
  );
  // An open add-node preview inside would become a row and then materialize as a full-size
  // child of the collapsed card: stay expanded until the host completes or cancels it.
  if (
    collectDescendants(nodes, allChildIds).has(PREVIEW_NODE_ID) ||
    allChildIds.has(PREVIEW_NODE_ID)
  ) {
    return graph;
  }
  // A child the host already hides gets no row; it stays as it is.
  const children = nodes
    .filter((node) => allChildIds.has(node.id) && !node.hidden)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  const childIds = new Set(children.map((child) => child.id));
  const descendants = collectDescendants(nodes, allChildIds);
  const hidden = nodes
    .filter((node) => descendants.has(node.id) && !node.hidden)
    .map((node) => node.id);
  const hiddenIds = new Set(hidden);
  // Every node under the container that gets no row, including ones the host already hides.
  const isOffCard = (id: string) =>
    descendants.has(id) || (allChildIds.has(id) && !childIds.has(id));
  // Edges of nodes off the card, and edges between a row and its own container (its inner
  // handles, which the collapsed card does not show).
  const isRowToContainer = (edge: Edge) =>
    (edge.source === containerId && childIds.has(edge.target)) ||
    (edge.target === containerId && childIds.has(edge.source));
  const hiddenEdges = edges
    .filter(
      (edge) =>
        !edge.hidden && (isOffCard(edge.source) || isOffCard(edge.target) || isRowToContainer(edge))
    )
    .map((edge) => edge.id);
  const hiddenEdgeIds = new Set(hiddenEdges);
  const shownNodes = nodes
    .filter((node) => hiddenIds.has(node.id) && node.hidden === false)
    .map((node) => node.id);
  const shownEdges = edges
    .filter((edge) => hiddenEdgeIds.has(edge.id) && edge.hidden === false)
    .map((edge) => edge.id);

  const width = l.width;
  const layout = layoutCollapsedRows(
    children.map((child) => ({
      id: child.id,
      section: options.sectionOf?.(child),
      group: options.groupOf?.(child),
    })),
    options
  );
  const { height } = layout;
  const hasDecorations =
    layout.decorations.sections.length > 0 || layout.decorations.groups.length > 0;

  const expandedLayout: ContainerExpandedLayout = {
    // A size set only through `style` is saved too, so expanding never falls back to a default.
    width: container.width ?? numeric(container.style?.width),
    height: container.height ?? numeric(container.style?.height),
    style: container.style,
    children: Object.fromEntries(
      children.map((child) => [
        child.id,
        {
          position: child.position,
          width: child.width,
          height: child.height,
          style: child.style,
          draggable: child.draggable,
          layout: (child.data as NodeData).layout,
        },
      ])
    ),
    hidden,
    hiddenEdges,
    ...((container.data as NodeData).collapsed === false && { collapsedFalse: true as const }),
    ...((shownNodes.length > 0 || shownEdges.length > 0) && {
      explicitlyShown: { nodes: shownNodes, edges: shownEdges },
    }),
  };

  const nextNodes = nodes.map((node) => {
    if (node.id === containerId) {
      // Decorations from an earlier collapse never carry over.
      const { collapsedDecorations: _stale, ...data } = node.data as NodeData;
      return {
        ...node,
        width,
        height,
        style: { ...node.style, width, height },
        // React Flow prefers the measured size; drop the expanded one so it measures again.
        measured: undefined,
        data: {
          ...data,
          collapsed: true,
          expandedLayout,
          ...(hasDecorations && { collapsedDecorations: layout.decorations }),
        },
      };
    }
    const row = layout.rows[node.id];
    if (row && childIds.has(node.id)) {
      return {
        ...node,
        position: row.position,
        width: row.width,
        height: l.rowHeight,
        style: { ...node.style, width: row.width, height: l.rowHeight },
        measured: undefined,
        draggable: false,
        data: { ...node.data, layout: 'row' },
      };
    }
    if (hiddenIds.has(node.id)) return { ...node, hidden: true };
    return node;
  });
  const nextEdges = edges.map((edge) =>
    hiddenEdgeIds.has(edge.id) ? { ...edge, hidden: true } : edge
  );
  return { nodes: nextNodes, edges: nextEdges };
}

function show<T extends { id: string; hidden?: boolean }>(item: T, explicit: Set<string>): T {
  if (explicit.has(item.id)) return { ...item, hidden: false };
  const { hidden: _hidden, ...shown } = item;
  return shown as T;
}

/** Undoes `collapseContainer`, restoring what `data.expandedLayout` saved. */
export function expandContainer(graph: ContainerGraph, containerId: string): ContainerGraph {
  const { nodes, edges } = graph;
  const container = nodes.find((node) => node.id === containerId);
  if (!container) return graph;
  const data = container.data as NodeData;
  if (data.collapsed !== true) return graph;
  const saved = data.expandedLayout as ContainerExpandedLayout | undefined;
  if (!saved) {
    // Collapsed by the host, not by `collapseContainer`: only drop the flag.
    const { collapsed: _collapsed, collapsedDecorations: _decorations, ...rest } = data;
    return {
      nodes: nodes.map((node) => (node.id === containerId ? { ...node, data: rest } : node)),
      edges,
    };
  }
  const hiddenIds = new Set(saved.hidden);
  const hiddenEdgeIds = new Set(saved.hiddenEdges ?? []);
  const shownNodes = new Set(saved.explicitlyShown?.nodes ?? []);
  const shownEdges = new Set(saved.explicitlyShown?.edges ?? []);

  const nextNodes = nodes.map((node) => {
    if (node.id === containerId) {
      const {
        collapsed: _collapsed,
        expandedLayout: _layout,
        collapsedDecorations: _decorations,
        ...rest
      } = data;
      return {
        ...node,
        width: saved.width,
        height: saved.height,
        style: saved.style,
        // The collapsed measured size is stale; React Flow measures the node again.
        measured: undefined,
        data: saved.collapsedFalse ? { ...rest, collapsed: false } : rest,
      };
    }
    const child = Object.hasOwn(saved.children, node.id) ? saved.children[node.id] : undefined;
    if (child && node.parentId === containerId) {
      const { layout: _layout, ...rest } = node.data as NodeData;
      return {
        ...node,
        position: child.position,
        width: child.width,
        height: child.height,
        style: child.style,
        // The row's measured size is stale; React Flow measures the node again.
        measured: undefined,
        draggable: child.draggable,
        data: child.layout === undefined ? rest : { ...rest, layout: child.layout },
      };
    }
    return hiddenIds.has(node.id) ? show(node, shownNodes) : node;
  });
  const nextEdges = edges.map((edge) =>
    hiddenEdgeIds.has(edge.id) ? show(edge, shownEdges) : edge
  );
  return { nodes: nextNodes, edges: nextEdges };
}
