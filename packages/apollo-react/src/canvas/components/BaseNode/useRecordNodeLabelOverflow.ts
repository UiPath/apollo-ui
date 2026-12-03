import { type RefObject, useLayoutEffect } from 'react';
import { recordNodeLabelOverflow } from '../../utils/node-label-bounds';

/**
 * Keeps the canvas's record of how far this node's label reaches past the node box current, for
 * `getNodesBoundsWithLabels`. Re-measures when the label or node resizes, when a label transition
 * ends (the bottom-handles layout animates its transform), and when `layoutKey` changes.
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
    record();
    label.addEventListener('transitionend', record);
    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(record);
    resizeObserver?.observe(label);
    resizeObserver?.observe(nodeElement);

    return () => {
      label.removeEventListener('transitionend', record);
      resizeObserver?.disconnect();
    };
  }, [labelRef, layoutKey]);
}
