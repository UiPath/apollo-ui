import { useLayoutEffect, useRef } from 'react';
import { focusStays } from './gridEvents';
import type { UndoChanges } from './UndoChangesButton';
import type { UndoChangesLabels } from './decisionTextTypes';

/** The "Undo changes" button. Once the host withdraws it, the view takes the focus back. */
export const useUndoChanges = ({
  onUndoChanges,
  name,
  labels,
  announce,
  container,
}: {
  onUndoChanges: (() => void) | undefined;
  name: string;
  labels: UndoChangesLabels;
  announce: (text: string) => void;
  container: () => HTMLElement | null;
}): UndoChanges | null => {
  const pressedRef = useRef(false);
  useLayoutEffect(() => {
    if (!pressedRef.current || onUndoChanges) return;
    pressedRef.current = false;
    const view = container();
    if (view && focusStays(view, null)) view.focus({ preventScroll: true });
  });
  if (!onUndoChanges) return null;
  return {
    label: labels.undoChanges,
    name: labels.undoChangesOf(name),
    onUndo: () => {
      pressedRef.current = true;
      onUndoChanges();
      announce(labels.changesUndone(name));
    },
  };
};
