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
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
} from 'react';
import { shallow } from 'zustand/shallow';
import { useSafeLingui } from '../../../i18n';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { useLatestRef } from '../../hooks/useLatestRef';
import { CalloutContent } from './CalloutContent';
import { CalloutLeader } from './CalloutLeader';
import { CALLOUT_HEADER_HEIGHT } from './CanvasCallouts.constants';
import type { CanvasCallout, CanvasCalloutsProps } from './CanvasCallouts.types';
import {
  clampCardCenter,
  getCalloutScale,
  getCardSize,
  getContentSize,
  isCalloutShown,
  rectAround,
  rectsEqual,
} from './calloutGeometry';
import { getSourceRect } from './calloutNodes';
import type { CalloutPlacement } from './calloutPlacement';
import { useCalloutView } from './useCalloutView';

/** Zoom steps per px of wheel movement. A pinch reports smaller movements, with `ctrlKey` set. */
const WHEEL_ZOOM_SPEED = 0.0025;
const PINCH_ZOOM_SPEED = 0.01;

const KEY_ZOOM_STEP = 1.25;
/** How far an arrow key moves the card, or its content with Shift, in px. */
const KEY_MOVE_STEP = 20;
const ARROW_DELTAS: Record<string, XYPosition> = {
  ArrowLeft: { x: -KEY_MOVE_STEP, y: 0 },
  ArrowRight: { x: KEY_MOVE_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEY_MOVE_STEP },
  ArrowDown: { x: 0, y: KEY_MOVE_STEP },
};
const CLOSE_KEYS = new Set(['Escape', 'Delete', 'Backspace']);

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
  /** Takes the focus when the card opens. */
  focusOnOpen: boolean;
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
  focusOnOpen,
  nodeTypes,
  edgeTypes,
  renderOverlay,
  onMove,
  onClose,
}: CalloutCardProps) {
  const { _ } = useSafeLingui();
  const hintId = useId();
  const source: Rect = useStore((state) => getSourceRect(state, callout.nodeIds), rectsEqual);
  const canvasZoom = useStore((state) => state.transform[2]);
  const canvas = useStore(({ width, height }) => ({ width, height }), shallow);

  const openingScale = getCalloutScale(source, canvasZoom, canvas) * placement.factor;
  const content = getContentSize(source, openingScale);
  const { view, scale, center, panTo, zoomBy, reset } = useCalloutView(
    source,
    openingScale,
    content
  );

  const size = getCardSize(source, openingScale);
  const cardCenter = clampCardCenter(callout.position ?? placement.center, size, canvas);
  const card = rectAround(cardCenter, size);
  const shown = source.width > 0 && source.height > 0 && isCalloutShown(scale, canvasZoom);

  const contentRef = useRef<HTMLDivElement>(null);
  const latestZoomBy = useLatestRef(zoomBy);
  useEffect(() => {
    const element = contentRef.current;
    if (!shown || !element) return;
    const onWheel = (event: WheelEvent) => {
      // Neither the page nor the canvas may zoom or scroll along.
      event.preventDefault();
      event.stopPropagation();
      const speed = event.ctrlKey ? PINCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED;
      const box = element.getBoundingClientRect();
      latestZoomBy.current(Math.exp(-event.deltaY * speed), {
        x: event.clientX - box.left,
        y: event.clientY - box.top,
      });
    };
    // React's own wheel listener is passive, so it could not keep the page from zooming.
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [shown, latestZoomBy]);

  const cardRef = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = cardRef.current;
    if (!focusOnOpen || !element) return;
    // Not `document`: a host can draw the canvas in a shadow root.
    const root = element.getRootNode() as Document | ShadowRoot;
    const previous = root.activeElement;
    element.focus({ preventScroll: true });
    return () => {
      // A closed card gives the focus back, unless the user has already moved it.
      if (element.contains(root.activeElement)) (previous as HTMLElement | null)?.focus();
    };
  }, [focusOnOpen]);

  const handleKeyDown = (event: ReactKeyboardEvent) => {
    // Leaves the browser's own shortcuts alone, such as Ctrl and plus.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = ARROW_DELTAS[event.key];
    if (CLOSE_KEYS.has(event.key)) onClose();
    else if (arrow && event.shiftKey)
      panTo({ x: center.x + arrow.x / scale, y: center.y + arrow.y / scale });
    else if (arrow) onMove({ x: cardCenter.x + arrow.x, y: cardCenter.y + arrow.y });
    else if (event.key === '+' || event.key === '=') zoomBy(KEY_ZOOM_STEP);
    else if (event.key === '-') zoomBy(1 / KEY_ZOOM_STEP);
    else if (event.key === '0') reset();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const moveCard = usePointerDrag(cardCenter, (start, dx, dy) =>
    onMove({ x: start.x + dx, y: start.y + dy })
  );
  const panContent = usePointerDrag(center, (start, dx, dy) =>
    panTo({ x: start.x - dx / scale, y: start.y - dy / scale })
  );

  if (!shown) return null;

  return (
    <>
      <CalloutLeader source={source} card={card} />
      {/* `z-1` puts every card above the lines of all the others. */}
      <section
        ref={cardRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the card takes the focus for its keyboard shortcuts
        tabIndex={0}
        aria-describedby={hintId}
        onKeyDown={handleKeyDown}
        aria-label={_({
          id: 'canvas.callouts.callout',
          message: 'Callout {number}',
          values: { number },
        })}
        data-testid="canvas-callout"
        className="pointer-events-auto absolute left-0 top-0 z-1 flex flex-col overflow-hidden rounded-xl border border-primary bg-surface-raised shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        <span id={hintId} className="sr-only">
          {_({
            id: 'canvas.callouts.keyboard_hint',
            message:
              'Arrow keys move the callout, and Shift plus arrow keys pan its content. Plus and minus zoom the content, and 0 resets it. Escape closes the callout.',
          })}
        </span>
      </section>
    </>
  );
}
