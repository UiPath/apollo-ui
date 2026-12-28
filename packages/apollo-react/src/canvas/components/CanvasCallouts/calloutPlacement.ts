import type { ReactFlowState, Rect, XYPosition } from '@uipath/apollo-react/canvas/xyflow/react';
import { getRecordedNodeLabelOverflow } from '../../utils/nodeLabelBounds';
import {
  flowToCanvas,
  growRect,
  overlapArea,
  rectCenter,
  rectContains,
  rectsOverlap,
  type Size,
} from './calloutGeometry';
import { getNodeRect } from './calloutNodes';

/** What is on the canvas already, in px of the canvas. */
export interface CalloutObstacles {
  /** Never covered: the host's panels and the other cards. */
  blocked: Rect[];
  /** Nodes with their labels. Covered only when nothing else is free. */
  nodes: Rect[];
  /** Sources of the other callouts, worse to cover than another node. */
  sources: Rect[];
  /** Thin boxes along the edges, better to cover than a node. */
  edges: Rect[];
}

export interface CalloutPlacementInput {
  /** Size of the card at a factor. Its header and padding do not shrink. */
  getCardSize: (factor: number) => Size;
  source: Rect;
  canvas: Size;
  obstacles: CalloutObstacles;
  /** Smallest share of the wanted size that still makes the callout worth opening. */
  minFactor: number;
}

export interface CalloutPlacement {
  center: XYPosition;
  /** 1 is the wanted size, less when only a smaller card fits. */
  factor: number;
}

/** Side of one cell of the search grid, in px. */
const CELL = 16;
const FACTORS = [1, 0.85, 0.7];

const NODE_WEIGHT = 1;
const EDGE_WEIGHT = 0.15;
const SOURCE_WEIGHT = 2;

// What a position costs: covering the diagram counts most, then a smaller card, then the distance.
const COVER_COST = 10;
const DISTANCE_COST = 2;
const SHRINK_COST = 1.2;

const EDGE_BOX_MARGIN = 2;
const BLOCKED_MARGIN = 8;
const SOURCE_MARGIN = 10;

const boxBetween = (a: XYPosition, b: XYPosition): Rect =>
  growRect(
    {
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    },
    EDGE_BOX_MARGIN
  );

/** Everything a card should stay away from. `layer` holds the callouts, whose content is skipped. */
export function collectObstacles(
  state: Pick<
    ReactFlowState,
    'nodeLookup' | 'edges' | 'transform' | 'domNode' | 'width' | 'height'
  >,
  layer: Element | null
): CalloutObstacles {
  const { nodeLookup, transform, domNode } = state;
  const canvas: Rect = { x: 0, y: 0, width: state.width, height: state.height };

  const parentIds = new Set<string>();
  for (const node of nodeLookup.values()) if (node.parentId) parentIds.add(node.parentId);

  const nodes: Rect[] = [];
  for (const node of nodeLookup.values()) {
    // A container shows through its children: the empty part of it is free space.
    if (node.hidden || parentIds.has(node.id)) continue;
    const box = getNodeRect(node);
    const label = getRecordedNodeLabelOverflow(domNode, node.id, box.width, node);
    const rect = flowToCanvas(transform, {
      x: box.x - (label?.left ?? 0),
      y: box.y - (label?.top ?? 0),
      width: box.width + (label?.left ?? 0) + (label?.right ?? 0),
      height: box.height + (label?.top ?? 0) + (label?.bottom ?? 0),
    });
    if (rectsOverlap(rect, canvas)) nodes.push(rect);
  }

  // An edge counts as an orthogonal line through the middle, which is close enough to rate a place.
  const edges: Rect[] = [];
  for (const edge of state.edges) {
    const source = nodeLookup.get(edge.source);
    const target = nodeLookup.get(edge.target);
    if (!source || !target || edge.hidden) continue;
    const from = rectCenter(flowToCanvas(transform, getNodeRect(source)));
    const to = rectCenter(flowToCanvas(transform, getNodeRect(target)));
    const middle = (from.x + to.x) / 2;
    const bends = [from, { x: middle, y: from.y }, { x: middle, y: to.y }, to] as const;
    for (const box of [
      boxBetween(bends[0], bends[1]),
      boxBetween(bends[1], bends[2]),
      boxBetween(bends[2], bends[3]),
    ])
      if (rectsOverlap(box, canvas)) edges.push(box);
  }

  const blocked: Rect[] = [];
  if (domNode) {
    const root = domNode.getBoundingClientRect();
    for (const element of domNode.querySelectorAll('.react-flow__panel')) {
      if (layer?.contains(element)) continue;
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width && height)
        blocked.push(growRect({ x: x - root.x, y: y - root.y, width, height }, BLOCKED_MARGIN));
    }
  }

  return { blocked, nodes, edges, sources: [] };
}

/**
 * Share of a card that lies on the diagram, weighted as the search weighs it. Infinity when the
 * card is in a place it may not take.
 */
export function getCoverage(
  card: Rect,
  { source, canvas, obstacles }: Pick<CalloutPlacementInput, 'source' | 'canvas' | 'obstacles'>
): number {
  if (
    !rectContains({ x: 0, y: 0, ...canvas }, card) ||
    rectsOverlap(card, source) ||
    obstacles.blocked.some((rect) => rectsOverlap(card, rect))
  )
    return Number.POSITIVE_INFINITY;
  const covered = (rects: Rect[], weight: number) =>
    rects.reduce((sum, rect) => sum + overlapArea(card, rect) * weight, 0);
  return (
    (covered(obstacles.nodes, NODE_WEIGHT) +
      covered(obstacles.edges, EDGE_WEIGHT) +
      covered(obstacles.sources, SOURCE_WEIGHT)) /
    (card.width * card.height)
  );
}

function getDistance(a: Rect, b: Rect): number {
  const dx = Math.max(0, b.x - a.x - a.width, a.x - b.x - b.width);
  const dy = Math.max(0, b.y - a.y - a.height, a.y - b.y - b.height);
  return Math.hypot(dx, dy);
}

/** A grid of weights whose sum over any block of cells takes four lookups (a summed-area table). */
function createWeightGrid(cols: number, rows: number, layers: [rects: Rect[], weight: number][]) {
  const weights = new Float32Array(cols * rows);
  for (const [rects, weight] of layers) {
    for (const rect of rects) {
      const left = Math.max(0, Math.floor(rect.x / CELL));
      const top = Math.max(0, Math.floor(rect.y / CELL));
      const right = Math.min(cols - 1, Math.floor((rect.x + rect.width) / CELL));
      const bottom = Math.min(rows - 1, Math.floor((rect.y + rect.height) / CELL));
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const cell = y * cols + x;
          weights[cell] = Math.max(weights[cell]!, weight);
        }
    }
  }

  const stride = cols + 1;
  const sums = new Float64Array(stride * (rows + 1));
  for (let y = 0; y < rows; y++) {
    let line = 0;
    for (let x = 0; x < cols; x++) {
      line += weights[y * cols + x]!;
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1]! + line;
    }
  }
  return (left: number, top: number, right: number, bottom: number) =>
    sums[bottom * stride + right]! -
    sums[top * stride + right]! -
    sums[bottom * stride + left]! +
    sums[top * stride + left]!;
}

/**
 * Rates every place on a grid and takes the best one. A card never lies on its source, on a panel or
 * on another card. It covers as little of the diagram as it can, prefers a smaller card over a
 * covered node, and stays close to its source. With no place left it goes to the top centre.
 */
export function placeCallout(input: CalloutPlacementInput): CalloutPlacement {
  const { source, canvas, obstacles } = input;
  const cols = Math.floor(canvas.width / CELL);
  const rows = Math.floor(canvas.height / CELL);
  const blockedIn = createWeightGrid(cols, rows, [
    [[...obstacles.blocked, growRect(source, SOURCE_MARGIN)], 1],
  ]);
  const coveredIn = createWeightGrid(cols, rows, [
    [obstacles.edges, EDGE_WEIGHT],
    [obstacles.nodes, NODE_WEIGHT],
    [obstacles.sources, SOURCE_WEIGHT],
  ]);
  const diagonal = Math.hypot(canvas.width, canvas.height);

  let best: (CalloutPlacement & { cost: number }) | undefined;
  for (const factor of FACTORS) {
    if (factor < 1 && factor < input.minFactor) continue;
    const card = input.getCardSize(factor);
    const w = Math.ceil(card.width / CELL);
    const h = Math.ceil(card.height / CELL);
    // The outer cells stay free, so a card never touches the border of the canvas.
    for (let y = 1; y + h < rows; y++)
      for (let x = 1; x + w < cols; x++) {
        if (blockedIn(x, y, x + w, y + h) > 0) continue;
        const rect = { x: x * CELL, y: y * CELL, ...card };
        const cost =
          (coveredIn(x, y, x + w, y + h) / (w * h)) * COVER_COST +
          (getDistance(rect, source) / diagonal) * DISTANCE_COST +
          (1 - factor) * SHRINK_COST;
        if (!best || cost < best.cost) best = { center: rectCenter(rect), factor, cost };
      }
  }
  if (best) return { center: best.center, factor: best.factor };
  return { center: { x: canvas.width / 2, y: CELL + input.getCardSize(1).height / 2 }, factor: 1 };
}
