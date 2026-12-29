import type { ReactFlowState } from '@uipath/apollo-react/canvas/xyflow/react';

// Read on each store update of a drag, so it is worked out once for the nodes the store holds.
const draggingCache = new WeakMap<ReactFlowState['nodes'], boolean>();

/**
 * Whether any node on the canvas is being dragged, for an element the pointer passes over to keep
 * its controls hidden. Changes only as a drag starts or ends. Reads `node.dragging`, which
 * `applyNodeChanges` sets, so a host that applies xyflow's node changes itself must keep it.
 */
export const selectAnyNodeDragging = ({ nodes }: ReactFlowState) => {
  let dragging = draggingCache.get(nodes);
  if (dragging === undefined) {
    dragging = nodes.some((node) => node.dragging);
    draggingCache.set(nodes, dragging);
  }
  return dragging;
};
// For an element that shows no controls, so a drag starting or ending does not re-render it.
export const selectNotDragging = () => false;
