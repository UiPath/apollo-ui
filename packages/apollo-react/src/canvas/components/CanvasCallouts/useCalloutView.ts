import type { Rect, XYPosition } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo, useState } from 'react';
import { CALLOUT_MAX_CONTENT_SCALE } from './CanvasCallouts.constants';
import { closestPoint, rectAround, rectCenter, type Size, viewAround } from './calloutGeometry';

/**
 * The part of the diagram that a card shows, with the user's own zoom and pan in it. Both are kept
 * in flow units and relative to `openingScale`, so the card keeps showing the same part while the
 * canvas zooms.
 */
export function useCalloutView(source: Rect, openingScale: number, content: Size) {
  const [inner, setInner] = useState<{ zoom: number; center?: XYPosition }>({ zoom: 1 });

  const { width, height } = content;
  const scale = openingScale * inner.zoom;
  const middle = rectCenter(source);
  // The view stays inside what the card shows at first, so there is nothing to pan before a zoom.
  const reach = rectAround(middle, {
    width: width / openingScale - width / scale,
    height: height / openingScale - height / scale,
  });
  const center = closestPoint(reach, inner.center ?? middle);
  const view = useMemo(
    () => viewAround({ x: center.x, y: center.y }, scale, { width, height }),
    [center.x, center.y, scale, width, height]
  );

  /** Back to the whole source. */
  const reset = () => setInner({ zoom: 1 });

  const panTo = (next: XYPosition) => setInner({ ...inner, center: next });

  /** Zooms around `point`, in px of the content box. */
  const zoomBy = (factor: number, point = { x: width / 2, y: height / 2 }) => {
    const maxZoom = Math.max(1, CALLOUT_MAX_CONTENT_SCALE / openingScale);
    const zoom = Math.min(inner.zoom * factor, maxZoom);
    if (zoom <= 1) {
      reset();
      return;
    }
    // The diagram under `point` stays under it.
    const nextScale = openingScale * zoom;
    setInner({
      zoom,
      center: {
        x: (point.x - view.x) / scale - (point.x - width / 2) / nextScale,
        y: (point.y - view.y) / scale - (point.y - height / 2) / nextScale,
      },
    });
  };

  return { view, scale, center, panTo, zoomBy, reset };
}
