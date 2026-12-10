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
 * Round and square nodes draw their label absolutely positioned below the box, so React Flow's
 * measured node size, and everything built on it (`getNodesBounds`, `fitView`), leaves it out.
 */
export interface NodeLabelOverflow {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface RecordedOverflow {
  overflow: NodeLabelOverflow;
  /** Node width the overflow was measured at; a node resized since then counts as its box alone. */
  nodeWidth: number;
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

/**
 * Measures how far `label` (a node's `[data-node-part="label"]` element) reaches past its node and
 * records it for the canvas. No-op outside a rendered React Flow node.
 */
export function recordNodeLabelOverflow(label: Element): void {
  const nodeElement = label.closest<HTMLElement>('.react-flow__node');
  const canvasRoot = nodeElement?.closest('.react-flow');
  const nodeId = nodeElement?.dataset.id;
  if (!nodeElement || !canvasRoot || !nodeId) return;

  const nodeWidth = nodeElement.offsetWidth;
  const nodeRect = nodeElement.getBoundingClientRect();
  // Screen px per flow unit; zero when the node is not laid out (hidden, or jsdom).
  const scale = nodeWidth > 0 ? nodeRect.width / nodeWidth : 0;
  if (!(scale > 0)) return;

  const labelRect = label.getBoundingClientRect();
  // A label that is not drawn (`display: none`) reports a zero rect at the viewport's corner, which
  // would read as overflow up to that corner. It reaches nowhere, so it records as none.
  const drawn = labelRect.width > 0 || labelRect.height > 0;
  const overflow: NodeLabelOverflow = drawn
    ? {
        top: Math.max(0, (nodeRect.top - labelRect.top) / scale),
        right: Math.max(0, (labelRect.right - nodeRect.right) / scale),
        bottom: Math.max(0, (labelRect.bottom - nodeRect.bottom) / scale),
        left: Math.max(0, (nodeRect.left - labelRect.left) / scale),
      }
    : NO_OVERFLOW;

  let canvasOverflow = recordedOverflow.get(canvasRoot);
  if (!canvasOverflow) {
    canvasOverflow = new Map();
    recordedOverflow.set(canvasRoot, canvasOverflow);
  }
  canvasOverflow.set(nodeId, { overflow, nodeWidth });
}

/**
 * The overflow recorded for `nodeId` in the canvas rooted at `canvasRoot`, or undefined when the
 * node was never rendered there or has been resized since.
 */
export function getRecordedNodeLabelOverflow(
  canvasRoot: Element | null | undefined,
  nodeId: string,
  nodeWidth: number
): NodeLabelOverflow | undefined {
  const recorded = canvasRoot ? recordedOverflow.get(canvasRoot)?.get(nodeId) : undefined;
  if (!recorded || Math.abs(recorded.nodeWidth - nodeWidth) > NODE_WIDTH_TOLERANCE)
    return undefined;
  return recorded.overflow;
}

/** The parts of the React Flow store `getNodesBoundsWithLabels` reads. */
export type NodeLabelBoundsState = Pick<ReactFlowState, 'nodeLookup' | 'nodeOrigin' | 'domNode'>;

/**
 * Like React Flow's `getNodesBounds`, but each node's box is grown by the label overflow last
 * recorded for it. React Flow draws every node at least once to measure it, even with
 * `onlyRenderVisibleElements`, so every node rendered through `NodeLabel` has a record. A node
 * without one (not drawn yet, or resized since) counts as its box alone, as in `getNodesBounds`.
 * A node off screen keeps the label size it was last drawn with: a label changed while the node is
 * off screen counts at its old size until the node is drawn again. Records for nodes no longer in
 * the store are dropped here. Positions resolve through `nodeLookup`, so nodes inside parents are placed absolutely. Ids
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
    if (!nodeLookup.has(id)) continue;
    const box = getNodesBounds([id], { nodeLookup, nodeOrigin });
    const overflow = getRecordedNodeLabelOverflow(domNode, id, box.width) ?? NO_OVERFLOW;

    left = Math.min(left, box.x - overflow.left);
    top = Math.min(top, box.y - overflow.top);
    right = Math.max(right, box.x + box.width + overflow.right);
    bottom = Math.max(bottom, box.y + box.height + overflow.bottom);
  }

  dropRecordsOfRemovedNodes(domNode, nodeLookup);

  if (left === Number.POSITIVE_INFINITY) return { x: 0, y: 0, width: 0, height: 0 };
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function dropRecordsOfRemovedNodes(
  canvasRoot: Element | null | undefined,
  nodeLookup: NodeLabelBoundsState['nodeLookup']
): void {
  const canvasOverflow = canvasRoot ? recordedOverflow.get(canvasRoot) : undefined;
  if (!canvasOverflow) return;
  for (const nodeId of canvasOverflow.keys()) {
    if (!nodeLookup.has(nodeId)) canvasOverflow.delete(nodeId);
  }
}
