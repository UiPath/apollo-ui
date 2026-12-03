import {
  type FitViewOptions,
  getViewportForBounds,
  type InternalNode,
  useReactFlow,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback } from 'react';
import { BASE_CANVAS_DEFAULTS } from '../components/BaseCanvas/BaseCanvas.constants';
import type { BaseCanvasFitViewOptions } from '../components/BaseCanvas/BaseCanvas.types';
import { getNodesBoundsWithLabels } from '../utils/nodeLabelBounds';
import { withViewportMotion } from '../utils/reduced-motion';

export interface FitViewWithLabelsOptions
  extends BaseCanvasFitViewOptions,
    Pick<FitViewOptions, 'ease' | 'interpolate' | 'includeHiddenNodes'> {
  /** Fit only these nodes. Every visible node when omitted. */
  nodes?: readonly { id: string }[];
}

const { padding: DEFAULT_PADDING, duration: DEFAULT_DURATION } =
  BASE_CANVAS_DEFAULTS.fitViewOptions;

/** As `fitView` picks nodes: measured and shown, or with `includeHiddenNodes`, any with a size. */
function isFittable(node: InternalNode | undefined, includeHiddenNodes: boolean): boolean {
  if (!node) return false;
  if (!includeHiddenNodes)
    return Boolean(node.measured.width && node.measured.height && !node.hidden);
  // Hidden nodes were never drawn, so they fall back to their declared size, as in `fitView`.
  const width = node.measured.width ?? node.width ?? node.initialWidth ?? 0;
  const height = node.measured.height ?? node.height ?? node.initialHeight ?? 0;
  return width > 0 && height > 0;
}

/**
 * React Flow's `fitView`, but node labels drawn outside the node box stay inside the fit (see
 * `getNodesBoundsWithLabels`). Fits the whole React Flow container and, as `fitView` does, skips
 * hidden nodes (unless `includeHiddenNodes`) and nodes React Flow has not measured yet. Padding
 * and duration left out or undefined take `BASE_CANVAS_DEFAULTS.fitViewOptions`, and the fit jumps
 * instead of animating when the user prefers reduced motion. Resolves false when there is nothing
 * to fit or the container has no size yet.
 *
 * Labels are measured by `NodeLabel` and `BpmnLabel`. A host that draws its own node labels can
 * call `useRecordNodeLabelOverflow` from its label container to take part.
 *
 * Unlike `fitView`, it fits right away instead of waiting for the next nodes update, so call it
 * once the nodes to fit are rendered: after `setNodes(...)`, it still frames the previous nodes.
 *
 * @example
 * const fitViewWithLabels = useFitViewWithLabels();
 * <CanvasZoomControls onFitView={() => fitViewWithLabels({ padding: 0.2 })} />
 */
export function useFitViewWithLabels(): (options?: FitViewWithLabelsOptions) => Promise<boolean> {
  const store = useStoreApi();
  const { setViewport } = useReactFlow();

  return useCallback(
    async (fitOptions?: FitViewWithLabelsOptions) => {
      const options = withViewportMotion(BASE_CANVAS_DEFAULTS.fitViewOptions, fitOptions);
      const state = store.getState();
      const ids = (options.nodes?.map((node) => node.id) ?? [...state.nodeLookup.keys()]).filter(
        (id) => isFittable(state.nodeLookup.get(id), options.includeHiddenNodes ?? false)
      );
      if (ids.length === 0 || !(state.width > 0) || !(state.height > 0)) return false;

      const viewport = getViewportForBounds(
        getNodesBoundsWithLabels(state, ids),
        state.width,
        state.height,
        options.minZoom ?? state.minZoom,
        options.maxZoom ?? state.maxZoom,
        // A caller's explicit undefined (or null) still means the default, as it does in `fitView`.
        options.padding ?? DEFAULT_PADDING
      );
      return setViewport(viewport, {
        duration: options.duration ?? DEFAULT_DURATION,
        ease: options.ease,
        interpolate: options.interpolate,
      });
    },
    [store, setViewport]
  );
}
