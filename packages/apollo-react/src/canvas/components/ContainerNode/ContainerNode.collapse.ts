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
  /** What the header's second line (`headerDetails`, such as StageNode's chips) adds to its height. */
  headerDetailsHeight: 40,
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
  /**
   * Saved only when collapsing made the row draggable, which changes these three; expanding
   * then restores them as they were. A snapshot without it leaves them as they are.
   */
  rowDrag?: Pick<Node, 'extent' | 'dragHandle' | 'expandParent'>;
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
  /**
   * Lets the user drag rows. On drop, read the move with `resolveCollapsedRowDrop`, apply it to
   * the host's data, then call `relayoutCollapsedContainer` to snap the rows back into a list.
   */
  rowsDraggable?: boolean;
  /**
   * Set when the card shows `headerDetails`, a second header line: the rows start below it.
   * Saved in `data.collapsedDecorations` for the card to draw.
   */
  headerDetails?: boolean;
}

/** Section titles and group brackets that a collapsed container draws, in node coordinates. */
export interface CollapsedDecorations {
  sections: { id: string; label: string; top: number }[];
  groups: { top: number; height: number; label?: string }[];
  /** The header has a second line, `headerDetails`. */
  headerDetails?: boolean;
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

const hasCollapsedDecorations = (decorations: CollapsedDecorations): boolean =>
  decorations.sections.length > 0 ||
  decorations.groups.length > 0 ||
  decorations.headerDetails === true;

/** Height of a collapsed container's header, with or without its `headerDetails` line. */
export const getCollapsedHeaderHeight = (headerDetails = false): number =>
  COLLAPSED_CONTAINER_LAYOUT.headerHeight +
  (headerDetails ? COLLAPSED_CONTAINER_LAYOUT.headerDetailsHeight : 0);

/** Height of a collapsed container that lists `rowCount` children. */
export function getCollapsedContainerHeight(rowCount: number, headerDetails = false): number {
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const frame = l.border * 2 + getCollapsedHeaderHeight(headerDetails);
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
  options: Pick<CollapseContainerOptions, 'sections' | 'groupLabel' | 'headerDetails'> = {}
): CollapsedRowsLayout {
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const headerHeight = getCollapsedHeaderHeight(options.headerDetails);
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
  const decorations: CollapsedDecorations = {
    sections: [],
    groups: [],
    ...(options.headerDetails && { headerDetails: true }),
  };
  let cursor = l.border + headerHeight + l.paddingTop;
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
    : l.border * 2 + headerHeight;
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
  const hasDecorations = hasCollapsedDecorations(layout.decorations);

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
          ...(options.rowsDraggable && {
            rowDrag: {
              ...(child.extent !== undefined && { extent: child.extent }),
              ...(child.dragHandle !== undefined && { dragHandle: child.dragHandle }),
              ...(child.expandParent !== undefined && { expandParent: child.expandParent }),
            },
          }),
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
        draggable: options.rowsDraggable === true,
        // A dragged row stays on the card, at its size, and drags from anywhere on it.
        ...(options.rowsDraggable && {
          extent: 'parent' as const,
          expandParent: false,
          dragHandle: undefined,
        }),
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
      let base: Node = node;
      if (child.rowDrag) {
        const { extent: _e, dragHandle: _d, expandParent: _p, ...rowless } = node;
        base = { ...rowless, ...child.rowDrag };
      }
      return {
        ...base,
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

/** What dropping a dragged row means, from `resolveCollapsedRowDrop`. */
export interface CollapsedRowDrop {
  /** The dragged row's section; a drop never moves a row to another section. */
  section?: string;
  /** Every row id of that section, in their order after the drop. */
  order: string[];
  /** The row whose group the dragged row joins, or undefined when it stands alone. */
  groupWith?: string;
}

function collapsedRowItems(nodes: Node[], containerId: string, options: CollapseContainerOptions) {
  return nodes
    .filter(
      (node) =>
        node.parentId === containerId && !node.hidden && (node.data as NodeData).layout === 'row'
    )
    .map((node) => ({
      node,
      section: options.sectionOf?.(node),
      group: options.groupOf?.(node),
    }));
}

/**
 * Reads where a dragged row of a collapsed container was dropped. The row keeps its section and
 * takes the place its middle reached among the other rows of that section. Dropped indented
 * (at least half the group indent right of the rows' left edge), it joins the group of the row
 * just above, or failing that just below; dropped flush, it leaves any group. Pure; returns
 * undefined when the row is not a row of that container.
 */
export function resolveCollapsedRowDrop(
  graph: ContainerGraph,
  containerId: string,
  rowId: string,
  options: CollapseContainerOptions = {}
): CollapsedRowDrop | undefined {
  const container = graph.nodes.find((node) => node.id === containerId);
  if (!container || (container.data as NodeData).collapsed !== true) return undefined;
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const items = collapsedRowItems(graph.nodes, containerId, options);
  const dragged = items.find((item) => item.node.id === rowId);
  if (!dragged) return undefined;
  // Raw section keys, as layout keys groups: rows of different unlisted sections never mix.
  const section = dragged.section;
  const middle = (node: Node) => node.position.y + l.rowHeight / 2;
  const others = items
    .filter((item) => item.node.id !== rowId && item.section === section)
    .sort((a, b) => middle(a.node) - middle(b.node));
  const index = others.filter((item) => middle(item.node) < middle(dragged.node)).length;
  const order = [
    ...others.slice(0, index).map((item) => item.node.id),
    rowId,
    ...others.slice(index).map((item) => item.node.id),
  ];
  const indented = dragged.node.position.x >= l.border + l.paddingX + l.groupIndent / 2;
  // Dropped at either end of its own group, it stays in that group.
  const ownGroupNeighbour = [others[index - 1], others[index]].find(
    (item) => item !== undefined && dragged.group !== undefined && item.group === dragged.group
  );
  const neighbour = ownGroupNeighbour ?? others[index - 1] ?? others[index];
  const groupWith = indented && neighbour ? neighbour : undefined;
  // Layout pulls a group together, so return the order the list will show once the drop's
  // group change is applied, not just the order rows were dropped in.
  let joined = groupWith?.group;
  if (groupWith && joined === undefined) {
    const taken = new Set(items.map((item) => item.group));
    let key = JSON.stringify(['row', groupWith.node.id]);
    for (let n = 1; taken.has(key); n++) key = JSON.stringify(['row', groupWith.node.id, n]);
    joined = key;
  }
  const byId = new Map(items.map((item) => [item.node.id, item]));
  const shown = layoutCollapsedRows(
    order.map((id) => ({
      id,
      section,
      group: id === rowId || id === groupWith?.node.id ? joined : byId.get(id)?.group,
    }))
  ).rows;
  const y = (id: string) => shown[id]?.position.y ?? 0;
  return {
    ...(section !== undefined && { section }),
    order: [...order].sort((a, b) => y(a) - y(b)),
    ...(groupWith && { groupWith: groupWith.node.id }),
  };
}

/**
 * Lays an already collapsed container's rows out again, in their current top-to-bottom order
 * (or in `order`, ids first to last), with the sections and groups `options` reads now. Use it
 * after a row is dropped or a child's section or group changes. The saved expanded layout is
 * kept. Returns the graph unchanged when the container is not collapsed.
 */
export function relayoutCollapsedContainer(
  graph: ContainerGraph,
  containerId: string,
  options: CollapseContainerOptions = {},
  order?: string[]
): ContainerGraph {
  const { nodes } = graph;
  const container = nodes.find((node) => node.id === containerId);
  if (!container || (container.data as NodeData).collapsed !== true) return graph;
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const all = collapsedRowItems(nodes, containerId, options);
  // Rows named in `order` take, in that order, the list slots the other rows leave free; the
  // rest keep their own. A dropped row is off its slot, so its own position is no slot: that
  // would move rows of another unlisted section, which share the untitled part of the list.
  const rank = new Map(order?.map((id, index) => [id, index]));
  const ranked = all.filter((item) => rank.has(item.node.id));
  const taken = all.filter((item) => !rank.has(item.node.id)).map((item) => item.node.position.y);
  const listSlots = Object.values(
    layoutCollapsedRows(
      all.map(({ node, section, group }) => ({ id: node.id, section, group })),
      options
    ).rows
  )
    .map((row) => row.position.y)
    .sort((a, b) => a - b);
  for (const y of taken) {
    const at = listSlots.indexOf(y);
    if (at >= 0) listSlots.splice(at, 1);
  }
  const slots =
    listSlots.length === ranked.length
      ? listSlots
      : ranked.map((item) => item.node.position.y).sort((a, b) => a - b);
  const byRank = [...ranked].sort(
    (a, b) => (rank.get(a.node.id) ?? 0) - (rank.get(b.node.id) ?? 0)
  );
  const key = new Map(all.map((item) => [item.node.id, item.node.position.y]));
  byRank.forEach((item, index) => key.set(item.node.id, slots[index] ?? 0));
  const items = all.sort(
    (a, b) =>
      (key.get(a.node.id) ?? 0) - (key.get(b.node.id) ?? 0) ||
      (rank.get(a.node.id) ?? 0) - (rank.get(b.node.id) ?? 0) ||
      a.node.position.x - b.node.position.x
  );
  const layout = layoutCollapsedRows(
    items.map(({ node, section, group }) => ({ id: node.id, section, group })),
    options
  );
  const hasDecorations = hasCollapsedDecorations(layout.decorations);
  return {
    nodes: nodes.map((node) => {
      if (node.id === containerId) {
        const { collapsedDecorations: _decorations, ...data } = node.data as NodeData;
        return {
          ...node,
          height: layout.height,
          style: { ...node.style, height: layout.height },
          measured: undefined,
          data: hasDecorations ? { ...data, collapsedDecorations: layout.decorations } : data,
        };
      }
      const row = layout.rows[node.id];
      if (!row || node.parentId !== containerId) return node;
      return {
        ...node,
        position: row.position,
        width: row.width,
        height: l.rowHeight,
        style: { ...node.style, width: row.width, height: l.rowHeight },
        measured: undefined,
      };
    }),
    edges: graph.edges,
  };
}
