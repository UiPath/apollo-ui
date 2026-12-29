import {
  Position,
  type Rect,
  type Transform,
  type XYPosition,
} from '@uipath/apollo-react/canvas/xyflow/react';
import {
  CALLOUT_CANVAS_INSET,
  CALLOUT_CONTENT_PADDING,
  CALLOUT_HEADER_HEIGHT,
  CALLOUT_MAX_CANVAS_SHARE,
  CALLOUT_MAX_CONTENT_SIZE,
  CALLOUT_MAX_SCALE,
  CALLOUT_MIN_POWER,
  CALLOUT_MIN_SCALE,
  CALLOUT_MIN_WIDTH,
  CALLOUT_TARGET_POWER,
} from './CanvasCallouts.constants';

export interface Size {
  width: number;
  height: number;
}

/** Flow point `p` draws at `p * zoom + (x, y)` px in the content box of a card. */
export interface ContentView extends XYPosition {
  zoom: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

export const rectsEqual = (a: Rect, b: Rect) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

export const rectsOverlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export const overlapArea = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

export const growRect = (r: Rect, by: number): Rect => ({
  x: r.x - by,
  y: r.y - by,
  width: r.width + 2 * by,
  height: r.height + 2 * by,
});

export const rectContains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

export const rectCenter = (r: Rect): XYPosition => ({
  x: r.x + r.width / 2,
  y: r.y + r.height / 2,
});

export const rectAround = (center: XYPosition, size: Size): Rect => ({
  x: center.x - size.width / 2,
  y: center.y - size.height / 2,
  ...size,
});

/** The point of `r` closest to `p`. */
export const closestPoint = (r: Rect, p: XYPosition): XYPosition => ({
  x: clamp(p.x, r.x, r.x + r.width),
  y: clamp(p.y, r.y, r.y + r.height),
});

/**
 * The sides of two rects that face each other across the widest gap between them. There are none
 * when the rects overlap.
 */
export function getFacingSides(a: Rect, b: Rect): [Position, Position] | undefined {
  const candidates: { gap: number; sides: [Position, Position] }[] = [
    { gap: b.x - a.x - a.width, sides: [Position.Right, Position.Left] },
    { gap: a.x - b.x - b.width, sides: [Position.Left, Position.Right] },
    { gap: b.y - a.y - a.height, sides: [Position.Bottom, Position.Top] },
    { gap: a.y - b.y - b.height, sides: [Position.Top, Position.Bottom] },
  ];
  const widest = candidates.reduce((best, next) => (next.gap > best.gap ? next : best));
  return widest.gap > 0 ? widest.sides : undefined;
}

/** The middle of a side of `r`. */
export function sideCenter(r: Rect, side: Position): XYPosition {
  const center = rectCenter(r);
  switch (side) {
    case Position.Left:
      return { x: r.x, y: center.y };
    case Position.Right:
      return { x: r.x + r.width, y: center.y };
    case Position.Top:
      return { x: center.x, y: r.y };
    case Position.Bottom:
      return { x: center.x, y: r.y + r.height };
  }
}

/** A flow rect in px of the canvas. */
export const flowToCanvas = ([tx, ty, zoom]: Transform, r: Rect): Rect => ({
  x: r.x * zoom + tx,
  y: r.y * zoom + ty,
  width: r.width * zoom,
  height: r.height * zoom,
});

/** The part of the diagram a content box shows. */
export const visibleFlowRect = (view: ContentView, size: Size): Rect => ({
  x: -view.x / view.zoom,
  y: -view.y / view.zoom,
  width: size.width / view.zoom,
  height: size.height / view.zoom,
});

/** The view that puts `center` in the middle of the content box. */
export const viewAround = (center: XYPosition, zoom: number, size: Size): ContentView => ({
  x: size.width / 2 - center.x * zoom,
  y: size.height / 2 - center.y * zoom,
  zoom,
});

/**
 * The scale a card opens at. It follows the zoom of the canvas until a limit stops it: the size of
 * the card first, then the smallest and the largest scale.
 */
export function getCalloutScale(source: Rect, canvasZoom: number, canvas: Size): number {
  const room = (side: 'width' | 'height') =>
    Math.min(CALLOUT_MAX_CONTENT_SIZE[side], canvas[side] * CALLOUT_MAX_CANVAS_SHARE[side]) -
    2 * CALLOUT_CONTENT_PADDING[side];
  return Math.min(
    Math.max(canvasZoom * CALLOUT_TARGET_POWER, CALLOUT_MIN_SCALE),
    room('width') / source.width,
    room('height') / source.height,
    CALLOUT_MAX_SCALE
  );
}

/** Whether a callout still shows its source clearly larger than the canvas does. */
export const isCalloutShown = (scale: number, canvasZoom: number) =>
  scale / canvasZoom >= CALLOUT_MIN_POWER;

export const getContentSize = (source: Rect, scale: number): Size => ({
  width: Math.max(source.width * scale + 2 * CALLOUT_CONTENT_PADDING.width, CALLOUT_MIN_WIDTH),
  height: source.height * scale + 2 * CALLOUT_CONTENT_PADDING.height,
});

export function getCardSize(source: Rect, scale: number): Size {
  const { width, height } = getContentSize(source, scale);
  return { width, height: height + CALLOUT_HEADER_HEIGHT };
}

/** Keeps the whole card inside the canvas. A card larger than the canvas starts at its top left. */
export const clampCardCenter = (center: XYPosition, card: Size, canvas: Size): XYPosition => ({
  x: clamp(
    center.x,
    card.width / 2 + CALLOUT_CANVAS_INSET,
    canvas.width - card.width / 2 - CALLOUT_CANVAS_INSET
  ),
  y: clamp(
    center.y,
    card.height / 2 + CALLOUT_CANVAS_INSET,
    canvas.height - card.height / 2 - CALLOUT_CANVAS_INSET
  ),
});
