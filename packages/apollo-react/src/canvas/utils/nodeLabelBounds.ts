import {
  getNodesBounds,
  type InternalNode,
  type Node,
  type ReactFlowState,
  type Rect,
} from '@uipath/apollo-react/canvas/xyflow/react';

/**
 * How far a node's label reaches past the node box on each side, in flow units (never negative).
 *
 * Round and square nodes draw their label below the box, and BPMN events, gateways and data draw
 * theirs above, beside or below it. React Flow's measured node size, and everything built on it
 * (`getNodesBounds`, `fitView`), leaves those labels out.
 */
export interface NodeLabelOverflow {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The parts of a node's state its label layout depends on, besides its width. */
export interface NodeLabelLayoutState {
  /** Selection shows bottom handles, which move the label. */
  selected?: boolean;
  /** A node of another type that reuses the id draws another label, or none. */
  type?: string;
}

interface Measurement {
  overflow: NodeLabelOverflow;
  /** Node width the overflow was measured at; a node resized since then counts as its box alone. */
  nodeWidth: number;
}

/**
 * A node's label overflow, kept for each selection state it was drawn in, so a node selected or
 * deselected off screen still has the other state's size to fall back on.
 */
interface RecordedOverflow {
  type: string | undefined;
  selected?: Measurement;
  deselected?: Measurement;
}

/**
 * Overflow last measured for each node, per canvas root (the `.react-flow` element, which is the
 * React Flow store's `domNode`). Entries outlive the node's DOM, so a node that scrolled off screen
 * keeps the size it was last drawn at.
 */
const recordedOverflow = new WeakMap<Element, Map<string, RecordedOverflow>>();

const NO_OVERFLOW: NodeLabelOverflow = { top: 0, right: 0, bottom: 0, left: 0 };

/** Width differences below this (px) are measurement noise, not a resize. */
const NODE_WIDTH_TOLERANCE = 0.5;

interface ScreenBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Whether an element's computed `overflow-x` or `overflow-y` hides what reaches past it. */
function clips(overflow: string): boolean {
  return overflow !== '' && overflow !== 'visible';
}

/**
 * The screen box of what `label` draws: the union of its child elements, which size to their text,
 * rather than the label box, which can be wider (NodeLabel's is 150% of the node). An empty
 * label's double-click box counts too, so a fit keeps room to reach it. On an axis where the label
 * clips its content, the box stops at the label's edges. Undefined when nothing is drawn: a
 * `display: none` label reports zero rects at the viewport's corner, which would read as overflow
 * up to that corner.
 */
function drawnTextRect(label: Element): ScreenBox | undefined {
  const labelRect = label.getBoundingClientRect();
  const rects = label.children.length
    ? Array.from(label.children, (child) => child.getBoundingClientRect())
    : [labelRect];
  let box: ScreenBox | undefined;
  for (const rect of rects) {
    if (rect.width === 0 && rect.height === 0) continue;
    box = box
      ? {
          top: Math.min(box.top, rect.top),
          right: Math.max(box.right, rect.right),
          bottom: Math.max(box.bottom, rect.bottom),
          left: Math.min(box.left, rect.left),
        }
      : { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
  }
  if (!box) return undefined;

  // A label that clips, such as a BPMN lane name cut off at the lane, draws nothing past its box.
  const style = getComputedStyle(label);
  if (clips(style.overflowX)) {
    box.left = Math.max(box.left, labelRect.left);
    box.right = Math.min(box.right, labelRect.right);
  }
  if (clips(style.overflowY)) {
    box.top = Math.max(box.top, labelRect.top);
    box.bottom = Math.min(box.bottom, labelRect.bottom);
  }
  return box;
}

/**
 * Measures how far `label` (a node's `[data-node-part="label"]` element) reaches past its node and
 * records it for the canvas, under the node's `state` at the time. Pass the store's `liveNodes`
 * (its `nodeLookup`) to also drop records of nodes deleted while off screen, whose labels had
 * already unmounted. No-op outside a rendered React Flow node.
 */
export function recordNodeLabelOverflow(
  label: Element,
  state: NodeLabelLayoutState = {},
  liveNodes?: ReadonlyMap<string, unknown>
): void {
  const nodeElement = label.closest<HTMLElement>('.react-flow__node');
  const canvasRoot = nodeElement?.closest('.react-flow');
  const nodeId = nodeElement?.dataset.id;
  if (!nodeElement || !canvasRoot || !nodeId) return;

  const nodeWidth = nodeElement.offsetWidth;
  const nodeRect = nodeElement.getBoundingClientRect();
  // Screen px per flow unit; zero when the node is not laid out (hidden, or happy-dom).
  const scale = nodeWidth > 0 ? nodeRect.width / nodeWidth : 0;
  if (!(scale > 0)) return;

  const textRect = drawnTextRect(label);
  const overflow: NodeLabelOverflow = textRect
    ? {
        top: Math.max(0, (nodeRect.top - textRect.top) / scale),
        right: Math.max(0, (textRect.right - nodeRect.right) / scale),
        bottom: Math.max(0, (textRect.bottom - nodeRect.bottom) / scale),
        left: Math.max(0, (nodeRect.left - textRect.left) / scale),
      }
    : NO_OVERFLOW;

  let canvasOverflow = recordedOverflow.get(canvasRoot);
  if (!canvasOverflow) {
    canvasOverflow = new Map();
    recordedOverflow.set(canvasRoot, canvasOverflow);
  }
  const existing = canvasOverflow.get(nodeId);
  // A node of another type that reuses the id keeps nothing of the old node's record.
  const recorded: RecordedOverflow =
    existing && existing.type === state.type ? existing : { type: state.type };
  recorded[state.selected ? 'selected' : 'deselected'] = { overflow, nodeWidth };
  canvasOverflow.set(nodeId, recorded);

  // More records than nodes means some are for deleted nodes. The node being drawn always counts
  // as live, whatever the store says.
  if (liveNodes && canvasOverflow.size > liveNodes.size) {
    for (const id of canvasOverflow.keys()) {
      if (id !== nodeId && !liveNodes.has(id)) canvasOverflow.delete(id);
    }
  }
}

/** Drops the record for `nodeId`, for a node that has left the canvas. */
export function forgetNodeLabelOverflow(
  canvasRoot: Element | null | undefined,
  nodeId: string
): void {
  if (canvasRoot) recordedOverflow.get(canvasRoot)?.delete(nodeId);
}

/**
 * The overflow recorded for `nodeId` in the canvas rooted at `canvasRoot`, as drawn in the node's
 * current selection state, or else in the other one: a node selected or deselected off screen
 * keeps its last size rather than losing it. Undefined when the node was never rendered there, has
 * since been resized, or, given its current `state`, was replaced by a node of another type.
 */
export function getRecordedNodeLabelOverflow(
  canvasRoot: Element | null | undefined,
  nodeId: string,
  nodeWidth: number,
  state?: NodeLabelLayoutState
): NodeLabelOverflow | undefined {
  const recorded = canvasRoot ? recordedOverflow.get(canvasRoot)?.get(nodeId) : undefined;
  if (!recorded || (state && recorded.type !== state.type)) return undefined;
  const measurements = state?.selected
    ? [recorded.selected, recorded.deselected]
    : [recorded.deselected, recorded.selected];
  for (const measurement of measurements) {
    if (measurement && Math.abs(measurement.nodeWidth - nodeWidth) <= NODE_WIDTH_TOLERANCE)
      return measurement.overflow;
  }
  return undefined;
}

/** The parts of the React Flow store `getNodesBoundsWithLabels` reads. */
export type NodeLabelBoundsState = Pick<ReactFlowState, 'nodeLookup' | 'nodeOrigin' | 'domNode'>;

/**
 * Like React Flow's `getNodesBounds`, but each node's box is grown by the label overflow last
 * recorded for it. React Flow draws every node at least once to measure it, even with
 * `onlyRenderVisibleElements`, so every node rendered through `NodeLabel` has a record. A node
 * without a matching one (not drawn yet, or resized or replaced by another type since) counts as
 * its box alone, as in `getNodesBounds`. A node off screen otherwise keeps the label size it was
 * last drawn with: a node selected or deselected off screen counts at its size in the other state
 * if it was never drawn in this one, and a label whose text changed off screen, or a node of the
 * same type and width that reuses the id, counts at the old size until the node is drawn again.
 * Positions resolve through `nodeLookup`, so nodes inside parents are placed absolutely. Ids
 * missing from the store are skipped; an empty result is a zero rect at the origin.
 *
 * @example
 * const store = useStoreApi();
 * const bounds = getNodesBoundsWithLabels(store.getState(), getNodes());
 */
export function getNodesBoundsWithLabels(
  state: NodeLabelBoundsState,
  nodes: readonly (Node | InternalNode | string)[]
): Rect {
  const { nodeLookup, nodeOrigin, domNode } = state;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const node of nodes) {
    const id = typeof node === 'string' ? node : node.id;
    const internalNode = nodeLookup.get(id);
    if (!internalNode) continue;
    const box = getNodesBounds([id], { nodeLookup, nodeOrigin });
    const overflow =
      getRecordedNodeLabelOverflow(domNode, id, box.width, internalNode) ?? NO_OVERFLOW;

    left = Math.min(left, box.x - overflow.left);
    top = Math.min(top, box.y - overflow.top);
    right = Math.max(right, box.x + box.width + overflow.right);
    bottom = Math.max(bottom, box.y + box.height + overflow.bottom);
  }

  if (left === Number.POSITIVE_INFINITY) return { x: 0, y: 0, width: 0, height: 0 };
  return { x: left, y: top, width: right - left, height: bottom - top };
}
