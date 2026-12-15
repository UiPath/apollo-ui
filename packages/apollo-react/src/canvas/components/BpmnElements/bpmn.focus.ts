import { useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useMemo } from 'react';

/**
 * Moves keyboard focus to a node, pool, lane or flow from the host, say onto the element a "+" just
 * added. Works anywhere inside the canvas's `ReactFlow`. Call it once the element has rendered:
 * `focusElement` returns `false` when it has not, or cannot take focus because `nodesFocusable` or
 * `edgesFocusable` is off. It does not pan the canvas to the element.
 */
export function useBpmnFocus() {
  const store = useStoreApi();
  const focusElement = useCallback(
    (elementId: string) => {
      const id = CSS.escape(elementId);
      const element = store
        .getState()
        .domNode?.querySelector<HTMLElement | SVGElement>(
          `.react-flow__node[data-id="${id}"], .react-flow__edge[data-id="${id}"]`
        );
      if (!element || element.tabIndex < 0) return false;
      element.focus({ preventScroll: true });
      return element.ownerDocument.activeElement === element;
    },
    [store]
  );
  return useMemo(() => ({ focusElement }), [focusElement]);
}
