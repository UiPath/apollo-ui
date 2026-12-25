import type { ReactFlowState, useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';

// A multi-selection, of nodes, flows or both, hides every element's toolbar, "+" and handles, as
// in BPMN today. Read from the store, since a host that renders its own ReactFlow has no Flow
// selection provider.
const countSelected = (items: readonly { selected?: boolean }[], count: number) => {
  for (const item of items) {
    if (item.selected && ++count > 1) break;
  }
  return count;
};
// Every selected or hovered element reads this on each store update, a pan or zoom included, so
// it is worked out once for the nodes and flows the store holds.
const severalCache = new WeakMap<ReactFlowState['nodes'], { edges: unknown; several: boolean }>();
export const selectSeveralSelected = ({ nodes, edges }: ReactFlowState) => {
  const cached = severalCache.get(nodes);
  if (cached?.edges === edges) return cached.several;
  const several = countSelected(edges, countSelected(nodes, 0)) > 1;
  severalCache.set(nodes, { edges, several });
  return several;
};
// For an element that could show none of them, so it does not scan the selection.
export const selectNotSeveral = () => false;

/**
 * A click on an edge's label, which sits outside the edge's own element: selects the edge as a
 * click on its path would, a modifier-click taking a selected edge out of the selection. Returns
 * whether it selected the edge.
 */
export function clickEdgeLabel(store: ReturnType<typeof useStoreApi>, edgeId: string) {
  const {
    addSelectedEdges,
    edgeLookup,
    elementsSelectable,
    multiSelectionActive,
    unselectNodesAndEdges,
  } = store.getState();
  const edge = edgeLookup.get(edgeId);
  // An edge's own setting wins over the canvas's.
  if (!edge || !(edge.selectable ?? elementsSelectable)) return false;
  store.setState({ nodesSelectionActive: false });
  if (edge.selected && multiSelectionActive) {
    unselectNodesAndEdges({ nodes: [], edges: [edge] });
    return false;
  }
  addSelectedEdges([edgeId]);
  return true;
}
