import { useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

type CanvasKey = ReturnType<typeof useStoreApi>['getState'];
type StartEdit = () => boolean;

// Keyed by the canvas's own store, so side-by-side canvases keep their own editors. By its
// `getState`, since `useStoreApi` gives each component its own wrapper around the store.
const editors = new WeakMap<CanvasKey, Map<string, StartEdit>>();

/** Lets `startLabelEdit` open this element's label editor; `start` says whether it opened. */
export function useLabelEditorRegistration(elementId: string, start: StartEdit) {
  const canvas = useStoreApi().getState;
  const latest = useRef(start);
  useLayoutEffect(() => {
    latest.current = start;
  });
  useEffect(() => {
    let registered = editors.get(canvas);
    if (!registered) {
      registered = new Map();
      editors.set(canvas, registered);
    }
    const entry = () => latest.current();
    registered.set(elementId, entry);
    return () => {
      if (registered.get(elementId) === entry) registered.delete(elementId);
    };
  }, [canvas, elementId]);
}

/**
 * Opens the label editor of a selected node, pool, lane or flow from the host, say for a Rename
 * command. Works anywhere inside the canvas's `ReactFlow`. Select the element first (a flow alone),
 * and call this once it has rendered and anything that takes focus back, such as a closing menu, is
 * done: `startLabelEdit` returns `false` when the element is not selected or has no editable label.
 * A selected flow with no label shows a placeholder to edit.
 */
export function useBpmnLabelEditing() {
  const canvas = useStoreApi().getState;
  const startLabelEdit = useCallback(
    (elementId: string) => editors.get(canvas)?.get(elementId)?.() ?? false,
    [canvas]
  );
  return useMemo(() => ({ startLabelEdit }), [startLabelEdit]);
}
