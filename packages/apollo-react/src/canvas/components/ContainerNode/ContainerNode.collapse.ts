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
 * Rows use BaseNode's `data.layout: 'row'` look, so children should be BaseNode types. Returns a
 * new graph; the input is not changed.
 */
export function collapseContainer(graph: ContainerGraph, containerId: string): ContainerGraph {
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
  const height = getCollapsedContainerHeight(children.length);
  const rowWidth = width - (l.border + l.paddingX) * 2;
  const rowIndex = new Map(children.map((child, index) => [child.id, index]));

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
      return {
        ...node,
        width,
        height,
        style: { ...node.style, width, height },
        // React Flow prefers the measured size; drop the expanded one so it measures again.
        measured: undefined,
        data: { ...node.data, collapsed: true, expandedLayout },
      };
    }
    const index = rowIndex.get(node.id);
    if (index !== undefined) {
      return {
        ...node,
        position: {
          x: l.border + l.paddingX,
          y: l.border + l.headerHeight + l.paddingTop + index * (l.rowHeight + l.rowGap),
        },
        width: rowWidth,
        height: l.rowHeight,
        style: { ...node.style, width: rowWidth, height: l.rowHeight },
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
    const { collapsed: _collapsed, ...rest } = data;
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
      const { collapsed: _collapsed, expandedLayout: _layout, ...rest } = data;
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
