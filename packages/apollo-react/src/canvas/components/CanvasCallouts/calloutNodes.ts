import type {
  Edge,
  InternalNode,
  Node,
  ReactFlowState,
  Rect,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { getNodesBoundsWithLabels, type NodeLabelBoundsState } from '../../utils/nodeLabelBounds';

type NodesState = Pick<ReactFlowState, 'nodes'>;

export const getNodeRect = (node: InternalNode): Rect => ({
  ...node.internals.positionAbsolute,
  width: node.measured.width ?? 0,
  height: node.measured.height ?? 0,
});

/** The chosen nodes and everything in them, such as the steps of a loop. Without hidden nodes. */
function getShownIds({ nodes }: NodesState, nodeIds: readonly string[]): Set<string> {
  const chosen = new Set(nodeIds);
  const shown = new Set<string>();
  // React Flow keeps parents before their children.
  for (const { id, parentId, hidden } of nodes) {
    if (!hidden && (chosen.has(id) || (parentId && shown.has(parentId)))) shown.add(id);
  }
  return shown;
}

/** The box around what a callout shows, with labels, in flow units. Zero-sized without nodes. */
export function getSourceRect(
  state: NodesState & NodeLabelBoundsState,
  nodeIds: readonly string[]
): Rect {
  return getNodesBoundsWithLabels(state, [...getShownIds(state, nodeIds)]);
}

/** React Flow measures on the screen and divides by the zoom, so a small canvas reports 83.9999 for 84. */
const removeMeasuringError = (value: number) => Math.round(value * 100) / 100;

/**
 * What a callout draws: the chosen nodes with everything in them, and every edge that starts or ends
 * there. The node at the other end of an edge comes along hidden, because the edge needs its place.
 * A selection on the canvas does not show in a callout.
 */
export function getCalloutElements(
  { nodes, edges }: Pick<ReactFlowState, 'nodes' | 'edges'>,
  nodeIds: readonly string[]
): { nodes: Node[]; edges: Edge[] } {
  const shown = getShownIds({ nodes }, nodeIds);
  const drawnEdges = edges
    .filter(({ source, target }) => shown.has(source) || shown.has(target))
    .map((edge) => (edge.selected ? { ...edge, selected: false } : edge));
  const ends = new Set(drawnEdges.flatMap(({ source, target }) => [source, target]));
  return {
    nodes: nodes
      .filter(({ id }) => shown.has(id) || ends.has(id))
      .map((node) => ({
        ...node,
        selected: false,
        dragging: false,
        hidden: !shown.has(node.id),
      })),
    edges: drawnEdges,
  };
}

/**
 * Gives the nodes of a callout the sizes and handle positions that the canvas measured, so the
 * callout draws the edges as the canvas does, in its first render. `measured` has the canvas's
 * node for each of `nodes`.
 */
export function addMeasurements(
  nodes: Node[],
  measured: readonly (InternalNode | undefined)[]
): Node[] {
  const shown = new Set(nodes.filter(({ hidden }) => !hidden).map(({ id }) => id));
  return nodes.map((node, index): Node => {
    const internal = measured[index];
    const bounds = internal?.internals.handleBounds;
    const copy: Node = {
      ...node,
      measured: internal?.measured,
      handles:
        bounds &&
        [...(bounds.source ?? []), ...(bounds.target ?? [])].map((handle) => ({
          ...handle,
          x: removeMeasuringError(handle.x),
          y: removeMeasuringError(handle.y),
        })),
    };
    if (!internal || !node.parentId || shown.has(node.parentId)) return copy;
    // Its parent is not in the callout, such as the lane of a task.
    return {
      ...copy,
      parentId: undefined,
      extent: undefined,
      position: internal.internals.positionAbsolute,
      origin: [0, 0],
    };
  });
}
