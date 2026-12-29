import { getBezierPath, type Rect, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { flowToCanvas, getFacingSides, rectsEqual, sideCenter } from './calloutGeometry';

const DOT_RADIUS = 4;

interface CalloutLeaderProps {
  /** In flow units. */
  source: Rect;
  /** In px of the canvas. */
  card: Rect;
}

/** Marks the source on the canvas and connects it to the card with a curve. */
export function CalloutLeader({ source, card }: CalloutLeaderProps) {
  const box = useStore((state) => flowToCanvas(state.transform, source), rectsEqual);
  const sides = getFacingSides(box, card);

  return (
    <svg className="absolute inset-0 size-full stroke-primary" strokeWidth={1.5} aria-hidden="true">
      <rect {...box} rx={6} className="fill-primary/10" />
      {/* A card that lies on its source needs no line. */}
      {sides && <LeaderLine box={box} card={card} sides={sides} />}
    </svg>
  );
}

interface LeaderLineProps {
  box: Rect;
  card: Rect;
  sides: NonNullable<ReturnType<typeof getFacingSides>>;
}

function LeaderLine({ box, card, sides: [boxSide, cardSide] }: LeaderLineProps) {
  const from = sideCenter(box, boxSide);
  const to = sideCenter(card, cardSide);
  const [path] = getBezierPath({
    sourceX: from.x,
    sourceY: from.y,
    sourcePosition: boxSide,
    targetX: to.x,
    targetY: to.y,
    targetPosition: cardSide,
  });
  return (
    <>
      <path d={path} className="fill-none" />
      <circle cx={from.x} cy={from.y} r={DOT_RADIUS} className="fill-surface-raised" />
      <circle cx={to.x} cy={to.y} r={DOT_RADIUS} className="fill-surface-raised" />
    </>
  );
}
