import {
  getViewportForBounds,
  useReactFlow,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback } from 'react';
import { BASE_CANVAS_DEFAULTS } from '../components/BaseCanvas/BaseCanvas.constants';
import type { BaseCanvasFitViewOptions } from '../components/BaseCanvas/BaseCanvas.types';
import { getNodesBoundsWithLabels } from '../utils/node-label-bounds';

export interface FitViewWithLabelsOptions extends BaseCanvasFitViewOptions {
  /** Fit only these nodes. Every visible node when omitted. */
  nodes?: readonly { id: string }[];
}

/**
 * React Flow's `fitView`, but the labels drawn below round and square nodes stay inside the fit
 * (see `getNodesBoundsWithLabels`). Fits the whole React Flow container and skips hidden nodes.
 * Resolves false when there is nothing to fit or the container has no size yet.
 *
 * @example
 * const fitViewWithLabels = useFitViewWithLabels();
 * <CanvasZoomControls onFitView={() => fitViewWithLabels({ padding: 0.1, duration: 300 })} />
 */
export function useFitViewWithLabels(): (options?: FitViewWithLabelsOptions) => Promise<boolean> {
  const store = useStoreApi();
  const { setViewport } = useReactFlow();

  return useCallback(
    async (options: FitViewWithLabelsOptions = {}) => {
      const state = store.getState();
      const ids = (options.nodes?.map((node) => node.id) ?? [...state.nodeLookup.keys()]).filter(
        (id) => {
          const node = state.nodeLookup.get(id);
          return node !== undefined && !node.hidden;
        }
      );
      if (ids.length === 0 || !(state.width > 0) || !(state.height > 0)) return false;

      const viewport = getViewportForBounds(
        getNodesBoundsWithLabels(state, ids),
        state.width,
        state.height,
        options.minZoom ?? state.minZoom,
        options.maxZoom ?? state.maxZoom,
        options.padding ?? BASE_CANVAS_DEFAULTS.fitViewOptions.padding
      );
      return setViewport(viewport, { duration: options.duration });
    },
    [store, setViewport]
  );
}
