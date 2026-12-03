import { useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import type { RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { forgetNodeLabelOverflow, recordNodeLabelOverflow } from '../../utils/nodeLabelBounds';

const MOVE_PROPERTIES: ReadonlySet<string> = new Set(['translate', 'transform']);

/**
 * Keeps the canvas's record of how far this node's label reaches past the node box current, for
 * `getNodesBoundsWithLabels`. Re-measures when the node, the label or the text in it resizes (the
 * label box can keep its size while its text grows), when the label's children change, when its
 * own move transition ends or is cancelled (the bottom-handles layout animates its `translate`),
 * when the node is selected or deselected, and when `layoutKey` changes. The size is kept for each
 * selection state and dropped when the node's type changes. When the label unmounts because its
 * node left the canvas, the record goes too, and each recording drops those of nodes deleted while
 * off screen; a node that only scrolled off screen keeps its record.
 *
 * Call it from a node's label container so the node's label takes part in `useFitViewWithLabels`
 * and `getNodesBoundsWithLabels`. It must render inside a React Flow node.
 */
export function useRecordNodeLabelOverflow(
  labelRef: RefObject<HTMLElement | null>,
  layoutKey: unknown
): void {
  const store = useStoreApi();

  // `layoutKey` is not read inside; it is a dependency so a layout change re-measures.
  useIsomorphicLayoutEffect(() => {
    const label = labelRef.current;
    const nodeElement = label?.closest<HTMLElement>('.react-flow__node');
    const nodeId = nodeElement?.dataset.id;
    if (!label || !nodeElement || !nodeId) return;
    const canvasRoot = nodeElement.closest('.react-flow');

    const record = () => {
      const { nodeLookup } = store.getState();
      recordNodeLabelOverflow(label, nodeLookup.get(nodeId) ?? {}, nodeLookup);
    };
    // Transitions inside the label (such as the empty-label placeholder's fade) bubble up here
    // too; only the label's own move changes where it sits. Tailwind 4 moves it with `translate`.
    const recordAfterMove = (event: TransitionEvent) => {
      if (event.target === label && MOVE_PROPERTIES.has(event.propertyName)) record();
    };
    record();
    label.addEventListener('transitionend', recordAfterMove);
    label.addEventListener('transitioncancel', recordAfterMove);
    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(record);
    const observeSizes = () => {
      resizeObserver?.disconnect();
      resizeObserver?.observe(nodeElement);
      resizeObserver?.observe(label);
      for (const child of label.children) resizeObserver?.observe(child);
    };
    observeSizes();
    // A swapped child (the editor in place of the text, say) needs observing in its turn, and
    // React Flow marks selection with the node's `selected` class.
    const mutationObserver =
      typeof MutationObserver === 'undefined'
        ? undefined
        : new MutationObserver(() => {
            observeSizes();
            record();
          });
    mutationObserver?.observe(label, { childList: true });
    mutationObserver?.observe(nodeElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      label.removeEventListener('transitionend', recordAfterMove);
      label.removeEventListener('transitioncancel', recordAfterMove);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      // React Flow updates the store before it unmounts a removed node.
      if (!store.getState().nodeLookup.has(nodeId)) forgetNodeLabelOverflow(canvasRoot, nodeId);
    };
  }, [labelRef, layoutKey, store]);
}
