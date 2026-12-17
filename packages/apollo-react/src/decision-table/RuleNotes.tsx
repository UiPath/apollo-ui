import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { memo, useState } from 'react';
import { EMPTY_VALUE_DASH } from './constants';
import { isComposing } from './gridEvents';
import { EMPTY_HINT_PLACEHOLDER_CLASS } from './gridStyles';
import { NOTE_FIELD_CLASS, NOTE_LABEL_CLASS, NOTE_TEXT_CLASS, NOTES_CLASS } from './sentenceStyles';
import type { SentenceNote } from './sentenceTypes';

/** Saves a rule's note, by the note's id, as the trimmed text of its field. */
export type EditNote = (rowId: string, noteId: string, text: string) => void;

interface NoteFieldProps {
  rowId: string;
  note: SentenceNote;
  /** Whether the card's row is selected, so the field is in the tab order. */
  selected: boolean;
  onEdit: EditNote;
  dataTestId: string;
}

/** A note's text typed in place: Enter and blur save it, Escape restores it. */
const NoteField: React.FC<NoteFieldProps> = ({ rowId, note, selected, onEdit, dataTestId }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const next = draft.trim();
    if (next !== note.text.trim()) onEdit(rowId, note.id, next);
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(null);
    }
  };
  return (
    <textarea
      rows={1}
      value={draft ?? note.text}
      tabIndex={selected ? 0 : -1}
      aria-label={note.label}
      placeholder={EMPTY_VALUE_DASH}
      className={cn(NOTE_FIELD_CLASS, EMPTY_HINT_PLACEHOLDER_CLASS)}
      data-testid={dataTestId}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={commit}
    />
  );
};

export interface RuleNotesProps {
  rowId: string;
  notes: readonly SentenceNote[];
  /** Makes each note's text a field; without it the notes are read-only. */
  edit?: { onEdit: EditNote; selected: boolean };
  /** The card's testid; derived ids: `-notes`, and `-note-{noteId}` for each field. */
  dataTestId: string;
}

/** A rule's notes: each label beside its text, or beside a field for it while editing. */
export const RuleNotes = memo<RuleNotesProps>(({ rowId, notes, edit, dataTestId }) => (
  <dl className={NOTES_CLASS} data-testid={`${dataTestId}-notes`}>
    {notes.map((note) => (
      <div key={note.id} className="contents">
        <dt className={NOTE_LABEL_CLASS}>{note.label}</dt>
        <dd className={NOTE_TEXT_CLASS}>
          {edit ? (
            <NoteField
              rowId={rowId}
              note={note}
              selected={edit.selected}
              onEdit={edit.onEdit}
              dataTestId={`${dataTestId}-note-${note.id}`}
            />
          ) : (
            note.text
          )}
        </dd>
      </div>
    ))}
  </dl>
));
