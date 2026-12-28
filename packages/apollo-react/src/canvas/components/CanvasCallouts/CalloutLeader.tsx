import { type Rect, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { closestPoint, flowToCanvas, rectCenter, rectsEqual } from './calloutGeometry';

interface CalloutLeaderProps {
  /** In flow units. */
  source: Rect;
  /** In px of the canvas. */
  card: Rect;
}

/** Marks the source on the canvas and connects it to the card with a line. */
export function CalloutLeader({ source, card }: CalloutLeaderProps) {
  const box = useStore((state) => flowToCanvas(state.transform, source), rectsEqual);
  const from = closestPoint(box, rectCenter(card));
  const to = closestPoint(card, from);

  return (
    <svg className="absolute inset-0 size-full" aria-hidden="true">
      <rect {...box} rx={6} strokeWidth={1.5} className="fill-primary/10 stroke-primary" />
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={1.5}
        className="stroke-primary"
      />
    </svg>
  );
}
