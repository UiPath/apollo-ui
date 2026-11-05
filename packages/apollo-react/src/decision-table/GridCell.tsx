import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { useContext, useLayoutEffect, useRef } from 'react';
import { CellTextEditor } from './CellTextEditor';
import { showTitleIfClipped } from './clippedTitle';
import { defaultBodyRowHeightPx, EMPTY_VALUE_DASH, TWO_LINE_MIN_ROW_HEIGHT_PX } from './constants';
import {
  BODY_CELL_CLASS,
  CELL_CHANGE_CLASS,
  CELL_MARK_CLASS,
  CELL_NOTE_CLASS,
  CELL_SURFACE_CLASS,
  EMPTY_HINT_CLASS,
  IN_RANGE_CLASS,
  LINKED_STICKY_CELL_CLASS,
  MONO_CELL_TEXT_CLASS,
  OMIT_BORDER_CLASS,
  PREVIOUS_CELL_TEXT_CLASS,
  PREVIOUS_INLINE_CELL_TEXT_CLASS,
  TWO_LINE_CELL_SURFACE_CLASS,
} from './gridStyles';
import type { CellCommitMove, CellEdge, GridCellEditorContext } from './gridTypes';
import { MarkGlyph } from './MarkGlyph';
import type { Mark } from './marks';
import { RowHeightContext } from './rowHeightContext';

export interface GridCellProps {
  value: string;
  /** What the resting cell shows when that differs from the value the editor edits. */
  restingValue?: string;
  placeholder?: string;
  mono?: boolean;
  readOnly?: boolean;
  /** Pins the cell over the viewport's left edge at this offset. */
  pinnedLeft?: number;
  /** Grid coordinates, exposed as data attributes for a grid's delegated context-menu handler. */
  row: number;
  col: number;
  selected: boolean;
  /** Inside the multi-cell selection (painted as a tint; the focus ring stays `selected`'s). */
  inRange?: boolean;
  editing: boolean;
  /** See {@link GridCellEditorContext.openedByTyping}. */
  openedByTyping?: boolean;
  /** Swaps the plain text input for a custom editor (e.g. an expression editor) while editing. */
  renderEditor?: (context: GridCellEditorContext) => React.ReactNode;
  /** Rendered inline after the resting value (e.g. a drift hint); hidden while editing. Must stay
   * inline — rows have a fixed height the virtualization arithmetic depends on. */
  suffix?: React.ReactNode;
  /** Makes the resting cell keyboard-focusable; Enter/F2 select the cell and start editing. */
  focusable?: boolean;
  /**
   * Roving tabindex: with many focusable cells in a virtualized grid, Tab must enter the grid at
   * ONE cell (and leave with the next Tab), not walk every mounted cell.
   */
  tabStop?: boolean;
  /** Extra classes on the `<td>` — the consumer's seam for per-cell state (status tints, etc.). */
  className?: string;
  /** What this cell paints and says on hover; the attributes carry it, so one tooltip serves the grid. */
  mark?: Mark;
  /** Marked elements sharing a group show one message, so hovering across them keeps one tooltip in place. */
  markGroup?: string;
  /** Omit borders around the cell */
  omitBorders?: readonly CellEdge[];
  /** The cell's testid; the default plain editor input derives `{dataTestId}-editor` from it. */
  dataTestId: string;
  ariaLabel: string;
  /** `extend` is the click's shift state — true grows the range instead of moving the selection. */
  onSelect: (extend: boolean) => void;
  onStartEdit: () => void;
  onCommit: (text: string, move: CellCommitMove) => void;
  onCancel: () => void;
  /** Reports the uncommitted text as it is typed, for a surface mirroring the edit. */
  onDraftChange?: (text: string) => void;
}

/** A cell shows its value, or the column's hint when empty, or nothing at all. */
export const renderRestingCellContent = (
  value: string,
  placeholder: string | undefined
): React.ReactNode => {
  if (value) {
    return value;
  }
  return placeholder ? <span className={EMPTY_HINT_CLASS}>{placeholder}</span> : null;
};

/**
 * One grid cell with spreadsheet semantics: click selects, double-click/F2 edits,
 * Enter commits down, Tab commits right (Shift+Tab left), Escape cancels, blur commits in place.
 */
export const GridCell: React.FC<GridCellProps> = ({
  value,
  restingValue,
  placeholder,
  mono,
  readOnly,
  pinnedLeft,
  row,
  col,
  selected,
  inRange,
  editing,
  openedByTyping,
  renderEditor,
  suffix,
  focusable,
  tabStop = true,
  className,
  mark,
  markGroup,
  omitBorders,
  dataTestId,
  ariaLabel,
  onSelect,
  onStartEdit,
  onCommit,
  onCancel,
  onDraftChange,
}) => {
  const settledByKeyRef = useRef(false);
  const isEditing = editing && !readOnly;
  const review = mark?.review;
  // An updated cell's old value, or a note under its text: two lines in the one-line row.
  const previous = review?.change === 'update' ? review.previous : undefined;
  const note = review?.change === undefined ? review?.note : undefined;
  const rowHeightPx = useContext(RowHeightContext) ?? defaultBodyRowHeightPx();
  // A row too short for two lines keeps one: the old value leads the value, and the note joins the hover message.
  const fitsTwoLines = rowHeightPx >= TWO_LINE_MIN_ROW_HEIGHT_PX;
  const twoLines = fitsTwoLines && (previous !== undefined || note !== undefined);
  const inlinePrevious = previous !== undefined && !twoLines;
  // A hidden note takes a line of its own in the hover message, as each part of a title does, unless the title already says it.
  const hiddenNote =
    fitsTwoLines ||
    note === undefined ||
    mark?.title?.split(/\r?\n/).some((line) => line.trim() === note.trim())
      ? undefined
      : note;
  const markTitle =
    hiddenNote === undefined ? mark?.title : [mark?.title, hiddenNote].filter(Boolean).join('\n');
  // While editing the editor holds focus, so the cell itself leaves the tab order; while resting,
  // only the grid's single roving tab stop is reachable by Tab (the rest are focusable by script).
  const restingTabIndex = isEditing || !tabStop ? -1 : 0;

  // When a keyboard-settled edit ends, focus returns to the cell so the user keeps their place.
  // Blur-settled edits are excluded — focus already moved to wherever the user clicked.
  const cellRef = useRef<HTMLTableCellElement | null>(null);
  const wasEditingRef = useRef(isEditing);
  useLayoutEffect(() => {
    if (focusable && wasEditingRef.current && !isEditing && settledByKeyRef.current) {
      cellRef.current?.focus();
    }
    wasEditingRef.current = isEditing;
  });

  const settleByKey = (settled: boolean) => {
    settledByKeyRef.current = settled;
  };

  return (
    <td
      ref={cellRef}
      className={cn(
        BODY_CELL_CLASS,
        omitBorders?.map((edge) => OMIT_BORDER_CLASS[edge]),
        mono && MONO_CELL_TEXT_CLASS,
        'font-normal',
        selected && 'shadow-[inset_0_0_0_2px_var(--color-primary)]',
        // Re-enables text selection for whatever the editor renders, the grid surface having
        // turned it off for the range gesture.
        isEditing && 'select-text',
        inRange && IN_RANGE_CLASS,
        pinnedLeft !== undefined && cn('sticky z-1 bg-background', LINKED_STICKY_CELL_CLASS),
        className,
        CELL_MARK_CLASS,
        CELL_CHANGE_CLASS,
        // Out of the row's baseline alignment: two lines would set a baseline the one-line cells drop the row to meet.
        twoLines && 'align-top'
      )}
      style={pinnedLeft !== undefined ? { left: pinnedLeft } : undefined}
      data-menu-target="cell"
      data-row={row}
      data-col={col}
      data-testid={dataTestId}
      data-tone={mark?.tone}
      data-change={review?.change}
      // An editing cell drops its hover: the editor lints the draft live, and the title describes the committed text.
      data-mark-title={isEditing ? undefined : markTitle}
      data-mark-group={markGroup}
      data-mark-matched={isEditing ? undefined : mark?.matched}
      data-selected={selected ? 'true' : 'false'}
      data-in-range={inRange ? 'true' : 'false'}
      // Read by the row hover overlay, which skips a row with an open editor.
      data-editing={isEditing ? 'true' : undefined}
      aria-label={ariaLabel}
      // While this cell is editing, a click *inside* its own input bubbles up here. Re-selecting
      // would flip `editing` back to false and unmount the uncontrolled editor — and since focus
      // never left it, its blur commit does not run, so the draft typed before the click was simply
      // discarded. Clicking to reposition the caret or select text has to be a no-op instead.
      onClick={(event) => {
        if (!isEditing) {
          onSelect(event.shiftKey);
        }
      }}
      onDoubleClick={() => {
        if (!readOnly) {
          onStartEdit();
        }
      }}
      // Focusable while resting so a keyboard user can select the cell (Enter) and enter edit mode
      // (Enter / F2), matching the double-click; the editor takes focus itself while editing.
      tabIndex={focusable ? restingTabIndex : undefined}
      onKeyDown={
        focusable
          ? (event) => {
              // Only the selected cell answers. Arrows move the selection without moving DOM
              // focus, so a focused-but-unselected cell would pull the selection back to itself
              // and open the wrong editor. Left alone, the event reaches the grid's navigation,
              // which opens the selected cell — or establishes a selection when there is none.
              if (editing || !selected || (event.key !== 'Enter' && event.key !== 'F2')) {
                return;
              }
              event.preventDefault();
              onSelect(false);
              if (!readOnly) {
                onStartEdit();
              }
            }
          : undefined
      }
    >
      {!isEditing && (
        <div
          className={cn(
            CELL_SURFACE_CLASS,
            'flex items-center',
            twoLines && TWO_LINE_CELL_SURFACE_CLASS
          )}
        >
          {previous !== undefined && twoLines && (
            // An empty old value is the dash: a placeholder such as "Any" is not what the cell held.
            <del className={PREVIOUS_CELL_TEXT_CLASS} onMouseEnter={showTitleIfClipped}>
              {previous || EMPTY_VALUE_DASH}
            </del>
          )}
          {/* One line with its glyph, so a second line above or below never pushes the glyph to a third. */}
          {/* Cell-wide while the old value leads it, so the old value's half-width cap is half the cell, not half the text. */}
          <div className={cn('flex min-w-0 max-w-full items-center', inlinePrevious && 'w-full')}>
            {inlinePrevious && (
              <del className={PREVIOUS_INLINE_CELL_TEXT_CLASS} onMouseEnter={showTitleIfClipped}>
                {previous || EMPTY_VALUE_DASH}
              </del>
            )}
            <span className="min-w-0 truncate" onMouseEnter={showTitleIfClipped}>
              {renderRestingCellContent(restingValue ?? value, placeholder)}
              {suffix}
            </span>
            {/* Trails the text as the header and gutter glyphs do, outside the truncation so clipping never hides it. */}
            {mark?.glyph && <MarkGlyph tone={mark.tone} className="ml-1" />}
          </div>
          {note !== undefined && twoLines && (
            <span className={CELL_NOTE_CLASS}>
              {/* Inline-block, so a deleted row's strike-through does not reach it: the note is about the change, not old content. */}
              <span
                className="inline-block max-w-full truncate align-top"
                onMouseEnter={showTitleIfClipped}
              >
                {note}
              </span>
            </span>
          )}
        </div>
      )}
      {isEditing &&
        renderEditor?.({ value, openedByTyping, ariaLabel, onCommit, onCancel, onDraftChange })}
      {isEditing && !renderEditor && (
        <CellTextEditor
          value={value}
          ariaLabel={ariaLabel}
          dataTestId={`${dataTestId}-editor`}
          onCommit={onCommit}
          onCancel={onCancel}
          onDraftChange={onDraftChange}
          onKeySettle={settleByKey}
        />
      )}
    </td>
  );
};
