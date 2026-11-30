import { DEFAULT_NODE_SIZE } from '../constants';
import { snapDownToGrid, snapToGrid, snapUpToGrid } from './NodeUtils';

export type AlignmentType = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributionDirection = 'horizontal' | 'vertical';

/** What arranging reads of a node: where it is and how big it is drawn. */
export interface ArrangeableNode {
  id: string;
  position: { x: number; y: number };
  measured?: { width?: number; height?: number };
  width?: number;
  height?: number;
}

const widthOf = (node: ArrangeableNode) => node.measured?.width ?? node.width ?? DEFAULT_NODE_SIZE;
const heightOf = (node: ArrangeableNode) =>
  node.measured?.height ?? node.height ?? DEFAULT_NODE_SIZE;

const moveTo = <T extends ArrangeableNode>(node: T, patch: { x?: number; y?: number }): T => ({
  ...node,
  position: { ...node.position, ...patch },
});

/**
 * Lines the nodes up on an edge or a centre line. The shared edge or centre line is snapped to the
 * grid once, so the nodes line up exactly even where that leaves a node off the grid. A centre is
 * the average of the nodes' geometric centres, so nodes of different sizes share one axis.
 *
 * Reads `position`, which is relative to the parent, so give it nodes that share one parent.
 * Returns new node objects in the input order and leaves the input as it is; fewer than two nodes
 * come back unchanged.
 */
export function alignNodes<T extends ArrangeableNode>(nodes: T[], alignment: AlignmentType): T[] {
  if (nodes.length < 2) return nodes;
  const averageOf = (centre: (node: T) => number) =>
    nodes.reduce((sum, node) => sum + centre(node), 0) / nodes.length;

  switch (alignment) {
    case 'left': {
      const x = snapToGrid(Math.min(...nodes.map((node) => node.position.x)));
      return nodes.map((node) => moveTo(node, { x }));
    }
    case 'center': {
      const centre = snapToGrid(averageOf((node) => node.position.x + widthOf(node) / 2));
      return nodes.map((node) => moveTo(node, { x: centre - widthOf(node) / 2 }));
    }
    case 'right': {
      const right = snapToGrid(Math.max(...nodes.map((node) => node.position.x + widthOf(node))));
      return nodes.map((node) => moveTo(node, { x: right - widthOf(node) }));
    }
    case 'top': {
      const y = snapToGrid(Math.min(...nodes.map((node) => node.position.y)));
      return nodes.map((node) => moveTo(node, { y }));
    }
    case 'middle': {
      const centre = snapToGrid(averageOf((node) => node.position.y + heightOf(node) / 2));
      return nodes.map((node) => moveTo(node, { y: centre - heightOf(node) / 2 }));
    }
    case 'bottom': {
      const bottom = snapToGrid(Math.max(...nodes.map((node) => node.position.y + heightOf(node))));
      return nodes.map((node) => moveTo(node, { y: bottom - heightOf(node) }));
    }
    default:
      return nodes;
  }
}

/**
 * The grid point nearest `value` between `min` and `max`, or `value` itself where none lies between.
 * `min` is where the previous box ends; past `max` the next box would no longer fit before its own
 * place. Snapping freely could push a box into a neighbour when the gaps are smaller than the grid.
 */
const snapWithin = (value: number, min: number, max: number) => {
  const snapped = snapToGrid(value);
  if (snapped >= min && snapped <= max) return snapped;
  const inside = snapped < min ? snapUpToGrid(min) : snapDownToGrid(max);
  return inside >= min && inside <= max ? inside : value;
};

/**
 * Spaces the nodes so the gaps between their boxes are equal along one axis, snapped to the grid.
 * Equal gaps, not equal positions: with mixed sizes, equal positions push a node against a wide
 * neighbour. The first and last node stay put. Nodes that start clear of each other stay clear.
 * Nodes too large to fit between the first and the last, such as a column distributed
 * horizontally, come back unchanged: no equal gap of zero or more exists.
 *
 * Reads `position`, which is relative to the parent, so give it nodes that share one parent.
 * Returns new node objects in the input order; fewer than three come back unchanged.
 */
export function distributeNodes<T extends ArrangeableNode>(
  nodes: T[],
  direction: DistributionDirection
): T[] {
  if (nodes.length < 3) return nodes;
  const axis = direction === 'horizontal' ? 'x' : 'y';
  const sizeOf = direction === 'horizontal' ? widthOf : heightOf;
  const sorted = [...nodes].sort((a, b) => a.position[axis] - b.position[axis]);
  const first = sorted[0] as T;
  const last = sorted[sorted.length - 1] as T;
  const span = last.position[axis] + sizeOf(last) - first.position[axis];
  const sizes = sorted.reduce((sum, node) => sum + sizeOf(node), 0);
  if (span < sizes) return nodes;
  const gap = (span - sizes) / (sorted.length - 1);

  // Advanced unsnapped: moving on from each snapped position would add up the rounding, and with
  // more than three nodes a node could land on the next one.
  let cursor = first.position[axis] + sizeOf(first) + gap;
  let previousEnd = cursor - gap;
  const moved = new Map<string, T>();
  for (const node of sorted.slice(1, -1)) {
    const along = snapWithin(cursor, previousEnd, cursor + gap);
    previousEnd = along + sizeOf(node);
    cursor += sizeOf(node) + gap;
    moved.set(node.id, moveTo(node, { [axis]: along }));
  }
  return nodes.map((node) => moved.get(node.id) ?? node);
}
