import {
  autoUpdate,
  flip,
  hide,
  offset,
  type Placement,
  shift,
  size,
  useFloating,
  useMergeRefs,
} from '@floating-ui/react';
import { useInternalNode, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { type CSSProperties, type RefCallback, useEffect, useMemo, useRef, useState } from 'react';

export type AnchorRect = { x: number; y: number; width: number; height: number };

/**
 * Viewport padding (px) reserved around the floating element when computing
 * `availableHeight` / `shift` boundaries. Keeps the panel from butting against
 * the viewport edge at low resolutions.
 */
const VIEWPORT_PADDING = 8;

export interface UseFloatingPositionOptions {
  open?: boolean;
  nodeId?: string;
  anchorRect?: AnchorRect;
  placement?: Placement;
  offset?: number;
  fallbackPlacement?: 'none' | 'start' | 'end';
}

export interface UseFloatingPositionReturn {
  computedAnchor: AnchorRect | null;
  floatingStyles: CSSProperties;
  availableHeight: number | null;
  refs: {
    setReference: RefCallback<Element>;
    setFloating: RefCallback<HTMLElement>;
  };
  mergedReferenceRef: ((instance: Element | null) => void) | null;
}

export function useFloatingPosition({
  open = true,
  nodeId,
  anchorRect,
  placement = 'right-start',
  offset: offsetValue = 20,
  fallbackPlacement = 'none',
}: UseFloatingPositionOptions): UseFloatingPositionReturn {
  const referenceRef = useRef<HTMLDivElement>(null);
  // Subscribe to the node's internals only while open: internals change on every
  // drag/measure frame, so a closed-but-mounted panel would otherwise re-render
  // at frame rate whenever its anchor node moves.
  const internalNode = useInternalNode(open && nodeId ? nodeId : '');
  // Watch pan and zoom only while open. `autoUpdate` stops tracking the anchor once it is panned
  // off screen, so the panel would come back stuck at the canvas edge.
  const viewportTransform = useStore((state) => (open ? state.transform : null));
  const [availableHeight, setAvailableHeight] = useState<number | null>(null);

  const computedAnchor = useMemo<AnchorRect | null>(() => {
    if (anchorRect) {
      return anchorRect;
    }

    if (!internalNode) {
      return null;
    }

    const position = internalNode.internals?.positionAbsolute || { x: 0, y: 0 };
    const width = internalNode.measured?.width ?? internalNode.width ?? 200;
    const height = internalNode.measured?.height ?? internalNode.height ?? 100;
    return { x: position.x, y: position.y, width, height };
  }, [anchorRect, internalNode]);

  const { refs, floatingStyles, middlewareData, update } = useFloating({
    placement,
    open: !!open && !!computedAnchor,
    middleware: [
      offset(offsetValue),
      flip({ fallbackAxisSideDirection: fallbackPlacement }),
      shift({ padding: VIEWPORT_PADDING }),
      size({
        padding: VIEWPORT_PADDING,
        apply({ availableHeight: ah }) {
          const next = Math.max(0, Math.floor(ah));
          setAvailableHeight((prev) => (prev === next ? prev : next));
        },
      }),
      hide(),
    ],
    whileElementsMounted: autoUpdate,
  });

  const isReferenceHidden = !!middlewareData.hide?.referenceHidden;
  // Fade the panel out and let clicks through while its anchor is panned out of view, instead of
  // pinning it to the edge. Opacity keeps focus inside, where `visibility: hidden` would drop it.
  const panelStyles = useMemo<CSSProperties>(
    () =>
      isReferenceHidden ? { ...floatingStyles, opacity: 0, pointerEvents: 'none' } : floatingStyles,
    [floatingStyles, isReferenceHidden]
  );

  const mergedReferenceRef = useMergeRefs([refs.setReference, referenceRef]);

  // Drop the cached viewport cap when the panel closes. Call sites typically
  // keep the panel mounted and toggle `open`, so without this a reopen would
  // render one frame with a stale `availableHeight` (e.g. from a since-changed
  // viewport) before the `size` middleware recomputes.
  useEffect(() => {
    if (!open) setAvailableHeight(null);
  }, [open]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Dependencies are correct
  useEffect(() => {
    if (open) update();
  }, [
    open,
    computedAnchor?.x,
    computedAnchor?.y,
    computedAnchor?.width,
    computedAnchor?.height,
    viewportTransform,
    update,
  ]);

  return {
    computedAnchor,
    floatingStyles: panelStyles,
    availableHeight,
    refs,
    mergedReferenceRef,
  };
}
