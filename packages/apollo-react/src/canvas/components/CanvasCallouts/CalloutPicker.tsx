import {
  type Rect,
  useStore,
  useStoreApi,
  ViewportPortal,
  type XYPosition,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { pointToRendererPoint } from '@uipath/apollo-react/canvas/xyflow/system';
import { type PointerEvent as ReactPointerEvent, useEffect, useState } from 'react';
import { useSafeLingui } from '../../../i18n';
import { useLatestRef } from '../../hooks/useLatestRef';
import { visibleFlowRect } from './calloutGeometry';
import { getDragArea, getTarget, getTargetAt, getTargetIn } from './calloutPicking';

/** Above every node: React Flow raises a selected node by 1000. */
const PICKER_Z_INDEX = 10_000;

function getFocused(canvas: HTMLElement | null): Element | null {
  // Not only `document`: a host can draw the canvas in a shadow root.
  const root = canvas?.getRootNode() as Document | ShadowRoot | undefined;
  return root?.activeElement ?? document.activeElement;
}

/** The node that has the focus itself, not a field in it. */
function getFocusedNodeId(canvas: HTMLElement | null): string | undefined {
  const focused = getFocused(canvas);
  if (!canvas?.contains(focused) || !focused?.matches('.react-flow__node')) return;
  return (focused as HTMLElement).dataset.id;
}

interface CalloutPickerProps {
  onPick: (nodeIds: string[]) => void;
  onCancel: () => void;
}

/**
 * Lets the user choose what a new callout shows: click a node, drag an area, or press Enter on the
 * focused node. It lies in the viewport of the canvas, so the wheel still pans and zooms the canvas.
 */
export function CalloutPicker({ onPick, onCancel }: CalloutPickerProps) {
  const { _ } = useSafeLingui();
  const { getState } = useStoreApi();
  const state = useStore((current) => current);
  const [x, y, zoom] = state.transform;
  const visible = visibleFlowRect({ x, y, zoom }, state);
  /** In px of the canvas, so the target follows when the canvas moves under the pointer. */
  const [pointer, setPointer] = useState<XYPosition | null>(null);
  /** Where a drag began, in flow units. */
  const [start, setStart] = useState<XYPosition | null>(null);

  /** The dragged area with the nodes in it, or else the node under the pointer. */
  const pickAt = (at: XYPosition) => {
    const point = pointToRendererPoint(at, state.transform);
    const area = start && getDragArea(start, point, zoom);
    return { area, target: area ? getTargetIn(state, area) : getTargetAt(state, point) };
  };
  const picked = pointer && pickAt(pointer);

  const getPointer = (event: ReactPointerEvent): XYPosition => {
    const canvas = state.domNode?.getBoundingClientRect();
    return { x: event.clientX - (canvas?.left ?? 0), y: event.clientY - (canvas?.top ?? 0) };
  };

  const toBoxStyle = ({ x: left, y: top, width, height }: Rect) => ({
    left: left - visible.x,
    top: top - visible.y,
    width,
    height,
    borderWidth: 1.5 / zoom,
  });

  const latest = useLatestRef({ onPick, onCancel });
  useEffect(() => {
    // The button that started the picking can be outside the canvas.
    const starter = getFocused(getState().domNode);
    /** Escape in another part of the app, such as a dialog or a field, is not for the picker. */
    const isForPicker = (event: KeyboardEvent) => {
      const path = event.composedPath();
      const { domNode } = getState();
      return (
        path[0] === document.body || path[0] === starter || (!!domNode && path.includes(domNode))
      );
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!isForPicker(event)) return;
        latest.current.onCancel();
      } else if (event.key === 'Enter') {
        const nodeId = getFocusedNodeId(getState().domNode);
        if (!nodeId) return;
        const target = getTarget(getState(), [nodeId]);
        if (target.canOpen) latest.current.onPick(target.nodeIds);
      } else {
        return;
      }
      // Before the canvas selects the node.
      event.preventDefault();
      event.stopPropagation();
    };
    // On the document: Safari does not focus a button that the user clicks, so the body gets the keys.
    document.addEventListener('keydown', onKeyDown, { capture: true });
    return () => document.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [getState, latest]);

  return (
    <ViewportPortal>
      <div
        data-testid="canvas-callout-picker"
        // `nopan` keeps a drag from panning the canvas.
        className="nopan pointer-events-auto absolute touch-none cursor-crosshair"
        style={{
          left: visible.x,
          top: visible.y,
          width: visible.width,
          height: visible.height,
          zIndex: PICKER_Z_INDEX,
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setStart(pointToRendererPoint(getPointer(event), state.transform));
        }}
        onPointerMove={(event) => setPointer(getPointer(event))}
        onPointerUp={(event) => {
          if (!start) return;
          setStart(null);
          const { target } = pickAt(getPointer(event));
          if (target?.canOpen) onPick(target.nodeIds);
        }}
        onPointerCancel={() => setStart(null)}
        onPointerLeave={() => setPointer(null)}
      >
        {picked?.area && (
          <div
            data-testid="canvas-callout-area"
            className="absolute rounded-md border-dashed border-primary"
            style={toBoxStyle(picked.area)}
          >
            {picked.target?.canOpen === false && (
              <span
                className="absolute left-1/2 top-1/2 whitespace-nowrap rounded-md border border-border-subtle bg-surface-raised px-2 py-1 text-xs text-foreground shadow-lg"
                // The same size at every zoom of the canvas.
                style={{ transform: `translate(-50%, -50%) scale(${1 / zoom})` }}
              >
                {_({ id: 'canvas.callouts.area_too_large', message: 'Area too large' })}
              </span>
            )}
          </div>
        )}
        {picked?.target?.canOpen && (
          <div
            data-testid="canvas-callout-target"
            className="absolute rounded-md border-primary bg-primary/10"
            style={toBoxStyle(picked.target.box)}
          />
        )}
      </div>
    </ViewportPortal>
  );
}
