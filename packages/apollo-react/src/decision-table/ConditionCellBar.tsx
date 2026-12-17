import { Button, Checkbox } from '@uipath/apollo-wind';
import type React from 'react';
import { useId } from 'react';
import type { PopoverFooterLabels } from './PopoverFooter';
import type { RangeEnd, RangeFieldsLabels } from './RangeFields';
import {
  CONDITION_CELL_BAR_ACTIONS_CLASS,
  CONDITION_CELL_BAR_CLASS,
  CONDITION_CELL_BAR_END_CLASS,
  CONDITION_CELL_BAR_ENDS_CLASS,
  POPOVER_ERROR_CLASS,
  RANGE_INCLUDED_CLASS,
} from './sentenceStyles';
import { useEditorPlacement } from './useEditorPlacement';
import type { RuleWindow } from './useRuleWindow';
import type { DraftProblem, DraftProblemLabels } from './useShapeDraft';
import type { CommitRefusal, RangeEnds } from './valueTypes';

/** The strings of the box under an entered condition. */
export interface ConditionCellBarLabels
  extends RangeFieldsLabels,
    DraftProblemLabels,
    Pick<PopoverFooterLabels, 'cancel'> {}

export interface ConditionCellBarProps {
  /** The entered condition, which the box hangs under. */
  anchor: HTMLElement | null;
  container: RuleWindow['container'];
  /** A range's ends, for the checkboxes that say whether each is included; undefined for any other shape. */
  ends: RangeEnds | undefined;
  onEndsChange: (ends: RangeEnds) => void;
  problem: DraftProblem | null;
  /** The ids the fields point at with `aria-describedby`. */
  problemId: string;
  refusalId: string;
  refusal: CommitRefusal | null;
  onCancel: () => void;
  labels: ConditionCellBarLabels;
  /** The editor's testid; derived ids: `-bar`, `-cancel`. */
  dataTestId: string;
}

/** Shows under an entered condition only when it has content: a range's Included boxes, the draft problem or the host's refusal, and Cancel. */
export const ConditionCellBar: React.FC<ConditionCellBarProps> = ({
  anchor,
  container,
  ends,
  onEndsChange,
  problem,
  problemId,
  refusalId,
  refusal,
  onCancel,
  labels,
  dataTestId,
}) => {
  const idPrefix = useId();
  const { overlayRef, placement, hidden } = useEditorPlacement<HTMLDivElement>({
    container,
    anchor: () => anchor ?? undefined,
  });
  if (!ends && !problem && !refusal) return null;
  const endOf = (end: RangeEnd, inclusive: boolean, name: string) => {
    const checkboxId = `${idPrefix}-${end}`;
    return (
      <fieldset aria-label={name} className={CONDITION_CELL_BAR_END_CLASS}>
        <span aria-hidden className={RANGE_INCLUDED_CLASS}>
          {name}
        </span>
        <Checkbox
          id={checkboxId}
          data-cell-control="bar"
          checked={inclusive}
          onCheckedChange={(state) =>
            ends &&
            onEndsChange(
              end === 'low'
                ? { ...ends, lowInclusive: state === true }
                : { ...ends, highInclusive: state === true }
            )
          }
        />
        <label htmlFor={checkboxId} className={RANGE_INCLUDED_CLASS}>
          {labels.included}
        </label>
      </fieldset>
    );
  };
  return (
    <div
      ref={overlayRef}
      className={CONDITION_CELL_BAR_CLASS}
      style={{
        top: placement?.top ?? 0,
        left: placement?.left ?? 0,
        right: 'auto',
        bottom: 'auto',
        visibility: hidden || !placement || !anchor ? 'hidden' : undefined,
      }}
      data-testid={`${dataTestId}-bar`}
    >
      {ends && (
        <div className={CONDITION_CELL_BAR_ENDS_CLASS}>
          {endOf('low', ends.lowInclusive, labels.rangeLow)}
          {endOf('high', ends.highInclusive, labels.rangeHigh)}
        </div>
      )}
      {problem && (
        <span id={problemId} className={POPOVER_ERROR_CLASS}>
          {labels[problem]}
        </span>
      )}
      {refusal && (
        <span key={refusal.attempt} id={refusalId} role="alert" className={POPOVER_ERROR_CLASS}>
          {refusal.message}
        </span>
      )}
      {(problem || refusal) && (
        <div className={CONDITION_CELL_BAR_ACTIONS_CLASS}>
          <Button
            type="button"
            variant="ghost"
            size="3xs"
            data-cell-control="bar"
            data-testid={`${dataTestId}-cancel`}
            onClick={onCancel}
          >
            {labels.cancel}
          </Button>
        </div>
      )}
    </div>
  );
};
