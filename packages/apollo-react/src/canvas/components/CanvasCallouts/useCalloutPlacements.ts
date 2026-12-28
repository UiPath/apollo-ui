import {
  type ReactFlowState,
  type Rect,
  useStore,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { useLatestRef } from '../../hooks/useLatestRef';
import { CALLOUT_MIN_SHRUNK_POWER, CALLOUT_SETTLE_DELAY } from './CanvasCallouts.constants';
import type { CanvasCallout } from './CanvasCallouts.types';
import {
  clampCardCenter,
  flowToCanvas,
  getCalloutScale,
  getCardSize,
  growRect,
  rectAround,
} from './calloutGeometry';
import { getSourceRect } from './calloutNodes';
import {
  type CalloutObstacles,
  type CalloutPlacement,
  collectObstacles,
  getCoverage,
  placeCallout,
} from './calloutPlacement';

/** A card moves only for a place that covers this much less of the diagram, so small pans do not move it. */
const MIN_COVERAGE_GAIN = 0.15;
const CARD_MARGIN = 8;

export type CalloutPlacements = ReadonlyMap<string, CalloutPlacement>;

/** Places the cards in opening order. A card keeps its place unless it breaks a rule or gains a lot. */
function placeAll(
  state: ReactFlowState,
  callouts: readonly CanvasCallout[],
  previous: CalloutPlacements,
  layer: Element | null
): CalloutPlacements {
  const canvas = { width: state.width, height: state.height };
  const zoom = state.transform[2];
  const base = collectObstacles(state, layer);
  const sources = new Map(
    callouts.map((callout) => [callout.id, getSourceRect(state, callout.nodeIds)] as const)
  );
  const cards: Rect[] = [];
  const next = new Map<string, CalloutPlacement>();

  for (const { id, position } of callouts) {
    const flowSource = sources.get(id);
    if (!flowSource?.width || !flowSource.height) continue;

    const scale = getCalloutScale(flowSource, zoom, canvas);
    const rectOf = ({ center, factor }: CalloutPlacement) => {
      const card = getCardSize(flowSource, scale * factor);
      return rectAround(clampCardCenter(center, card, canvas), card);
    };
    // A card may stay smaller only while it still shows its source clearly larger.
    const minFactor = Math.min(1, (CALLOUT_MIN_SHRUNK_POWER * zoom) / scale);
    const known = previous.get(id);
    const largeEnough = known && known.factor >= minFactor;
    const place = (placement: CalloutPlacement) => {
      next.set(id, placement);
      cards.push(rectOf(placement));
    };

    if (position) {
      place({ center: position, factor: largeEnough ? known.factor : 1 });
      continue;
    }

    const source = flowToCanvas(state.transform, flowSource);
    const obstacles: CalloutObstacles = {
      ...base,
      blocked: [...base.blocked, ...cards.map((card) => growRect(card, CARD_MARGIN))],
      sources: [...sources]
        .filter(([otherId]) => otherId !== id)
        .map(([, rect]) => flowToCanvas(state.transform, rect)),
    };
    const found = placeCallout({
      getCardSize: (factor) => getCardSize(flowSource, scale * factor),
      source,
      canvas,
      obstacles,
      minFactor,
    });
    const coverageOf = (placement: CalloutPlacement) =>
      getCoverage(rectOf(placement), { source, canvas, obstacles });
    const keep =
      largeEnough &&
      Number.isFinite(coverageOf(known)) &&
      coverageOf(known) - coverageOf(found) < MIN_COVERAGE_GAIN;
    place(keep ? known : found);
  }
  return next;
}

/**
 * Where each card goes by itself; a callout's own `position` wins over it. Places are checked when a
 * callout opens or closes, when its nodes load, and once after a pan, zoom or resize ends. During
 * the movement the cards keep their place on the screen, and a card that the user drags does not
 * push the others away.
 */
export function useCalloutPlacements(
  callouts: readonly CanvasCallout[],
  layerRef: RefObject<Element | null>
): CalloutPlacements {
  const store = useStoreApi();
  const [placements, setPlacements] = useState<CalloutPlacements>(new Map());
  const latest = useLatestRef({ callouts, placements });

  const update = useCallback(() => {
    const state = store.getState();
    if (!state.width || !state.height) return;
    setPlacements(
      placeAll(state, latest.current.callouts, latest.current.placements, layerRef.current)
    );
  }, [store, latest, layerRef]);

  // By content, so a host may build the list inline. Leaves out the positions.
  const targets = JSON.stringify(callouts.map(({ id, nodeIds }) => [id, nodeIds]));
  // A host can load the nodes after the callouts.
  const measuredIds = useStore(({ nodeLookup }) =>
    callouts
      .flatMap(({ nodeIds }) => nodeIds)
      .filter((id) => {
        const node = nodeLookup.get(id);
        return node && !node.hidden && node.measured.width;
      })
      .join()
  );
  // A change of the targets is the signal. Runs before the first paint of a new callout.
  useIsomorphicLayoutEffect(update, [targets, measuredIds, update]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.subscribe((state, previous) => {
      if (
        state.transform === previous.transform &&
        state.width === previous.width &&
        state.height === previous.height
      )
        return;
      clearTimeout(timer);
      // The first size of the canvas is no movement to wait for.
      if (!previous.width) update();
      else timer = setTimeout(update, CALLOUT_SETTLE_DELAY);
    });
    // React Flow can measure the canvas after the layout effect above and before this subscription.
    update();
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [store, update]);

  return placements;
}
