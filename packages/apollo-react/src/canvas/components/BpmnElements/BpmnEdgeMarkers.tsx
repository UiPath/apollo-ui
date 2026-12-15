import type { Point } from '../Edges/shared/types';

export const HOLLOW_FILL = 'var(--canvas-background, var(--color-background))';
// The arrowhead BPMN draws today: 8px long and 12px wide, its corners rounded by a 2px stroke.
const ARROW_LENGTH = 8;
const ARROW_HALF_WIDTH = 6;
const ARROW_STROKE = {
  strokeWidth: 2,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
  pointerEvents: 'none' as const,
};

/** Start-of-flow markers: default slash, conditional diamond, message circle. */
export function SourceMarker({
  kind,
  origin,
  direction,
  color,
}: {
  kind: 'default' | 'conditional' | 'message';
  origin: Point;
  /** Unit vector along the flow's first segment. */
  direction: Point;
  color: string;
}) {
  const d = direction;
  const n = { x: -d.y, y: d.x };
  const at = (along: number, across: number) =>
    `${origin.x + d.x * along + n.x * across},${origin.y + d.y * along + n.y * across}`;
  const stroke = { stroke: color, strokeWidth: 2, pointerEvents: 'none' as const };

  if (kind === 'default') {
    return <polyline points={`${at(7, 5)} ${at(12, -5)}`} fill="none" {...stroke} />;
  }
  if (kind === 'conditional') {
    return (
      <polygon
        points={`${at(0, 0)} ${at(7, 4)} ${at(14, 0)} ${at(7, -4)}`}
        fill={HOLLOW_FILL}
        {...stroke}
      />
    );
  }
  return (
    <circle cx={origin.x + d.x * 5} cy={origin.y + d.y * 5} r={4} fill={HOLLOW_FILL} {...stroke} />
  );
}

/**
 * `filled` ends a sequence flow, `hollow` a message flow, `open` an association or a data
 * association. The tip vertex is the end of the path, so the rounded corner reaches 1px past it.
 */
export function Arrowhead({
  variant,
  tip,
  angle,
  color,
}: {
  variant: 'filled' | 'hollow' | 'open';
  tip: Point;
  /** Direction the flow arrives in, in radians. */
  angle: number;
  color: string;
}) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const wing = (side: number) =>
    `${tip.x - ARROW_LENGTH * cos - side * ARROW_HALF_WIDTH * sin},${
      tip.y - ARROW_LENGTH * sin + side * ARROW_HALF_WIDTH * cos
    }`;
  if (variant === 'open') {
    return (
      <polyline
        data-bpmn-open-arrow
        points={`${wing(-1)} ${tip.x},${tip.y} ${wing(1)}`}
        fill="none"
        stroke={color}
        {...ARROW_STROKE}
      />
    );
  }
  return (
    <path
      data-bpmn-arrow={variant}
      d={`M${wing(-1)} L${tip.x},${tip.y} L${wing(1)} Z`}
      fill={variant === 'filled' ? color : HOLLOW_FILL}
      stroke={color}
      {...ARROW_STROKE}
    />
  );
}
