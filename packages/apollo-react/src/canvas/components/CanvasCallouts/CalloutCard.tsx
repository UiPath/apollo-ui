import {
  type EdgeTypes,
  type NodeTypes,
  type Rect,
  useStore,
  type XYPosition,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { Button } from '@uipath/apollo-wind';
import { X } from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { shallow } from 'zustand/shallow';
import { useSafeLingui } from '../../../i18n';
import { useLatestRef } from '../../hooks/useLatestRef';
import { CalloutContent } from './CalloutContent';
import { CalloutLeader } from './CalloutLeader';
import { CALLOUT_HEADER_HEIGHT, CALLOUT_MAX_CONTENT_SCALE } from './CanvasCallouts.constants';
import type { CanvasCallout, CanvasCalloutsProps } from './CanvasCallouts.types';
import {
  clampCardCenter,
  closestPoint,
  getCalloutScale,
  getCardSize,
  getContentSize,
  isCalloutShown,
  rectAround,
  rectCenter,
  rectsEqual,
  viewAround,
} from './calloutGeometry';
import { getSourceRect } from './calloutNodes';
import type { CalloutPlacement } from './calloutPlacement';

/** Zoom steps per px of wheel movement. A pinch reports smaller movements, with `ctrlKey` set. */
const WHEEL_ZOOM_SPEED = 0.0025;
const PINCH_ZOOM_SPEED = 0.01;

/** `inert` as an attribute: React 18 does not render the prop. */
const makeInert = (element: HTMLElement | null) => {
  element?.toggleAttribute('inert', true);
};

/** Handlers for a drag with the primary button. `onDrag` gets `start` as it was when the drag began. */
function usePointerDrag(
  start: XYPosition,
  onDrag: (start: XYPosition, dx: number, dy: number) => void
) {
  const drag = useRef<{ pointer: XYPosition; start: XYPosition } | null>(null);
  const end = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { pointer: { x: event.clientX, y: event.clientY }, start };
    },
    onPointerMove: (event: ReactPointerEvent) => {
      if (!drag.current) return;
      const { pointer, start: from } = drag.current;
      onDrag(from, event.clientX - pointer.x, event.clientY - pointer.y);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

interface CalloutCardProps {
  callout: CanvasCallout;
  /** Id of the card's React Flow, unique on the page. */
  flowId: string;
  /** Counts from 1, in opening order. */
  number: number;
  placement: CalloutPlacement;
  nodeTypes?: NodeTypes;
  edgeTypes?: EdgeTypes;
  renderOverlay?: CanvasCalloutsProps['renderOverlay'];
  onMove: (position: XYPosition) => void;
  onClose: () => void;
}

export function CalloutCard({
  callout,
  flowId,
  number,
  placement,
  nodeTypes,
  edgeTypes,
  renderOverlay,
  onMove,
  onClose,
}: CalloutCardProps) {
  const { _ } = useSafeLingui();
  const source: Rect = useStore((state) => getSourceRect(state, callout.nodeIds), rectsEqual);
  const canvasZoom = useStore((state) => state.transform[2]);
  const canvas = useStore(({ width, height }) => ({ width, height }), shallow);

  // The user's own zoom and pan in the card. In flow units and relative to the opening scale, so the
  // card keeps showing the same part of the diagram while the canvas zooms.
  const [inner, setInner] = useState<{ zoom: number; center?: XYPosition }>({ zoom: 1 });

  const openingScale = getCalloutScale(source, canvasZoom, canvas) * placement.factor;
  const scale = openingScale * inner.zoom;
  const content = getContentSize(source, openingScale);
  const center = closestPoint(source, inner.center ?? rectCenter(source));
  const view = useMemo(
    () =>
      viewAround({ x: center.x, y: center.y }, scale, {
        width: content.width,
        height: content.height,
      }),
    [center.x, center.y, scale, content.width, content.height]
  );

  const size = getCardSize(source, openingScale);
  const cardCenter = clampCardCenter(callout.position ?? placement.center, size, canvas);
  const card = rectAround(cardCenter, size);
  const shown = source.width > 0 && source.height > 0 && isCalloutShown(scale, canvasZoom);

  const contentRef = useRef<HTMLDivElement>(null);
  const latest = useLatestRef({ view, openingScale, inner });

  useEffect(() => {
    const element = contentRef.current;
    if (!shown || !element) return;
    const onWheel = (event: WheelEvent) => {
      // Neither the page nor the canvas may zoom or scroll along.
      event.preventDefault();
      event.stopPropagation();
      const { view: from, openingScale: base, inner: current } = latest.current;
      const speed = event.ctrlKey ? PINCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED;
      const zoom = Math.min(
        current.zoom * Math.exp(-event.deltaY * speed),
        Math.max(1, CALLOUT_MAX_CONTENT_SCALE / base)
      );
      // All the way out is back to the source, whatever part the user went to.
      if (zoom <= 1) {
        setInner({ zoom: 1 });
        return;
      }
      // The point under the pointer stays under it.
      const box = element.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      setInner({
        zoom,
        center: {
          x: (x - from.x) / from.zoom - (x - box.width / 2) / (base * zoom),
          y: (y - from.y) / from.zoom - (y - box.height / 2) / (base * zoom),
        },
      });
    };
    // React's own wheel listener is passive, so it could not keep the page from zooming.
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [shown, latest]);

  const moveCard = usePointerDrag(cardCenter, (start, dx, dy) =>
    onMove({ x: start.x + dx, y: start.y + dy })
  );
  const panContent = usePointerDrag(center, (start, dx, dy) =>
    setInner({ ...inner, center: { x: start.x - dx / scale, y: start.y - dy / scale } })
  );

  if (!shown) return null;

  return (
    <>
      <CalloutLeader source={source} card={card} />
      {/* `nokey` keeps React Flow's shortcuts, such as delete, from reacting to keys in the card.
          `z-1` puts every card above the lines of all the others. */}
      <section
        aria-label={_({
          id: 'canvas.callouts.callout',
          message: 'Callout {number}',
          values: { number },
        })}
        data-testid="canvas-callout"
        className="nokey pointer-events-auto absolute left-0 top-0 z-1 flex flex-col overflow-hidden rounded-xl border border-primary bg-surface-raised shadow-lg"
        style={{
          width: card.width,
          height: card.height,
          transform: `translate(${card.x}px, ${card.y}px)`,
        }}
      >
        <div
          className="flex shrink-0 cursor-grab touch-none select-none items-center gap-2 px-2 text-xs text-foreground active:cursor-grabbing"
          style={{ height: CALLOUT_HEADER_HEIGHT }}
          data-testid="canvas-callout-header"
          {...moveCard}
        >
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {number}
          </span>
          <span className="mr-auto tabular-nums text-foreground-muted">
            {`${(scale / canvasZoom).toFixed(1)}x`}
          </span>
          <Button
            variant="ghost"
            size="3xs"
            icon
            aria-label={_({
              id: 'canvas.callouts.close',
              message: 'Close callout {number}',
              values: { number },
            })}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <div
          ref={contentRef}
          className="relative shrink-0 cursor-grab touch-none overflow-hidden bg-surface contain-strict active:cursor-grabbing"
          style={{ height: content.height }}
          data-testid="canvas-callout-content"
          {...panContent}
        >
          <div ref={makeInert} className="absolute inset-0">
            <CalloutContent
              id={flowId}
              nodeIds={callout.nodeIds}
              view={view}
              width={content.width}
              height={content.height}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              renderOverlay={renderOverlay}
            />
          </div>
        </div>
      </section>
    </>
  );
}
