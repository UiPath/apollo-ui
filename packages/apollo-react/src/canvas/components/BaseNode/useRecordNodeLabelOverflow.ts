import { type RefObject, useLayoutEffect } from 'react';
import { recordNodeLabelOverflow } from '../../utils/node-label-bounds';

/**
 * Keeps the canvas's record of how far this node's label reaches past the node box current, for
 * `getNodesBoundsWithLabels`. Re-measures when the label or node resizes, when a label transition
 * ends or is cancelled (the bottom-handles layout animates its transform), and when `layoutKey`
 * changes.
 */
export function useRecordNodeLabelOverflow(
  labelRef: RefObject<HTMLElement | null>,
  layoutKey: unknown
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: layoutKey re-measures after a layout change.
  useLayoutEffect(() => {
    const label = labelRef.current;
    const nodeElement = label?.closest('.react-flow__node');
    if (!label || !nodeElement) return;

    const record = () => recordNodeLabelOverflow(label);
    // Transitions inside the label (such as the empty-label placeholder's fade) bubble up here
    // too; only the label's own move changes where it sits.
    const recordAfterMove = (event: TransitionEvent) => {
      if (event.target === label && event.propertyName === 'transform') record();
    };
    record();
    label.addEventListener('transitionend', recordAfterMove);
    label.addEventListener('transitioncancel', recordAfterMove);
    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(record);
    resizeObserver?.observe(label);
    resizeObserver?.observe(nodeElement);

    return () => {
      label.removeEventListener('transitionend', recordAfterMove);
      label.removeEventListener('transitioncancel', recordAfterMove);
      resizeObserver?.disconnect();
    };
  }, [labelRef, layoutKey]);
}
