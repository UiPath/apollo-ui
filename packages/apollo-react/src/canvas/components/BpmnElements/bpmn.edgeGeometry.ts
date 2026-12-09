import type { Point } from '../Edges/shared/types';
import type { EdgeToolbarPositionData } from '../Toolbar/EdgeToolbar/EdgeToolbar.types';

// The edge toolbar's bar, as the node toolbar: 24px buttons 4px apart, inside 4px of padding and a
// 1px border, and at least 40px across.
const BUTTON_SIZE = 24;
const BUTTON_GAP = 4;
const BAR_INSET = 5;
const BAR_THICKNESS = 40;
// From the path to the toolbar's near edge. An unplaced label keeps the same gap on the other side.
const PATH_GAP = 10;
// Toolbar center, measured from the path.
const TOOLBAR_OFFSET = PATH_GAP + BAR_THICKNESS / 2;
// How far a dragged label's center may stray from the path, as BPMN keeps it today.
const LABEL_REACH = 40;
// Space kept between a label and a toolbar moved off it.
const LABEL_GAP = 4;
// Reaches past that space, and past the 0-4px between the toolbar and the path's hit area.
const HOVER_BRIDGE = LABEL_GAP + 4;

type Box = { center: Point; width: number; height: number };
export type ToolbarPlacement = {
  positioning: EdgeToolbarPositionData;
  bridge: { side: 'left' | 'bottom'; size: number };
  /** The direction the toolbar's box was sized for, so the buttons lay out to fit it. */
  layout: 'row' | 'column';
};

export const overlaps = (a: Box, b: Box, margin: number) =>
  Math.abs(a.center.x - b.center.x) < (a.width + b.width) / 2 + margin &&
  Math.abs(a.center.y - b.center.y) < (a.height + b.height) / 2 + margin;

/** Whether the segment the anchor lies on runs more up and down than across. */
export function runsVertically(anchor: Point, pathPoints: readonly Point[]): boolean {
  let nearest = Number.POSITIVE_INFINITY;
  let vertical = false;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i]!;
    const b = pathPoints[i + 1]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const detour =
      Math.hypot(anchor.x - a.x, anchor.y - a.y) + Math.hypot(b.x - anchor.x, b.y - anchor.y);
    if (detour - length < nearest) {
      nearest = detour - length;
      vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
    }
  }
  return vertical;
}

export const NO_OFFSET: Point = { x: 0, y: 0 };

/**
 * How far an unplaced label moves off the midpoint while its flow is selected, opposite the
 * toolbar: below a horizontal run, left of a vertical one. It is placed by its near edge, so a
 * label that wraps grows away from the path.
 */
export function selectedLabelOffset(
  vertical: boolean,
  size: { width: number; height: number }
): Point {
  return vertical
    ? { x: -PATH_GAP - size.width / 2, y: 0 }
    : { x: 0, y: PATH_GAP + size.height / 2 };
}

export function nearestOnPath(point: Point, pathPoints: readonly Point[]): Point {
  let nearest = pathPoints[0] ?? point;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i]!;
    const b = pathPoints[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t =
      lengthSquared === 0
        ? 0
        : Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
    const candidate = { x: a.x + t * dx, y: a.y + t * dy };
    const distance = Math.hypot(point.x - candidate.x, point.y - candidate.y);
    if (distance < best) {
      best = distance;
      nearest = candidate;
    }
  }
  return nearest;
}

/** Holds a label's center within `LABEL_REACH` of the nearest point on the path. */
export function clampLabel(center: Point, pathPoints: readonly Point[]): Point {
  const near = nearestOnPath(center, pathPoints);
  const distance = Math.hypot(center.x - near.x, center.y - near.y);
  if (distance <= LABEL_REACH) return center;
  const scale = LABEL_REACH / distance;
  return { x: near.x + (center.x - near.x) * scale, y: near.y + (center.y - near.y) * scale };
}

/**
 * Fixed toolbar spot at the path's midpoint, in place of apollo's pointer-following one: above a
 * horizontal run, beside a vertical run. Only a label that would sit under it moves it, to just
 * above the label, however many lines the label runs to.
 */
export function placeToolbar(
  anchor: Point,
  vertical: boolean,
  label: Box | null,
  buttons: number
): ToolbarPlacement {
  // A column beside a vertical run, so the buttons do not reach back across the path.
  const span = Math.max(
    2 * BAR_INSET + buttons * BUTTON_SIZE + (buttons - 1) * BUTTON_GAP,
    BAR_THICKNESS
  );
  const toolbar: Box = vertical
    ? { center: { x: anchor.x + TOOLBAR_OFFSET, y: anchor.y }, width: BAR_THICKNESS, height: span }
    : { center: { x: anchor.x, y: anchor.y - TOOLBAR_OFFSET }, width: span, height: BAR_THICKNESS };

  if (label && overlaps(toolbar, label, LABEL_GAP)) {
    const y = label.center.y - label.height / 2 - LABEL_GAP - BAR_THICKNESS / 2;
    return {
      positioning: { pathPosition: anchor, offsetPosition: { x: label.center.x, y } },
      bridge: { side: 'bottom', size: HOVER_BRIDGE },
      layout: 'row',
    };
  }
  return {
    positioning: { pathPosition: anchor, offsetPosition: toolbar.center },
    bridge: { side: vertical ? 'left' : 'bottom', size: HOVER_BRIDGE },
    layout: vertical ? 'column' : 'row',
  };
}

/** Unit direction of travel along the first or last segment that has any length. */
export function segmentDirection(
  points: readonly Point[],
  end: 'first' | 'last'
): Point | undefined {
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const from = end === 'first' ? points[i]! : points[last - i - 1]!;
    const to = end === 'first' ? points[i + 1]! : points[last - i]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length > 0) return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  }
  return undefined;
}
