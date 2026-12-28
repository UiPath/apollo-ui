import type { ReactFlowState, Rect, XYPosition } from '@uipath/apollo-react/canvas/xyflow/react';
import { getCalloutScale, isCalloutShown, rectContains } from './calloutGeometry';
import { getNodeRect, getSourceRect } from './calloutNodes';

export interface PickTarget {
  nodeIds: string[];
  /** Around the nodes, in flow units. */
  box: Rect;
  /** False when a callout cannot show the nodes larger than the canvas does. */
  canOpen: boolean;
}

/** A drag with a shorter side counts as a click, in px. */
const MIN_AREA_SIDE = 8;

type PickState = Pick<
  ReactFlowState,
  'nodes' | 'nodeLookup' | 'nodeOrigin' | 'domNode' | 'transform' | 'width' | 'height'
>;

export function getTarget(state: PickState, nodeIds: string[]): PickTarget {
  const zoom = state.transform[2];
  const box = getSourceRect(state, nodeIds);
  return { nodeIds, box, canOpen: isCalloutShown(getCalloutScale(box, zoom, state), zoom) };
}

/** The area of a drag, or null while it is still a click. Points are in flow units. */
export function getDragArea(start: XYPosition, end: XYPosition, zoom: number): Rect | null {
  const width = Math.abs(start.x - end.x);
  const height = Math.abs(start.y - end.y);
  if (Math.min(width, height) * zoom < MIN_AREA_SIDE) return null;
  return { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width, height };
}

/** The nodes that lie completely in `area`. Their labels may reach out of it. */
export function getTargetIn(state: PickState, area: Rect): PickTarget | null {
  const nodeIds = [...state.nodeLookup.values()]
    .filter((node) => !node.hidden && rectContains(area, getNodeRect(node)))
    .map((node) => node.id);
  return nodeIds.length > 0 ? getTarget(state, nodeIds) : null;
}

/** The topmost node at `point` that a callout can enlarge, so not a pool that fills the canvas. */
export function getTargetAt(state: PickState, point: XYPosition): PickTarget | null {
  let topmost: PickTarget | null = null;
  let topmostZ = Number.NEGATIVE_INFINITY;
  for (const { id, hidden, internals } of state.nodeLookup.values()) {
    if (hidden || internals.z < topmostZ) continue;
    const target = getTarget(state, [id]);
    if (target.canOpen && rectContains(target.box, { ...point, width: 0, height: 0 })) {
      topmost = target;
      topmostZ = internals.z;
    }
  }
  return topmost;
}
