import { Undo2 } from 'lucide-react';
import type React from 'react';
import { UNDO_CHANGES_BUTTON_CLASS } from './sentenceStyles';

/** A decision's "Undo changes" button: what it says, what it is named to a screen reader, and the host's undo. */
export interface UndoChanges {
  onUndo: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  /** The text shown, e.g. "Undo changes". */
  label: string;
  /** The accessible name, e.g. "Undo changes to Risk". */
  name: string;
}

/** The "Undo changes" text button of a decision's header or graph card. */
export const UndoChangesButton: React.FC<{ undoChanges: UndoChanges; dataTestId: string }> = ({
  undoChanges,
  dataTestId,
}) => (
  <button
    type="button"
    className={UNDO_CHANGES_BUTTON_CLASS}
    aria-label={undoChanges.name}
    onClick={undoChanges.onUndo}
    onKeyDown={undoChanges.onKeyDown}
    data-undo-changes
    data-testid={dataTestId}
  >
    <Undo2 aria-hidden />
    {undoChanges.label}
  </button>
);
