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
 * Opens the label editor of a selected element from the host, say for a Rename command: a BPMN
 * node, pool, lane or flow, or a Case edge. Works anywhere inside the canvas's `ReactFlow`. Select the element first (an edge alone),
 * and call this once it has rendered and anything that takes focus back, such as a closing menu, is
 * done: `startLabelEdit` returns `false` when the element is not selected or has no editable label.
 * A selected edge with no label shows a placeholder to edit.
 */
export function useCanvasLabelEditing() {
  const canvas = useStoreApi().getState;
  const startLabelEdit = useCallback(
    (elementId: string) => editors.get(canvas)?.get(elementId)?.() ?? false,
    [canvas]
  );
  return useMemo(() => ({ startLabelEdit }), [startLabelEdit]);
}

// An outline in the canvas color, as BPMN labels carry today, keeps a label readable over an edge.
export const LABEL_HALO = {
  WebkitTextStroke: '4px var(--canvas-background, var(--color-background))',
  paintOrder: 'stroke fill',
} as const;

/**
 * Puts focus back on the element once Enter or Escape closes its label editor, as a grid's cell
 * editor does; Tab still moves on to the next control. Returns a key handler for the editor.
 */
export function useFocusBackOnClose(
  isEditing: boolean,
  element: () => HTMLOrSVGElement | null | undefined
) {
  const closingByKey = useRef(false);
  const elementRef = useRef(element);
  useLayoutEffect(() => {
    elementRef.current = element;
  });
  // After the editor unmounts, so moving focus is no blur that would commit an Escape.
  useEffect(() => {
    if (isEditing || !closingByKey.current) return;
    closingByKey.current = false;
    elementRef.current()?.focus({ preventScroll: true });
  }, [isEditing]);
  return useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // As the editing hook: Enter or Escape in an IME composition is the candidate's, not the edit's.
    const { isComposing, keyCode } = event.nativeEvent;
    if ((event.key === 'Enter' || event.key === 'Escape') && !isComposing && keyCode !== 229) {
      closingByKey.current = true;
    }
  }, []);
}

/**
 * A ref for the editor's textarea that focuses it on mount, with the text selected. A lifted editor
 * mounts in the overlay after the edit starts, where the edit's own focusing would miss it.
 */
export function useEditorRef(labelInputRef: React.RefObject<HTMLTextAreaElement | null>) {
  return useCallback(
    (element: HTMLTextAreaElement | null) => {
      (labelInputRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = element;
      if (!element || element.ownerDocument.activeElement === element) return;
      element.focus();
      element.select();
    },
    [labelInputRef]
  );
}
