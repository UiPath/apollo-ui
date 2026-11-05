import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import type { DiffChange, DiffLabels } from './decisionTextDiff';
import { MarkBadge, type MarkBadgeProps, markIds } from './MarkBadge';
import { MarkGlyph } from './MarkGlyph';
import type { ColumnMark } from './marks';
import { isLineMark, type LineMarks, type MarkFields, worstTone } from './sentenceMarks';
import {
  BAND_COLUMN_BUTTON_CLASS,
  BAND_COLUMN_CLASS,
  BAND_COLUMN_ITEM_CLASS,
  BAND_COLUMN_NAME_CLASS,
  BAND_ICON_SLOT_CLASS,
  CHANGED_CHIP_CLASS,
  LINE_MARK_CLASS,
  MARK_GLYPH_CLASS,
  MEASURE_LABEL_CLASS,
} from './sentenceStyles';
import type { BandColumnView } from './sentenceTypes';

/** The `ColumnMark` fields a band column paints; a field added to `ColumnMark` fails to compile here until the column decides on it. */
const columnMark = (mark: ColumnMark | undefined) =>
  ({
    tone: mark?.tone,
    title: mark?.title,
    glyph: mark?.glyph,
    matched: undefined,
    // The grid's review marks; the text view words a diff from its own `DiffRows` instead.
    columnReview: undefined,
  }) satisfies MarkFields<ColumnMark>;

export interface BandColumnProps {
  column: BandColumnView;
  mark: ColumnMark | undefined;
  badgeId: string;
  /** The column's change in a diff. */
  change: DiffChange | undefined;
  labels: MarkBadgeProps['labels'] & Pick<DiffLabels, 'changeStatus'>;
  /** A plain pill; its copy in a band's measure row, carrying no column id or mark message; or a button that opens or closes the column's popover, with the popover's id while it is open on this column. */
  pill:
    | { kind: 'plain' }
    | { kind: 'measure' }
    | { kind: 'button'; onToggle: (columnId: string) => void; openEditorId: string | null };
}

/** One input or output of a band: its type glyph and name, painted by its column's mark, and a button where it is editable. */
export const BandColumn: React.FC<BandColumnProps> = ({
  column,
  mark,
  badgeId,
  change,
  labels,
  pill,
}) => {
  const { tone, title } = columnMark(mark);
  const columnMarks: LineMarks | null = isLineMark(mark) ? [mark] : null;
  const chip = {
    'aria-describedby': columnMarks ? markIds(badgeId, columnMarks).join(' ') : undefined,
    'data-tone': tone,
    'data-change': change,
    'data-mark-title': title,
  };
  const content = (
    <>
      {column.icon && (
        <span aria-hidden className={BAND_ICON_SLOT_CLASS} data-icon-slot>
          {column.icon}
        </span>
      )}
      {change && <span className="sr-only">{labels.changeStatus(change)} </span>}
      <span className={BAND_COLUMN_NAME_CLASS} title={column.name}>
        {column.name}
      </span>
      {columnMarks && (
        <MarkBadge id={badgeId} marks={columnMarks} labels={labels} focus={{ kind: 'none' }} />
      )}
    </>
  );
  if (pill.kind === 'measure') {
    return (
      <li className={BAND_COLUMN_CLASS} data-band-measure-chip data-tone={tone}>
        {column.icon && <span className={BAND_ICON_SLOT_CLASS} data-measure-icon />}
        <span
          className={cn(BAND_COLUMN_NAME_CLASS, MEASURE_LABEL_CLASS)}
          data-measure-label={column.name}
        />
        {columnMarks && (
          <span className={LINE_MARK_CLASS}>
            <MarkGlyph tone={worstTone(columnMarks)} className={MARK_GLYPH_CLASS} />
          </span>
        )}
      </li>
    );
  }
  if (pill.kind === 'plain') {
    return (
      <li
        className={cn(BAND_COLUMN_CLASS, CHANGED_CHIP_CLASS)}
        data-column-id={column.id}
        {...chip}
      >
        {content}
      </li>
    );
  }
  return (
    <li className={BAND_COLUMN_ITEM_CLASS} data-column-id={column.id}>
      <button
        type="button"
        className={cn(BAND_COLUMN_BUTTON_CLASS, CHANGED_CHIP_CLASS)}
        aria-expanded={pill.openEditorId !== null}
        aria-controls={pill.openEditorId ?? undefined}
        onClick={() => pill.onToggle(column.id)}
        {...chip}
      >
        {content}
      </button>
    </li>
  );
};
