import type { Point } from '../Edges/shared/types';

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
