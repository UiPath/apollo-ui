/**
 * Geometry of the node outlines that differ from their bounding box, shared by the renderer
 * (`BaseNodeOutline`) and routers that end lines on the drawn outline.
 */
import { NODE_CONTAINER_RADIUS_RATIO } from '../constants';
import type { NodeShape } from '../schema';

type Point = { x: number; y: number };

/** Inset so the stroke sits inside the box rather than half-outside it. */
export const OUTLINE_EDGE = 0.5;

/**
 * How deep a corner cut or a bottom wave reaches, as a share of node height.
 *
 * Proportioned after the shapes DMN editors draw: a corner cut about a third of the height, and
 * a wave about a sixth of it troughing a fifth of the way across.
 */
const CUT_RATIO = 0.32;
const MAX_CUT = 18;
const WAVE_RATIO = 0.16;
const MAX_WAVE = 14;

/** How far the `clipped` shape's corner cuts reach along each side. */
export const outlineCut = (height: number): number => Math.min(height * CUT_RATIO, MAX_CUT);

/** How far the `document` shape's wave rises above its bottom. */
export const outlineWave = (height: number): number => Math.min(height * WAVE_RATIO, MAX_WAVE);

/** A cubic Bézier segment: start, two control points, end. */
export type CubicSegment = [Point, Point, Point, Point];

/**
 * The `document` shape's bottom, from the foot of its right side to the foot of its left: a long
 * fall into a trough about a fifth of the way across, then a short rise to the left edge, which
 * finishes lower than the right. Every control point stays at or above the bottom.
 */
export function documentWave(width: number, height: number): [CubicSegment, CubicSegment] {
  const right = width - OUTLINE_EDGE;
  const bottom = height - OUTLINE_EDGE;
  const wave = outlineWave(height);
  const crest = bottom - wave;
  return [
    [
      { x: right, y: crest },
      { x: width * 0.66, y: crest },
      { x: width * 0.45, y: bottom },
      { x: width * 0.2, y: bottom },
    ],
    [
      { x: width * 0.2, y: bottom },
      { x: width * 0.1, y: bottom },
      { x: width * 0.04, y: bottom - wave * 0.5 },
      { x: OUTLINE_EDGE, y: bottom - wave * 0.8 },
    ],
  ];
}

export type OutlineSide = 'top' | 'bottom' | 'left' | 'right';

/**
 * How far inside its bounding box a node's drawn outline lies at a point on one side: `along` is
 * measured from the box's left edge for the top and bottom, from its top edge for the sides.
 * Follows BaseNode's rounded corners, a pill's round ends, a circle's ellipse, the cut corners and
 * the document's wave; zero on straight parts and for shapes it doesn't know (`container`).
 */
export function outlineInset(
  shape: NodeShape | undefined,
  width: number,
  height: number,
  side: OutlineSide,
  along: number
): number {
  const horizontal = side === 'top' || side === 'bottom';
  const length = horizontal ? width : height;
  const t = Math.min(Math.max(along, 0), length);

  switch (shape) {
    case 'pill':
      // Fully round ends (`rounded-full`): a quarter circle of the short side's half at each corner.
      return cornerInset(Math.min(width, height) / 2, t, length);
    case 'circle': {
      // A 50% radius: an ellipse filling the box, a circle only when the node is square.
      const along = horizontal ? width / 2 : height / 2;
      const across = horizontal ? height / 2 : width / 2;
      const u = (t - along) / along;
      return across * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
    }
    case 'square':
    case 'rectangle':
    case undefined:
      // Rounded corners (`--node-radius`, a third of the short side). A node with a footer draws
      // a 16px radius instead, which this can't tell, so near its corners an end would sit inside
      // the card: footer nodes aren't supported with border attachment yet.
      return cornerInset(Math.min(width, height) * NODE_CONTAINER_RADIUS_RATIO, t, length);
    case 'clipped': {
      // 45° cuts at the top-left and bottom-right corners.
      const cut = outlineCut(height);
      if (side === 'top' || side === 'left') return Math.max(0, cut - t);
      return Math.max(0, t - (length - cut));
    }
    case 'document': {
      const [fall, rise] = documentWave(width, height);
      if (side === 'top') return 0;
      if (side === 'bottom') {
        const segment = t >= fall[3].x ? fall : rise;
        return height - pointAt(segment, 'x', t).y;
      }
      if (side === 'right') return t <= fall[0].y ? 0 : width - pointAt(fall, 'y', t).x;
      return t <= rise[3].y ? 0 : pointAt(rise, 'y', t).x;
    }
    default:
      return 0;
  }
}

/** Inset at `t` along a side of `length` whose two ends round off with radius `r`. */
function cornerInset(r: number, t: number, length: number): number {
  const d = Math.min(t, length - t);
  return d < r ? r - Math.sqrt(r * r - (r - d) * (r - d)) : 0;
}

/** The point on a segment whose `axis` coordinate is `value`; the segment is monotone in it. */
function pointAt(segment: CubicSegment, axis: 'x' | 'y', value: number): Point {
  const at = (t: number): Point => {
    const u = 1 - t;
    const [p0, p1, p2, p3] = segment;
    const mix = (k: 'x' | 'y') =>
      u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k];
    return { x: mix('x'), y: mix('y') };
  };
  const rising = segment[3][axis] >= segment[0][axis];
  const lo = Math.min(segment[0][axis], segment[3][axis]);
  const hi = Math.max(segment[0][axis], segment[3][axis]);
  const target = Math.min(Math.max(value, lo), hi);
  let a = 0;
  let b = 1;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (at(m)[axis] < target === rising) a = m;
    else b = m;
  }
  return at((a + b) / 2);
}
